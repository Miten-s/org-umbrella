import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import limsApi from "@/utils/lims.axios.interceptor";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import Button from "@/components/ui/button/Button";
import type { ApprovalState } from "@/pages/lims/approvals/approvals.api";
import ComponentLine, { type ViewComponent } from "./SampleViewLine";
import { workspaceUrl } from "./sampleRoutes";

interface SampleView {
  sopNumber: string | null;
  sampleId: string;
  sampleName: string | null;
  status: string;
  batch: { batchId: string; name: string } | null;
  lot: { lotId: string; name: string } | null;
  labGroup: string | null;
  inspectionPlan: { inspectionId: string; name: string } | null;
  sampleTemplate: { sampleTemplateId: string; name: string } | null;
  description: string | null;
  comments: string | null;
  tests: {
    testId: string;
    name: string | null;
    repeatNumber: number;
    result: string | null;
    components: ViewComponent[];
  }[];
  approval: ApprovalState;
}

/** Day-first, like every date result on the page: "22-12-2026 10:30". */
const dayFirst = (date: Date) => {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getDate())}-${two(date.getMonth() + 1)}-${date.getFullYear()} ${two(date.getHours())}:${two(date.getMinutes())}`;
};

/** Client "Individual Sample View": a read-only, printable page for one sample. */
const LimsSampleViewPage = () => {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["limsSample", "view", id],
    queryFn: async ({ signal }) =>
      (await limsApi.get(`/lims-samples/${id}/view`, { signal })).data
        .data as SampleView,
    enabled: Boolean(id)
  });

  if (isLoading || !data) return <LoadingSpinner />;
  const signed = data.approval.signOffs.filter(
    (row) => row.status === "Authorized" || row.status === "Rejected"
  );

  const info = (label: string, value?: string | null) => (
    <div className="text-sm">
      <span className="text-gray-500 dark:text-gray-400">{label}: </span>
      {value || "—"}
    </div>
  );

  const general: [string, string | null][] = [
    [
      t("limsBatch"),
      data.batch ? `${data.batch.batchId} · ${data.batch.name}` : null
    ],
    [t("approvalLabGroup"), data.labGroup],
    [
      t("limsInspectionPlan"),
      data.inspectionPlan
        ? `${data.inspectionPlan.inspectionId} · ${data.inspectionPlan.name}`
        : null
    ],
    [
      t("limsSampleTemplate"),
      data.sampleTemplate
        ? `${data.sampleTemplate.sampleTemplateId} · ${data.sampleTemplate.name}`
        : null
    ]
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2 print:hidden">
        <Link to={workspaceUrl(id)}>
          <Button variant="outline">{t("approvalBack")}</Button>
        </Link>
        <Button variant="primary" onClick={() => window.print()}>
          {t("approvalPrint")}
        </Button>
      </div>
      <article className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 dark:text-white print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-2 border-b border-gray-200 pb-3 text-sm dark:border-gray-800">
          <span>
            {t("approvalSopNumber")}: {data.sopNumber || "—"}
          </span>
          <span>
            {t("approvalDate")}: {dayFirst(new Date())}
          </span>
        </header>
        <h1 className="text-center text-lg font-bold">
          {t("approvalSampleInfoFor")}: {data.sampleId}
          {data.sampleName ? `: ${data.sampleName}` : ""}
        </h1>

        <section className="space-y-2">
          <h2 className="font-semibold">{t("approvalGeneralInfo")}</h2>
          <table className="w-full border-collapse text-sm">
            <tbody>
              {general.map(([label, value]) => (
                <tr key={label}>
                  <th
                    scope="row"
                    className="w-1/3 border border-gray-300 px-3 py-2 text-left font-semibold dark:border-gray-700"
                  >
                    {label}
                  </th>
                  <td className="border border-gray-300 px-3 py-2 dark:border-gray-700">
                    {value || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="space-y-5">
          <h2 className="font-semibold">{t("approvalTestInfo")}</h2>
          {data.tests.length ? (
            data.tests.map((test, index) => (
              <div key={test.testId} className="space-y-2">
                <h3 className="break-after-avoid font-semibold">
                  {index + 1}) {test.name || test.testId}
                  {test.repeatNumber > 1 ? ` (#${test.repeatNumber})` : ""}:
                </h3>
                <div className="space-y-2 pl-5">
                  {test.components.map((c, i) => (
                    <ComponentLine key={i} c={c} />
                  ))}
                  {test.result ? (
                    <p className="text-sm">
                      <strong className="font-semibold">
                        {t("sampleViewTestResult")}:
                      </strong>{" "}
                      {test.result}
                    </p>
                  ) : null}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">{t("approvalNoTests")}</p>
          )}
        </section>

        <section className="space-y-1">
          <h2 className="font-semibold">{t("approvalSignatureInfo")}</h2>
          {signed.length ? (
            signed.map((row) => (
              <div key={row.id} className="text-sm">
                {row.inspectionStatus}: {row.status} by {row.doneByName ?? "—"}{" "}
                on {row.doneDate ? dayFirst(new Date(row.doneDate)) : "—"}
                {row.inspectionText ? ` — “${row.inspectionText}”` : ""}
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">{t("approvalNoSignatures")}</p>
          )}
        </section>

        <section className="space-y-1">
          <h2 className="font-semibold">{t("approvalOtherInfo")}</h2>
          {info(t("status"), data.status)}
          {info(t("description"), data.description)}
          {info(t("approvalComments"), data.comments)}
        </section>
      </article>
    </div>
  );
};

export default LimsSampleViewPage;
