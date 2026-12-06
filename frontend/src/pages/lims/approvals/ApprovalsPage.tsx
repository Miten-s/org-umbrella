import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/data/TableStates";
import { StatusPill } from "@/components/data/cells/StatusPill";
import {
  fetchApprovals,
  isLabScope,
  type ApprovalScope,
  type LabApproval,
  type PendingApproval
} from "./approvals.api";
import { recordUrl, statusTone } from "./approvalStatus";

const when = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

/** Samples keep their sign-offs on a tab rather than the page itself. */
const openUrl = (item: { table: PendingApproval["table"]; recordId: string }) =>
  `${recordUrl(item.table, item.recordId)}${
    item.table === "sample" ? "?tab=approvals" : ""
  }`;

/**
 * One approval queue.
 *
 * All five scopes share this page and the one `/lims-approvals` endpoint —
 * only the filter differs, and the service applies it. The self-scoped
 * queues list what the user must act on; the lab-wide ones list records and
 * who they wait on, so their columns differ.
 */
const ApprovalsPage = ({
  scope,
  titleKey,
  hintKey
}: {
  scope: ApprovalScope;
  titleKey: string;
  hintKey: string;
}) => {
  const { t } = useTranslation();
  const lab = isLabScope(scope);
  const { data, isLoading } = useQuery({
    queryKey: ["limsApprovals", scope],
    queryFn: ({ signal }) => fetchApprovals(scope, signal),
    staleTime: 0
  });

  const headers = lab
    ? [
        t("approvalModule"),
        t("approvalRecord"),
        t("approvalStatusColumn"),
        t("approvalWaitingOn"),
        t("approvalProgress"),
        t("limsInspectionPlan"),
        t("approvalLastAction"),
        ""
      ]
    : [
        t("approvalModule"),
        t("approvalRecord"),
        t("approvalInspectionStatus"),
        t("limsInspectionPlan"),
        t("approvalAssignedOn"),
        ""
      ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
          {t(titleKey)}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{t(hintKey)}</p>
      </div>
      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        {isLoading ? (
          <LoadingSpinner />
        ) : !data?.length ? (
          <EmptyState
            title={t("approvalNothingWaiting")}
            message={t(
              lab ? "approvalNoneInScope" : "approvalNothingWaitingBody"
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  {headers.map((header, index) => (
                    <th key={header || index} className="px-3 py-2">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((item) => {
                  const record = [item.businessId, item.name]
                    .filter(Boolean)
                    .join(" · ");
                  const plan = item.plan
                    ? `${item.plan.inspectionId} · ${item.plan.name}`
                    : "—";
                  return (
                    <tr
                      key={`${item.table}-${item.recordId}`}
                      className="border-b border-gray-100 dark:border-gray-800"
                    >
                      <td className="px-3 py-2">{item.entityName}</td>
                      <td className="px-3 py-2">{record}</td>
                      {lab ? (
                        <>
                          <td className="px-3 py-2">
                            <StatusPill
                              tone={statusTone((item as LabApproval).status)}
                              label={(item as LabApproval).status}
                            />
                          </td>
                          <td className="px-3 py-2">
                            {(item as LabApproval).waitingOn.length
                              ? (item as LabApproval).waitingOn
                                  .map((who) => who.name ?? "—")
                                  .join(", ")
                              : "—"}
                          </td>
                          <td className="px-3 py-2">
                            {(item as LabApproval).signedCount}/
                            {(item as LabApproval).totalSteps}
                          </td>
                          <td className="px-3 py-2">{plan}</td>
                          <td className="px-3 py-2">
                            {when((item as LabApproval).lastActionOn)}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-2">
                            {(item as PendingApproval).step}
                            {item.eSign ? " · e-sign" : ""}
                          </td>
                          <td className="px-3 py-2">{plan}</td>
                          <td className="px-3 py-2">
                            {when((item as PendingApproval).assignedOn)}
                          </td>
                        </>
                      )}
                      <td className="px-3 py-2 text-right">
                        <Link
                          className="text-brand-600 hover:underline dark:text-brand-400"
                          to={openUrl(item)}
                        >
                          {t("approvalOpen")}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApprovalsPage;
