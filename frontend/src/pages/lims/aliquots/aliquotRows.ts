import type { LimsAliquotRow } from "./LimsAliquot.types";

export const MAX_ALIQUOTS = 500;

const text = (value: unknown) =>
  value === undefined || value === null ? "" : String(value).trim();

export const isBlankAliquot = (row: LimsAliquotRow) =>
  !["aliquotId", "description", "quantity", "unit"].some((key) =>
    text(row[key])
  );

/** Opens blank rows, or takes rows off the end, until there are `count`. Rows taken off go to
 * `spare` and come back first when the number is raised again. */
export const resizeAliquots = (
  rows: LimsAliquotRow[],
  count: number,
  spare: LimsAliquotRow[] = []
): { rows: LimsAliquotRow[]; spare: LimsAliquotRow[] } => {
  if (count <= rows.length)
    return {
      rows: rows.slice(0, count),
      spare: [...rows.slice(count), ...spare]
    };
  const back = spare.slice(0, count - rows.length);
  const blank = Array.from(
    { length: count - rows.length - back.length },
    (): LimsAliquotRow => ({})
  );
  return {
    rows: [...rows, ...back, ...blank],
    spare: spare.slice(back.length)
  };
};

/** The ID each row gets when its own is left empty: SET-1, SET-2 … skipping any already used. */
export const suggestedAliquotIds = (rows: LimsAliquotRow[], setId: string) => {
  const base = text(setId).toUpperCase() || "ALIQUOT";
  const used = new Set(
    rows.map((row) => text(row.aliquotId).toUpperCase()).filter(Boolean)
  );
  let next = 1;
  return rows.map((row, index) => {
    const own = text(row.aliquotId).toUpperCase();
    if (own) return own;
    next = Math.max(next, index + 1);
    while (used.has(`${base}-${next}`)) next += 1;
    const id = `${base}-${next}`;
    used.add(id);
    return id;
  });
};

/** The rows as they are saved: every row has an ID, and Quantity is a number. */
export const aliquotsToSave = (rows: LimsAliquotRow[], setId: string) => {
  const ids = suggestedAliquotIds(rows, setId);
  return rows.map((row, index) => ({
    ...row,
    aliquotId: ids[index],
    quantity: text(row.quantity) ? Number(row.quantity) : undefined
  }));
};

/** The first ID used by two rows, if any. */
export const duplicateAliquotId = (rows: LimsAliquotRow[]) => {
  const seen = new Set<string>();
  for (const row of rows) {
    const id = text(row.aliquotId).toUpperCase();
    if (!id) continue;
    if (seen.has(id)) return id;
    seen.add(id);
  }
  return undefined;
};
