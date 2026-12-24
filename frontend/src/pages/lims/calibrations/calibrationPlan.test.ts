import { describe, expect, it } from "vitest";
import { nextDueDate } from "./calibrationPlan";

describe("nextDueDate", () => {
  it("adds every N days, weeks, months and years", () => {
    expect(nextDueDate("2026-01-10", "Daily", 5)).toBe("2026-01-15");
    expect(nextDueDate("2026-01-10", "Weekly", 2)).toBe("2026-01-24");
    expect(nextDueDate("2026-11-10", "Monthly", 3)).toBe("2027-02-10");
    expect(nextDueDate("2026-01-10", "Yearly", 1)).toBe("2027-01-10");
  });

  it("uses the last day when the month is shorter", () => {
    expect(nextDueDate("2026-01-31", "Monthly", 1)).toBe("2026-02-28");
    expect(nextDueDate("2028-02-29", "Yearly", 1)).toBe("2029-02-28");
  });

  it("counts a missing interval as one and gives up without a plan or date", () => {
    expect(nextDueDate("2026-01-10", "Monthly", "")).toBe("2026-02-10");
    expect(nextDueDate("", "Monthly", 1)).toBeNull();
    expect(nextDueDate("2026-01-10", "", 1)).toBeNull();
    expect(nextDueDate("2026-01-10", "Monthly", -1)).toBeNull();
  });
});
