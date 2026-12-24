import { answerKey, answerLabel, specLine } from "./sample-view-text";

const lists = new Map([
  [answerKey("RATING", "R1"), "Excellent"],
  [answerKey("COLOUR", "R1"), "Red"]
]);
const pairs = new Map([["PF", "Pass / Fail"]]);
const rating = { type: "LIST", list: "RATING" };
const passFail = { type: "BOOLEAN", option: "PF" };

describe("answerLabel", () => {
  it("names a list answer from the component's own list", () => {
    expect(answerLabel(rating, "R1", lists, pairs)).toBe("Excellent");
    expect(
      answerLabel({ type: "LIST", list: "COLOUR" }, "R1", lists, pairs)
    ).toBe("Red");
    expect(answerLabel(rating, "GONE", lists, pairs)).toBeNull();
  });

  it("uses the Boolean component's own pair, or Yes / No without one", () => {
    expect(answerLabel(passFail, "true", lists, pairs)).toBe("Pass");
    expect(answerLabel(passFail, "false", lists, pairs)).toBe("Fail");
    expect(answerLabel({ type: "BOOLEAN" }, "false", lists, pairs)).toBe("No");
  });

  it("leaves other types and empty answers alone", () => {
    expect(answerLabel({ type: "TEXT" }, "true", lists, pairs)).toBeNull();
    expect(answerLabel(passFail, null, lists, pairs)).toBeNull();
  });
});

describe("specLine", () => {
  const line = (
    component: Parameters<typeof specLine>[0],
    limit: Parameters<typeof specLine>[1],
    unit: string | null = null
  ) => specLine(component, limit, unit, lists, pairs);

  it("writes ranges with their unit", () => {
    const value = { type: "VALUE" };
    expect(line(value, { min: "1", max: "5" }, "mg")).toBe("1 – 5 mg");
    expect(line(value, { min: "1" }, "mg")).toBe("NLT 1 mg");
    expect(line(value, { max: "5" })).toBe("NMT 5");
  });

  it("shows answer names, never stored codes", () => {
    expect(line(rating, { phrase: "R1" })).toBe("Excellent");
    expect(line(passFail, { boolean: "true" })).toBe("Pass");
  });

  it("returns a Blank component's full wording, or nothing without a limit", () => {
    expect(line({ type: "BLANK" }, { text: "Stir for 5 min" })).toBe(
      "Stir for 5 min"
    );
    expect(line({ type: "BLANK" }, undefined)).toBeNull();
  });
});
