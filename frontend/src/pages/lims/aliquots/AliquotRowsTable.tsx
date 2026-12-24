import { useTranslation } from "react-i18next";
import Label from "@/components/common/form/Label";
import Input from "@/components/common/form/input/InputField";
import Button from "@/components/ui/button/Button";
import { TrashBinIcon } from "@/public/icons";
import { suggestedAliquotIds } from "./aliquotRows";
import type { LimsAliquotRow } from "./LimsAliquot.types";

interface AliquotRowsTableProps {
  rows: LimsAliquotRow[];
  onChange: (rows: LimsAliquotRow[]) => void;
  /** Names rows left without an ID: SET-1, SET-2 … */
  setId: string;
  disabled?: boolean;
  canAdd?: boolean;
  error?: string;
}

const COLUMNS = [
  { key: "aliquotId", labelKey: "limsAliquotId", maxLength: 100 },
  { key: "description", labelKey: "description", maxLength: 1000 },
  { key: "quantity", labelKey: "limsQuantity", type: "number" },
  { key: "unit", labelKey: "limsUnit", maxLength: 50 }
] as const;

/** One editable line per aliquot, all open at once — "Number of aliquots" decides how many. */
const AliquotRowsTable = ({
  rows,
  onChange,
  setId,
  disabled = false,
  canAdd = true,
  error
}: AliquotRowsTableProps) => {
  const { t } = useTranslation();
  const ids = suggestedAliquotIds(rows, setId);
  const patch = (index: number, key: string, value: string) =>
    onChange(
      rows.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    );

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Label className="mb-0">
          {t("limsAliquotsList")} ({rows.length})
        </Label>
        {!disabled ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!canAdd}
            onClick={() => onChange([...rows, {}])}
          >
            {t("limsAddRow")}
          </Button>
        ) : null}
      </div>
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            <tr>
              <th className="w-12 px-3 py-2 font-medium">#</th>
              {COLUMNS.map((column) => (
                <th key={column.key} className="px-2 py-2 font-medium">
                  {t(column.labelKey)}
                </th>
              ))}
              {disabled ? null : <th className="w-12 px-2 py-2" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={index}
                className="border-t border-gray-100 dark:border-gray-800"
              >
                <td className="px-3 py-1.5 text-gray-500">{index + 1}</td>
                {COLUMNS.map((column) => (
                  <td key={column.key} className="px-2 py-1.5">
                    {disabled ? (
                      String(row[column.key] ?? "") || "—"
                    ) : (
                      <Input
                        aria-label={`${t(column.labelKey)} ${index + 1}`}
                        type={"type" in column ? column.type : "text"}
                        maxLength={
                          "maxLength" in column ? column.maxLength : undefined
                        }
                        upperCase={column.key === "aliquotId"}
                        placeholder={
                          column.key === "aliquotId" ? ids[index] : undefined
                        }
                        value={String(row[column.key] ?? "")}
                        onChange={(event) =>
                          patch(index, column.key, event.target.value)
                        }
                        className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      />
                    )}
                  </td>
                ))}
                {disabled ? null : (
                  <td className="px-2 py-1.5 text-right">
                    <button
                      type="button"
                      aria-label={`${t("delete")} ${index + 1}`}
                      onClick={() =>
                        onChange(rows.filter((_, i) => i !== index))
                      }
                      className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                      <TrashBinIcon className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length ? (
          <p className="px-3 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            {t(disabled ? "limsNoRows" : "limsAliquotsNoRowsHint")}
          </p>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
    </div>
  );
};

export default AliquotRowsTable;
