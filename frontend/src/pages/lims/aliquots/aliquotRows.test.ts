import { describe, expect, it } from "vitest";
import {
  aliquotsToSave,
  duplicateAliquotId,
  resizeAliquots,
  suggestedAliquotIds
} from "./aliquotRows";

describe("resizeAliquots", () => {
  it("opens as many rows as the number", () => {
    expect(resizeAliquots([], 3).rows).toEqual([{}, {}, {}]);
  });

  it("keeps rows it takes off and brings them back", () => {
    const rows = [{ unit: "a" }, { unit: "b" }, { unit: "c" }];
    const smaller = resizeAliquots(rows, 1);
    expect(smaller.rows).toEqual([{ unit: "a" }]);
    const again = resizeAliquots(smaller.rows, 4, smaller.spare);
    expect(again.rows).toEqual([...rows, {}]);
    expect(again.spare).toEqual([]);
  });
});

describe("aliquot IDs", () => {
  it("numbers empty IDs after the set and skips used ones", () => {
    expect(
      suggestedAliquotIds([{}, { aliquotId: "alq-3" }, {}, {}], "alq")
    ).toEqual(["ALQ-1", "ALQ-3", "ALQ-4", "ALQ-5"]);
  });

  it("gives every saved row an ID and a numeric quantity", () => {
    expect(
      aliquotsToSave([{ quantity: "2.50" }, { quantity: "" }], "")
    ).toEqual([
      { aliquotId: "ALIQUOT-1", quantity: 2.5 },
      { aliquotId: "ALIQUOT-2", quantity: undefined }
    ]);
  });

  it("finds an ID used twice, whatever its case", () => {
    expect(
      duplicateAliquotId([{ aliquotId: "a-1" }, {}, {}, { aliquotId: "A-1" }])
    ).toBe("A-1");
    expect(duplicateAliquotId([{}, {}])).toBeUndefined();
  });
});
