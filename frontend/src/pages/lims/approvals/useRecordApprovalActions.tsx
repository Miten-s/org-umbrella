import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { CheckLineIcon, DocsIcon } from "@/public/icons";
import { Modal } from "@/components/ui/modal";
import { type AppDataTableRowAction } from "@/components/common/table/AppDataTable";
import ApprovalPanel from "./ApprovalPanel";
import InspectionPlanDetailsPanel from "./InspectionPlanDetailsPanel";
import type { ApprovalTable } from "./approvalStatus";

type Opened = { id: string; mode: "sign" | "details" } | null;

/**
 * "Inspection Signature" and "Inspection Plan details" for a module's rows.
 *
 * Every module carrying an approval workflow offers the same two entries, so
 * they are built once here rather than per list page. Both reuse the existing
 * approval state endpoint and `ApprovalPanel`, so signing behaves exactly as
 * it does on the record's own page — including the e-signature prompt.
 *
 * `viewPermission` is the module's VIEW: being named on the plan is what
 * actually lets someone sign, and the service enforces that, so VIEW is the
 * right floor for merely opening the panel.
 */
export const useRecordApprovalActions = <T extends { id: string }>({
  table,
  viewPermission
}: {
  table: ApprovalTable;
  viewPermission: string;
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [opened, setOpened] = useState<Opened>(null);
  const close = () => setOpened(null);

  const actions: AppDataTableRowAction<T>[] = useMemo(
    () => [
      {
        key: "inspectionSignature",
        label: t("inspectionSignature"),
        icon: CheckLineIcon,
        placement: "menu",
        permission: viewPermission,
        onClick: (row: T) => setOpened({ id: row.id, mode: "sign" })
      },
      {
        key: "inspectionPlanDetails",
        label: t("inspectionPlanDetails"),
        icon: DocsIcon,
        placement: "menu",
        permission: viewPermission,
        onClick: (row: T) => setOpened({ id: row.id, mode: "details" })
      }
    ],
    [t, viewPermission]
  );

  const dialogs = (
    <Modal
      isOpen={Boolean(opened)}
      onClose={close}
      className="max-w-4xl p-6 lg:p-8"
    >
      {opened?.mode === "sign" ? (
        <ApprovalPanel
          table={table}
          recordId={opened.id}
          onSigned={() => {
            // The row's status and every approval queue have just changed.
            queryClient.invalidateQueries({ queryKey: ["limsApprovals"] });
            close();
          }}
        />
      ) : opened?.mode === "details" ? (
        <InspectionPlanDetailsPanel table={table} recordId={opened.id} />
      ) : null}
    </Modal>
  );

  return { actions, dialogs };
};
