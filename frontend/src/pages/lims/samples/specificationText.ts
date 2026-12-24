import type { LimsPhrase } from "@/pages/lims/phrases/LimsPhrase.types";
import type { ComponentSpec } from "@/pages/lims/analyses/componentValue";
import { displayValue } from "@/pages/lims/analyses/componentValueText";
import type { ResultLimit } from "@/pages/lims/analyses/resultCheck";

const text = (value: unknown) =>
  value === undefined || value === null ? "" : String(value).trim();

/** A Specification limit as the user reads it: "1 – 10 mg", "≥ 1 mg", "Pass", the expected
 * answer, or a Blank component's specification wording. Empty when there is none. */
export const specificationText = (
  spec: ComponentSpec,
  limit: ResultLimit | undefined,
  pickLists: { rows: LimsPhrase[] } | undefined
): string => {
  if (!limit) return "";
  switch (spec.type) {
    case "VALUE":
    case "CALCULATION": {
      const [low, high] = [text(limit.min), text(limit.max)];
      const range =
        low && high
          ? `${low} – ${high}`
          : low
            ? `≥ ${low}`
            : high && `≤ ${high}`;
      return range && spec.unit ? `${range} ${spec.unit}` : range;
    }
    case "LIST":
      return displayValue(spec, text(limit.phrase), pickLists);
    case "BOOLEAN":
      return displayValue(spec, text(limit.boolean), pickLists);
    case "TEXT":
    case "BLANK":
      return text(limit.text);
    default:
      return "";
  }
};
