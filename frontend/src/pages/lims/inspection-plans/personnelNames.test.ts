import { describe, expect, it } from "vitest";
import { refId, refName } from "@/lib/query/normalizeId";
import type { LimsPersonnelRow } from "./LimsInspectionPlan.types";

/** Exactly how LimsInspectionPlanForm seeds the Personnel grid from a record. */
const seed = (rows: Record<string, unknown>[]) =>
  rows.map((row) => ({
    ...row,
    person: refId(row.person),
    personName: refName(row.person),
    role: refId(row.role),
    roleName: refName(row.role)
  }));

/** Exactly what the form sends back for one row. */
const forSubmit = (row: LimsPersonnelRow) => {
  const { personName: _p, roleName: _r, ...rest } = row;
  return rest.inspectionType === "User"
    ? { ...rest, role: "" }
    : rest.inspectionType === "Role"
      ? { ...rest, person: "" }
      : rest;
};

// The server sends person and role as { id, name } refs.
const saved = [
  {
    inspectionType: "User",
    orderNo: 1,
    person: { id: "d941d6dc-4f5e-4b0c-9cc5-a2bb2e1d62c1", name: "Parth Patel" },
    role: null
  },
  {
    inspectionType: "Role",
    orderNo: 2,
    person: null,
    role: { id: "56286b9b-9166-4146-9eed-a90d43565796", name: "Lab Manager" }
  }
];

describe("Personnel tab — names, not ids", () => {
  it("keeps the id for the select and the name for display", () => {
    const [person, role] = seed(saved);
    expect(person.person).toBe("d941d6dc-4f5e-4b0c-9cc5-a2bb2e1d62c1");
    expect(person.personName).toBe("Parth Patel");
    expect(role.role).toBe("56286b9b-9166-4146-9eed-a90d43565796");
    expect(role.roleName).toBe("Lab Manager");
  });

  it("gives the grid a label so a reloaded row never prints a UUID", () => {
    const [person, role] = seed(saved) as LimsPersonnelRow[];
    // Mirrors the columns' `selectedOption`.
    const label = (value: unknown, name: unknown) =>
      value ? String(name || value) : undefined;
    expect(label(person.person, person.personName)).toBe("Parth Patel");
    expect(label(role.role, role.roleName)).toBe("Lab Manager");
  });

  it("falls back to the id only when the server sent no name", () => {
    const [row] = seed([{ inspectionType: "User", person: { id: "abc" } }]);
    expect(row.personName).toBe("");
    expect(String(row.personName || row.person)).toBe("abc");
  });

  it("strips the display names before sending, keeping the stored id", () => {
    const [person, role] = seed(saved) as LimsPersonnelRow[];
    const sentPerson = forSubmit(person);
    const sentRole = forSubmit(role);
    expect(sentPerson).not.toHaveProperty("personName");
    expect(sentPerson).not.toHaveProperty("roleName");
    expect(sentPerson.person).toBe("d941d6dc-4f5e-4b0c-9cc5-a2bb2e1d62c1");
    // A row names one or the other, never both.
    expect(sentPerson.role).toBe("");
    expect(sentRole.person).toBe("");
    expect(sentRole.role).toBe("56286b9b-9166-4146-9eed-a90d43565796");
  });
});
