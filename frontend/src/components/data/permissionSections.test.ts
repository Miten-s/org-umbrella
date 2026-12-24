import { describe, expect, it, vi } from "vitest";
import type { TFunction } from "i18next";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: null }) }));

const { buildPermissionSections, togglePermissions } =
  await import("./permissionSections");
const t = ((key: string) => key) as unknown as TFunction;

const sectionsFor = (...permissions: string[]) =>
  buildPermissionSections(permissions, t);

describe("buildPermissionSections", () => {
  it("follows the menu's order and names, whatever order they arrive in", () => {
    const sections = sectionsFor(
      "LIMS:VIEW:SAMPLE",
      "LIMS:DELETE:GROUP",
      "LIMS:VIEW:PHRASE",
      "LIMS:VIEW:GROUP",
      "LIMS:CREATE:GROUP"
    );
    expect(sections.map((section) => section.title)).toEqual([
      "limsAccessControl",
      "limsMasterData",
      "limsLabExecutions"
    ]);
    const [group] = sections[0].entities;
    expect(group.label).toBe("limsGroups");
    expect(group.items.map((item) => item.action)).toEqual([
      "VIEW",
      "CREATE",
      "DELETE"
    ]);
  });

  it("puts full access first and what no menu shows last", () => {
    const sections = sectionsFor(
      "LIMS:VIEW:MADE_UP",
      "LIMS:VIEW:GROUP",
      "LIMS:OPERATE:ALL"
    );
    expect(sections[0].entities[0].label).toBe("permissionFullAccess");
    const last = sections[sections.length - 1];
    expect(last.title).toBe("permissionOther");
    expect(last.entities[0].label).toBe("Made Up");
  });
});

describe("togglePermissions", () => {
  const entity = sectionsFor(
    "LIMS:VIEW:GROUP",
    "LIMS:CREATE:GROUP",
    "LIMS:UPDATE:GROUP"
  )[0].entities[0];

  it("brings View along with any other permission", () => {
    expect(togglePermissions([], entity, ["LIMS:CREATE:GROUP"], true)).toEqual([
      "LIMS:VIEW:GROUP",
      "LIMS:CREATE:GROUP"
    ]);
  });

  it("drops the rest with View, and only itself otherwise", () => {
    const all = entity.items.map((item) => item.key);
    expect(togglePermissions(all, entity, ["LIMS:VIEW:GROUP"], false)).toEqual(
      []
    );
    expect(
      togglePermissions(all, entity, ["LIMS:CREATE:GROUP"], false)
    ).toEqual(["LIMS:VIEW:GROUP", "LIMS:UPDATE:GROUP"]);
  });
});
