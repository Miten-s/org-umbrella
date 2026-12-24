import { splitBooleanPair } from "../configs/component-types";

/** Pick-list answers by `list|answer code`, as the Sample View shows them. */
export type AnswerNames = Map<string, string>;

export const answerKey = (list: string, code: string) => `${list}|${code}`;

interface ComponentKind {
  type: string | null;
  list?: string | null;
  /** BOOLEAN: which answer pair ("Pass / Fail") the component uses. */
  option?: string | null;
}

interface LimitValues {
  min?: string | null;
  max?: string | null;
  text?: string | null;
  phrase?: string | null;
  boolean?: string | null;
  calculation?: string | null;
}

/** What a stored answer says: "true" → "Pass", a pick-list code → its name. Null when the
 * value already reads as it should. */
export const answerLabel = (
  component: ComponentKind,
  value: string | null | undefined,
  listNames: AnswerNames,
  booleanPairs: Map<string, string>
): string | null => {
  if (!value) return null;
  if (component.type === "LIST")
    return component.list
      ? (listNames.get(answerKey(component.list, value)) ?? null)
      : null;
  if (component.type === "BOOLEAN") {
    const pair = splitBooleanPair(
      booleanPairs.get(component.option ?? "") ?? ""
    ) ?? ["Yes", "No"];
    return value === "true" ? pair[0] : value === "false" ? pair[1] : null;
  }
  return null;
};

/** The Specification limit as one readable line. */
export const specLine = (
  component: ComponentKind,
  limit: LimitValues | undefined,
  unit: string | null,
  listNames: AnswerNames,
  booleanPairs: Map<string, string>
): string | null => {
  if (!limit) return null;
  const u = unit ? ` ${unit}` : "";
  if (limit.min && limit.max) return `${limit.min} – ${limit.max}${u}`;
  if (limit.min) return `NLT ${limit.min}${u}`;
  if (limit.max) return `NMT ${limit.max}${u}`;
  const answer = limit.phrase || limit.boolean;
  if (answer)
    return answerLabel(component, answer, listNames, booleanPairs) ?? answer;
  return limit.text || limit.calculation || null;
};
