import { useTranslation } from "react-i18next";
import { displayValue } from "@/pages/lims/analyses/componentValueText";

export interface ViewComponent {
  name: string;
  type: string | null;
  value: string | null;
  valueLabel: string | null;
  unit: string | null;
  description: string | null;
  specLine: string | null;
  outOfRange: boolean;
}

/** Fixed wording: nothing for the user to fill in. */
const FIXED = ["BLANK", "DESCRIPTION"];

/** One component on the Sample View, headed by its own name: "Enter Quantity: 5 mg". Blank shows
 * the Specification's wording, Description the analysis's; what a user entered is italic. */
const SampleViewLine = ({ c }: { c: ViewComponent }) => {
  const { t } = useTranslation();
  const type = (c.type ?? "").toUpperCase();
  const fixed = FIXED.includes(type);

  let shown = c.valueLabel || c.value || "";
  if (type === "BLANK") shown = c.specLine ?? "";
  else if (type === "DESCRIPTION") shown = c.description ?? "";
  else if (type === "DATETIME")
    shown = displayValue({ type: "DATETIME" }, c.value ?? "", undefined);
  else if (shown && c.unit && ["VALUE", "CALCULATION"].includes(type))
    shown = `${shown} ${c.unit}`;

  const Value = fixed || type === "CALCULATION" ? "span" : "em";
  return (
    <p className="break-inside-avoid whitespace-pre-wrap break-words text-sm">
      <strong className="font-semibold">
        {c.name.replace(/\s*:\s*$/, "")}:
      </strong>{" "}
      {shown ? (
        <Value className={c.outOfRange ? "text-error-600" : undefined}>
          {shown}
        </Value>
      ) : (
        <span className="text-gray-400">—</span>
      )}
      {!fixed && c.specLine ? (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {" "}
          ({t("sampleViewSpecification")}: {c.specLine})
        </span>
      ) : null}
    </p>
  );
};

export default SampleViewLine;
