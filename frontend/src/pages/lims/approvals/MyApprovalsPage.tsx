import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/data/TableStates";
import { fetchMyApprovals } from "./approvals.api";
import { recordUrl } from "./approvalStatus";

/** Everything waiting for the signed-in user's signature, across modules. */
const MyApprovalsPage = () => {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ["limsMyApprovals"],
    queryFn: ({ signal }) => fetchMyApprovals(signal),
    staleTime: 0
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
          {t("approvalMyApprovals")}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {t("approvalMyApprovalsHint")}
        </p>
      </div>
      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        {isLoading ? (
          <LoadingSpinner />
        ) : !data?.length ? (
          <EmptyState
            title={t("approvalNothingWaiting")}
            message={t("approvalNothingWaitingBody")}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <th className="px-3 py-2">{t("approvalModule")}</th>
                  <th className="px-3 py-2">{t("approvalRecord")}</th>
                  <th className="px-3 py-2">{t("approvalInspectionStatus")}</th>
                  <th className="px-3 py-2">{t("limsInspectionPlan")}</th>
                  <th className="px-3 py-2">{t("approvalAssignedOn")}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr
                    key={`${item.table}-${item.recordId}`}
                    className="border-b border-gray-100 dark:border-gray-800"
                  >
                    <td className="px-3 py-2">{item.entityName}</td>
                    <td className="px-3 py-2">
                      {[item.businessId, item.name].filter(Boolean).join(" · ")}
                    </td>
                    <td className="px-3 py-2">
                      {item.step}
                      {item.eSign ? " · e-sign" : ""}
                    </td>
                    <td className="px-3 py-2">
                      {item.plan
                        ? `${item.plan.inspectionId} · ${item.plan.name}`
                        : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {new Date(item.assignedOn).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Link
                        className="text-brand-600 hover:underline dark:text-brand-400"
                        to={`${recordUrl(item.table, item.recordId)}${item.table === "sample" ? "?tab=approvals" : ""}`}
                      >
                        {t("approvalOpen")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyApprovalsPage;
