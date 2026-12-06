import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { NavItem } from "./navConfig";

// Labels come back as raw i18n keys, which makes the assertions explicit.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } })
}));

const { HeaderNav } = await import("./HeaderNav");

const group = (name: string, ...items: [string, string, string?][]) => ({
  name,
  icon: null,
  subItems: items.map(([label, path, addPath]) => ({
    name: label,
    path,
    ...(addPath ? { addPath } : {})
  }))
});

/** Two of the seven real groups is enough to prove the cascade. */
const item = {
  name: "limsService",
  service: "lims",
  icon: null,
  groups: [
    group("limsAccessControl", ["limsGroups", "/lims/groups"]),
    group("limsMasterData", [
      "limsPhrases",
      "/lims/phrases",
      "/lims/phrases/new"
    ]),
    group("limsApprovals", ["approvalMyApprovals", "/lims/my-approvals"])
  ]
} as unknown as NavItem;

/** Hover opens the menu, as it does for a mouse user. */
const open = (at = "/lims/phrases") => {
  render(
    <MemoryRouter initialEntries={[at]}>
      <HeaderNav item={item} />
    </MemoryRouter>
  );
  fireEvent.mouseEnter(screen.getByRole("button", { name: /navMenu/ }));
};

describe("HeaderNav — one dropdown, groups cascading to the right", () => {
  it("collapses the whole service menu into a single header button", () => {
    render(
      <MemoryRouter initialEntries={["/lims/phrases"]}>
        <HeaderNav item={item} />
      </MemoryRouter>
    );
    // The groups are not laid out across the header any more…
    expect(screen.queryByText("limsAccessControl")).not.toBeInTheDocument();
    // …they sit behind one trigger.
    expect(screen.getAllByRole("button", { name: /navMenu/ })).toHaveLength(1);
  });

  it("lists every group in the dropdown once opened", () => {
    open();
    for (const name of ["limsAccessControl", "limsMasterData", "limsApprovals"])
      expect(screen.getByRole("menuitem", { name })).toBeInTheDocument();
  });

  it("opens on the group holding the current page", () => {
    open("/lims/phrases");
    expect(
      screen.getByRole("menu", { name: "limsMasterData" })
    ).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "limsPhrases" })).toBeTruthy();
  });

  it("cascades the hovered group's pages to the right", () => {
    open("/lims/phrases");
    fireEvent.mouseEnter(
      screen.getByRole("menuitem", { name: "limsApprovals" })
    );

    const pane = screen.getByRole("menu", { name: "limsApprovals" });
    expect(
      within(pane).getByRole("menuitem", { name: "approvalMyApprovals" })
    ).toBeInTheDocument();
    // The previous group's pages are no longer shown.
    expect(screen.queryByText("limsPhrases")).not.toBeInTheDocument();
  });

  it("cascades Open and Add from the hovered page", () => {
    open("/lims/phrases");
    fireEvent.mouseEnter(screen.getByRole("menuitem", { name: "limsPhrases" }));

    const actions = screen.getByRole("menu", { name: "limsPhrases" });
    expect(
      within(actions).getByRole("menuitem", { name: "navOpen" })
    ).toHaveAttribute("href", "/lims/phrases");
    expect(
      within(actions).getByRole("menuitem", { name: "navAdd" })
    ).toHaveAttribute("href", "/lims/phrases/new");
  });

  it("offers Open alone where the module has no record page", () => {
    open("/lims/phrases");
    fireEvent.mouseEnter(
      screen.getByRole("menuitem", { name: "limsApprovals" })
    );
    fireEvent.mouseEnter(
      screen.getByRole("menuitem", { name: "approvalMyApprovals" })
    );

    const actions = screen.getByRole("menu", { name: "approvalMyApprovals" });
    expect(
      within(actions).getByRole("menuitem", { name: "navOpen" })
    ).toBeTruthy();
    expect(
      within(actions).queryByRole("menuitem", { name: "navAdd" })
    ).not.toBeInTheDocument();
  });

  it("shows nothing when the user may see no group", () => {
    const { container } = render(
      <MemoryRouter>
        <HeaderNav item={{ ...item, groups: [] } as unknown as NavItem} />
      </MemoryRouter>
    );
    expect(container).toBeEmptyDOMElement();
  });
});
