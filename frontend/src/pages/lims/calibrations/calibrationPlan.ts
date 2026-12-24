/** The plans a calibration can repeat on, and the unit "every N" counts in. */
export const CALIBRATION_PLANS = [
  { value: "Daily", labelKey: "limsPlanDaily", unitKey: "limsUnitDays" },
  { value: "Weekly", labelKey: "limsPlanWeekly", unitKey: "limsUnitWeeks" },
  { value: "Monthly", labelKey: "limsPlanMonthly", unitKey: "limsUnitMonths" },
  { value: "Yearly", labelKey: "limsPlanYearly", unitKey: "limsUnitYears" }
] as const;

const iso = (date: Date) => date.toISOString().slice(0, 10);

/** When the next calibration falls due: `last` plus every N days/weeks/months/years. A month
 * without that day uses its last one (31 Jan + 1 month = 28 Feb). Null when it can't be told. */
export const nextDueDate = (
  last: string | undefined,
  plan: string | undefined,
  interval: number | string | undefined | null
): string | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(last ?? "");
  const every = Number(interval || 1);
  if (!m || !Number.isInteger(every) || every < 1) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  if (plan === "Daily" || plan === "Weekly")
    return iso(
      new Date(Date.UTC(year, month, day + every * (plan === "Weekly" ? 7 : 1)))
    );
  if (plan !== "Monthly" && plan !== "Yearly") return null;
  const months = month + every * (plan === "Yearly" ? 12 : 1);
  const lastDay = new Date(Date.UTC(year, months + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(year, months, Math.min(day, lastDay))));
};
