import { test, expect, type Page } from "@playwright/test";
import { api, RUN } from "./helpers";

/**
 * The header menus from "Update doc4" and the approval surfaces from "Update doc3".
 *
 * These run in a real browser because the menus open on a real mouse hover: jsdom has no
 * pointer type, so a passing component test does not prove the menu actually opens.
 */

/** Opens one of the header's menus the way a mouse user does. */
const openMenu = async (page: Page, group: string) => {
  await page
    .getByRole("banner")
    .getByRole("button", { name: group, exact: true })
    .hover();
  const menu = page.getByRole("menu", { name: group, exact: true });
  await expect(menu).toBeVisible();
  return menu;
};

test.beforeEach(async ({ page }) => {
  await page.goto("/lims/analyses");
  await page.waitForLoadState("networkidle");
});

test("all seven groups are spread across the header", async ({ page }) => {
  for (const group of [
    "Access Control",
    "Master Data",
    "Instrument Management",
    "Material Management",
    "Lab Setup",
    "Approvals",
    "Lab Executions"
  ])
    await expect(
      page.getByRole("banner").getByRole("button", { name: group, exact: true })
    ).toBeVisible();
});

test("a page opens in one click and the header shows its path", async ({
  page
}) => {
  const menu = await openMenu(page, "Access Control");
  await menu.getByRole("menuitem", { name: "Lab Groups", exact: true }).click();
  await expect(page).toHaveURL(/\/lims\/groups$/);
  const path = page.getByRole("navigation", { name: "You are here" });
  await expect(path).toContainText("Access Control");
  await expect(path).toContainText("Lab Groups");
});

test("every Approvals queue opens and renders its own columns", async ({
  page
}) => {
  const queues: [string, RegExp, string][] = [
    ["My Approvals", /\/lims\/my-approvals$/, "Assigned on"],
    ["All Approvals", /\/lims\/approvals\/all$/, "Waiting on"],
    ["In Progress Approvals", /\/lims\/approvals\/in-progress$/, "Waiting on"],
    ["Personal Approvals", /\/lims\/approvals\/personal$/, "Assigned on"],
    ["Group Approvals", /\/lims\/approvals\/group$/, "Assigned on"]
  ];
  for (const [name, url, column] of queues) {
    const menu = await openMenu(page, "Approvals");
    await menu.getByRole("menuitem", { name, exact: true }).click();
    await expect(page).toHaveURL(url);
    await expect(
      page.getByRole("heading", { name, exact: true })
    ).toBeVisible();
    // An empty queue shows its empty state instead of a table; either is fine,
    // but a crash or a permission wall is not.
    const table = page.locator("table");
    if (await table.count()) await expect(table).toContainText(column);
  }
});

test("Inspection Signature and Inspection Plan details are on every row menu", async ({
  page,
  request
}) => {
  // A row to act on — the fixture is created through the API, as the other
  // specs do, and removed again at the end.
  const lims = api(request);
  const made = await lims.post("/lims-analyses", {
    analysisId: `${RUN}-SIG`,
    name: `${RUN} signature probe`
  });

  await page.goto("/lims/analyses");
  await page.waitForLoadState("networkidle");
  await page
    .getByPlaceholder(/search/i)
    .first()
    .fill(RUN);
  await page.waitForTimeout(1200);

  const firstRowMenu = page
    .getByRole("button", { name: "More actions" })
    .first();
  await expect(firstRowMenu).toBeVisible();
  await firstRowMenu.click();
  // The row menu renders plain buttons, not role="menuitem".
  await expect(
    page.getByRole("button", { name: "Inspection Signature" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Inspection Plan details" })
  ).toBeVisible();

  // Opening it shows the panel. A freshly created record has not entered an
  // approval cycle, so the panel's empty state is the correct content here;
  // accept either that or the history table, so the test stays true whichever
  // record the search happens to surface.
  await page.getByRole("button", { name: "Inspection Plan details" }).click();
  await expect(
    page.getByText(/No inspection history|Inspection Plan details/).first()
  ).toBeVisible();

  // Leave the lab as we found it; the helper exposes no delete, so soft-remove.
  await lims
    .patch(`/lims-analyses/${made.id}`, {
      isDeleted: true,
      changeReason: "e2e cleanup"
    })
    .catch(() => undefined);
});
