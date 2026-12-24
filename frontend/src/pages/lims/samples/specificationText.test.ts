import { describe, expect, it } from "vitest";
import { hasLimit, statusOf } from "@/pages/lims/analyses/resultCheck";
import { specificationText } from "./specificationText";

const read = (type: string, limit?: object, unit?: string) =>
  specificationText({ type, unit }, limit, undefined);

describe("specificationText", () => {
  it("writes ranges with their unit", () => {
    expect(read("VALUE", { min: "1", max: "10" }, "mg")).toBe("1 – 10 mg");
    expect(read("VALUE", { min: "0" })).toBe("≥ 0");
    expect(read("CALCULATION", { max: 5 })).toBe("≤ 5");
    expect(read("VALUE", {}, "mg")).toBe("");
  });

  it("shows expected answers and a Blank component's wording", () => {
    expect(read("BOOLEAN", { boolean: "true" })).toBe("Yes");
    expect(read("TEXT", { text: "Clear" })).toBe("Clear");
    expect(read("BLANK", { text: "White powder.\nNo odour." })).toBe(
      "White powder.\nNo odour."
    );
  });

  it("is empty without a limit", () => {
    expect(read("VALUE")).toBe("");
  });

  it("never judges a result by a Blank component's wording", () => {
    expect(hasLimit("BLANK", { text: "White powder" })).toBe(false);
    expect(statusOf("BLANK", { text: "White powder" }, "x")).toBe("Report");
  });
});
