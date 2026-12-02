import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import limsApi from "@/utils/lims.axios.interceptor";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import Button from "@/components/ui/button/Button";
import type { ApprovalState } from "@/pages/lims/approvals/approvals.api";
import { workspaceUrl } from "./sampleRoutes";

interface ViewComponent {
  name: string;
  type: string | null;
  value: string | null;
  valueLabel: string | null;
  unit: string | null;
  description: string | null;
  specLine: string | null;
  outOfRange: boolean;
}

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

const PROMPTS: Record<string, string> = {
  VALUE: "Enter value",
  TEXT: "Enter your remarks",
  LIST: "Selected value",
  BOOLEAN: "Result",
  DATETIME: "Performed at",
  ENTITY: "Entity",
  CALCULATION: "Calculated value"
};

/** One line per component: fixed text stays plain, what the user entered is italic. */
const ComponentLine = ({ c }: { c: ViewComponent }) => {
  const type = (c.type ?? "").toUpperCase();
  if (type === "BLANK")
    return <p className="text-sm">{c.specLine ?? c.description ?? "—"}</p>;
  if (type === "DESCRIPTION")
    return <p className="text-sm">{c.description ?? "—"}</p>;
  const raw = c.valueLabel || c.value;
  const shown =
    type === "DATETIME" && raw && !Number.isNaN(Date.parse(raw))
      ? new Date(raw).toLocaleString()
      : type === "BOOLEAN" && raw
        ? raw === "true"
          ? "Yes"
          : raw === "false"
            ? "No"
            : raw
        : raw;
  return (
    <p className="text-sm">
      {PROMPTS[type] ?? "Value"}:{" "}
      {shown ? (
        <em className={c.outOfRange ? "text-error-600" : ""}>
          {shown}
          {c.unit && type !== "ENTITY" ? ` ${c.unit}` : ""}
        </em>
      ) : (
        <span className="text-gray-400">—</span>
      )}
      {c.specLine ? (
        <span className="ml-2 text-xs text-gray-500">(Spec: {c.specLine})</span>
      ) : null}
    </p>
  );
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
      <article className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 dark:text-white print:border-0">
        <header className="flex flex-wrap justify-between gap-2 border-b border-gray-200 pb-3 text-sm dark:border-gray-800">
          <span>
            {t("approvalSopNumber")}: {data.sopNumber || "—"}
          </span>
          <span>
            {t("approvalDate")}: {new Date().toLocaleString()}
          </span>
        </header>
        <h1 className="text-lg font-semibold">
          {t("approvalSampleInfoFor")}: {data.sampleId}
          {data.sampleName ? `: ${data.sampleName}` : ""}
        </h1>

        <section className="space-y-1">
          <h2 className="font-semibold">{t("approvalGeneralInfo")}</h2>
          {info(
            t("limsBatch"),
            data.batch ? `${data.batch.batchId} · ${data.batch.name}` : null
          )}
          {info(t("approvalLabGroup"), data.labGroup)}
          {info(
            t("limsInspectionPlan"),
            data.inspectionPlan
              ? `${data.inspectionPlan.inspectionId} · ${data.inspectionPlan.name}`
              : null
          )}
          {info(
            t("limsSampleTemplate"),
            data.sampleTemplate
              ? `${data.sampleTemplate.sampleTemplateId} · ${data.sampleTemplate.name}`
              : null
          )}
          {info(t("status"), data.status)}
        </section>

        <section className="space-y-4">
          <h2 className="font-semibold">{t("approvalTestInfo")}</h2>
          {data.tests.length ? (
            data.tests.map((test, index) => (
              <div key={test.testId} className="space-y-2">
                <h3 className="font-medium">
                  {t("approvalTestN", { n: index + 1 })}: {test.name}
                  {test.repeatNumber > 1 ? ` (#${test.repeatNumber})` : ""}
                  {test.result ? ` — ${test.result}` : ""}
                </h3>
                {test.components.map((c, i) => (
                  <div
                    key={i}
                    className="border-l-2 border-gray-200 pl-3 dark:border-gray-700"
                  >
                    <div className="text-xs font-semibold uppercase text-gray-500">
                      {c.name}
                    </div>
                    <ComponentLine c={c} />
                  </div>
                ))}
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
                on{" "}
                {row.doneDate ? new Date(row.doneDate).toLocaleString() : "—"}
                {row.inspectionText ? ` — “${row.inspectionText}”` : ""}
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">{t("approvalNoSignatures")}</p>
          )}
        </section>

        <section className="space-y-1">
          <h2 className="font-semibold">{t("approvalOtherInfo")}</h2>
          {info(t("description"), data.description)}
          {info(t("approvalComments"), data.comments)}
        </section>
      </article>
    </div>
  );
};

export default LimsSampleViewPage;
