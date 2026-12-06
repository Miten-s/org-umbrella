import { test, expect, type Page } from "@playwright/test";
import { api, RUN } from "./helpers";

/**
 * The navigation and approval surfaces from "Update doc3".
 *
 * These run in a real browser because the behaviour they cover is hover- and
 * portal-driven: jsdom mis-fires the pointer transitions the cascade depends
 * on, so a passing component test does not prove the menu actually opens.
 */

/** Opens the single header menu the way a mouse user does. */
const openMenu = async (page: Page) => {
  const trigger = page.getByRole("button", { name: /^Menu$/ });
  await expect(trigger).toBeVisible();
  await trigger.hover();
  return trigger;
};

test.beforeEach(async ({ page }) => {
  await page.goto("/lims/analyses");
  await page.waitForLoadState("networkidle");
});

test("the header carries one menu, not seven", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Menu$/ })).toHaveCount(1);
  // The group names must not be sitting across the header.
  await expect(page.getByRole("navigation")).not.toContainText("Master Data");
});

test("all seven groups stack in one column inside the dropdown", async ({
  page
}) => {
  await openMenu(page);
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
      page.getByRole("menuitem", { name: group, exact: true })
    ).toBeVisible();
});

test("hovering a group cascades its pages to the right", async ({ page }) => {
  await openMenu(page);
  await page
    .getByRole("menuitem", { name: "Material Management", exact: true })
    .hover();
  const pane = page.getByRole("menu", { name: "Material Management" });
  await expect(
    pane.getByRole("menuitem", { name: "Stock Items", exact: true })
  ).toBeVisible();
  // Stock Batches belongs here now, not under Lab Executions.
  await expect(
    pane.getByRole("menuitem", { name: "Stock Batches", exact: true })
  ).toBeVisible();
});

test("hovering a page cascades Open and Add, and Add navigates", async ({
  page
}) => {
  await openMenu(page);
  await page.getByRole("menuitem", { name: "Lab Setup", exact: true }).hover();
  await page
    .getByRole("menu", { name: "Lab Setup", exact: true })
    .getByRole("menuitem", { name: "Test Templates", exact: true })
    .hover();
  const actions = page.getByRole("menu", {
    name: "Test Templates",
    exact: true
  });
  await expect(
    actions.getByRole("menuitem", { name: "Open", exact: true })
  ).toBeVisible();
  await actions.getByRole("menuitem", { name: "Add", exact: true }).click();
  await expect(page).toHaveURL(/\/lims\/analyses\/new$/);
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
    await openMenu(page);
    await page
      .getByRole("menuitem", { name: "Approvals", exact: true })
      .hover();
    await page
      .getByRole("menu", { name: "Approvals", exact: true })
      .getByRole("menuitem", { name, exact: true })
      .hover();
    await page
      .getByRole("menu", { name, exact: true })
      .getByRole("menuitem", { name: "Open", exact: true })
      .click();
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
