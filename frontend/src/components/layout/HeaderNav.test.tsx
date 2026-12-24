import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { NavItem } from "./navConfig";

// Labels come back as raw i18n keys, which makes the assertions explicit.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } })
}));

const { HeaderNav, MobileNav } = await import("./HeaderNav");
const { pathOf } = await import("./navPath");

const entries = (...items: [string, string][]) =>
  items.map(([name, path]) => ({ name, path }));

const lims = {
  name: "limsService",
  service: "lims",
  icon: null,
  groups: [
    {
      name: "limsAccessControl",
      icon: null,
      subItems: entries(
        ["limsUsers", "/lims/users"],
        ["limsGroups", "/lims/groups"]
      )
    },
    {
      name: "limsMasterData",
      icon: null,
      subItems: entries(["limsPhrases", "/lims/phrases"])
    },
    { name: "limsEmpty", icon: null, subItems: [] }
  ]
} as unknown as NavItem;

const admin = {
  name: "systemItAdmin",
  service: "admin",
  icon: null,
  subItems: entries(["users", "/users"], ["departments", "/departments"])
} as unknown as NavItem;

const show = (item: NavItem | undefined, at = "/lims/phrases") =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <HeaderNav item={item} />
    </MemoryRouter>
  );

describe("HeaderNav — every menu spread across the header", () => {
  it("gives each group its own menu and leaves out empty ones", () => {
    show(lims);
    expect(
      screen.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(["limsAccessControl", "limsMasterData"]);
  });

  it("goes straight to a page, with no Open or Add step", () => {
    show(lims);
    fireEvent.click(screen.getByRole("button", { name: "limsAccessControl" }));
    const menu = screen.getByRole("menu", { name: "limsAccessControl" });
    expect(
      within(menu).getByRole("menuitem", { name: "limsGroups" })
    ).toHaveAttribute("href", "/lims/groups");
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(2);
  });

  it("closes on Escape and after picking a page", () => {
    show(lims);
    const trigger = screen.getByRole("button", { name: "limsAccessControl" });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("menuitem", { name: "limsGroups" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("shows the pages of a service without groups directly", () => {
    show(admin, "/departments");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "users" })).toHaveAttribute(
      "href",
      "/users"
    );
    expect(screen.getByRole("link", { name: "departments" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("shows nothing when the user may see no page", () => {
    const { container } = show({ ...lims, groups: [] } as unknown as NavItem);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists the same pages on narrow screens", () => {
    render(
      <MemoryRouter>
        <MobileNav item={lims} onNavigate={() => undefined} />
      </MemoryRouter>
    );
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});

describe("pathOf — where the current page sits", () => {
  const labels = (item: NavItem | undefined, at: string) =>
    pathOf(item, at, "Dashboard").map((crumb) => crumb.label);

  it("reads service, group, page — also on a record's own page", () => {
    const path = ["limsService", "limsAccessControl", "limsGroups"];
    expect(labels(lims, "/lims/groups")).toEqual(path);
    expect(labels(lims, "/lims/groups/new")).toEqual(path);
  });

  it("skips the group for a service without groups", () => {
    expect(labels(admin, "/users")).toEqual(["systemItAdmin", "users"]);
  });

  it("does not mistake a page for one with a longer name", () => {
    expect(labels(lims, "/lims/groups-archive")).toEqual(["limsService"]);
    expect(labels(undefined, "/lims/groups")).toEqual([]);
  });
});
