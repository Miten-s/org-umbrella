import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SampleViewLine, { type ViewComponent } from "./SampleViewLine";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}));

const line = (c: Partial<ViewComponent>) =>
  render(
    <SampleViewLine
      c={{
        name: "Enter Quantity",
        type: "VALUE",
        value: null,
        valueLabel: null,
        unit: null,
        description: null,
        specLine: null,
        outOfRange: false,
        ...c
      }}
    />
  ).container;

describe("SampleViewLine", () => {
  it("heads the line with the component name and sets entered values in italics", () => {
    expect(line({ value: "5", unit: "mg" })).toHaveTextContent(
      "Enter Quantity: 5 mg"
    );
    expect(screen.getByText("5 mg").tagName).toBe("EM");
  });

  it("does not double a colon the name already ends with", () => {
    expect(
      line({ name: "Remarks:", type: "TEXT", value: "ok" })
    ).toHaveTextContent(/^Remarks: ok$/);
  });

  it("shows Blank from the Specification and Description from the analysis, not italic", () => {
    const blank = line({
      type: "BLANK",
      specLine: "Stir well",
      description: "x"
    });
    expect(blank).toHaveTextContent(/^Enter Quantity: Stir well$/);
    const fixed = line({ type: "DESCRIPTION", description: "Static process" });
    expect(fixed).toHaveTextContent(/^Enter Quantity: Static process$/);
    expect(document.querySelector("em")).toBeNull();
  });

  it("keeps a calculated result upright and shows its specification", () => {
    const c = line({
      type: "CALCULATION",
      value: "7",
      unit: "%",
      specLine: "NMT 9 %"
    });
    expect(c).toHaveTextContent(
      "Enter Quantity: 7 % (sampleViewSpecification: NMT 9 %)"
    );
    expect(c.querySelector("em")).toBeNull();
  });

  it("uses the answer's name and a day-first date", () => {
    expect(
      line({ type: "BOOLEAN", value: "true", valueLabel: "Pass" })
    ).toHaveTextContent("Enter Quantity: Pass");
    expect(
      line({ type: "DATETIME", value: "2026-12-22T10:30" })
    ).toHaveTextContent("Enter Quantity: 22-12-2026 10:30");
  });
});
