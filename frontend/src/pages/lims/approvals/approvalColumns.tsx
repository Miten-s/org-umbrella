import type { ColDef, ICellRendererParams } from "ag-grid-community";
import type { TFunction } from "i18next";
import { StatusPill } from "@/components/data/cells/StatusPill";
import { statusTone } from "./approvalStatus";

/** STATUS and EXPECTED_STATUS list columns. `attr` is `approvalStatus` on Instruments. */
export const approvalStatusColumns = <T extends Record<string, any>>(
  t: TFunction,
  attr: "status" | "approvalStatus" = "status"
): ColDef<T>[] => [
  {
    colId: attr,
    headerName: t("status"),
    flex: 0.7,
    minWidth: 130,
    sortable: false,
    valueGetter: (params) => params.data?.[attr] ?? "",
    cellRenderer: (params: ICellRendererParams<T>) =>
      params.value ? (
        <StatusPill
          label={String(params.value)}
          tone={statusTone(String(params.value))}
        />
      ) : (
        "—"
      )
  },
  {
    colId: "expectedStatus",
    headerName: t("approvalExpectedStatus"),
    flex: 0.7,
    minWidth: 140,
    sortable: false,
    valueGetter: (params) => params.data?.expectedStatus ?? "—"
  }
];
