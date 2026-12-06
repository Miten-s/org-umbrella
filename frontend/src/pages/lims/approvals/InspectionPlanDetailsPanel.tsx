import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/data/TableStates";
import { StatusPill } from "@/components/data/cells/StatusPill";
import { fetchApprovalState } from "./approvals.api";
import { statusTone, type ApprovalTable } from "./approvalStatus";

const when = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

/**
 * A record's inspection history, read-only.
 *
 * One row per sign-off step of every cycle, newest cycle first — the plan
 * that was applied, who each step named, and what they did. It reads the
 * same `/lims-approvals/:table/:id` state the signing panel does, so the
 * two can never disagree; the service resolves person and role to names, so
 * no identifier is ever shown here.
 */
const InspectionPlanDetailsPanel = ({
  table,
  recordId
}: {
  table: ApprovalTable;
  recordId: string;
}) => {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ["limsApproval", table, recordId],
    queryFn: ({ signal }) => fetchApprovalState(table, recordId, signal),
    staleTime: 0
  });

  if (isLoading) return <LoadingSpinner />;
  if (!data?.signOffs.length)
    return (
      <EmptyState
        title={t("inspectionNoHistory")}
        message={t("inspectionNoHistoryBody")}
      />
    );

  const rows = [...data.signOffs].sort(
    (a, b) => b.cycle - a.cycle || a.orderNo - b.orderNo
  );

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          {t("inspectionPlanDetails")}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {data.plan
            ? `${data.plan.inspectionId} · ${data.plan.name}`
            : t("inspectionNoPlan")}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <th className="px-3 py-2">{t("inspectionVersion")}</th>
              <th className="px-3 py-2">{t("inspectionPlanType")}</th>
              <th className="px-3 py-2">{t("inspectionPlanUser")}</th>
              <th className="px-3 py-2">{t("inspectionPlanRole")}</th>
              <th className="px-3 py-2">{t("inspectionStep")}</th>
              <th className="px-3 py-2">{t("approvalStatusColumn")}</th>
              <th className="px-3 py-2">{t("inspectionOldStatus")}</th>
              <th className="px-3 py-2">{t("inspectionComment")}</th>
              <th className="px-3 py-2">{t("inspectionActualUser")}</th>
              <th className="px-3 py-2">{t("inspectionDateInspected")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-gray-100 dark:border-gray-800"
              >
                <td className="px-3 py-2">{row.cycle}</td>
                <td className="px-3 py-2">{row.type ?? "—"}</td>
                <td className="px-3 py-2">{row.person?.name ?? "—"}</td>
                <td className="px-3 py-2">{row.role?.name ?? "—"}</td>
                <td className="px-3 py-2">{row.inspectionStatus}</td>
                <td className="px-3 py-2">
                  <StatusPill
                    tone={statusTone(row.status)}
                    label={row.status}
                  />
                </td>
                <td className="px-3 py-2">{row.oldStatus ?? "—"}</td>
                <td className="px-3 py-2">{row.inspectionText ?? "—"}</td>
                <td className="px-3 py-2">{row.doneByName ?? "—"}</td>
                <td className="px-3 py-2">{when(row.doneDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InspectionPlanDetailsPanel;
