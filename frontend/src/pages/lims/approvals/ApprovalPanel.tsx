import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Button from "@/components/ui/button/Button";
import Label from "@/components/common/form/Label";
import Input from "@/components/common/form/input/InputField";
import TextArea from "@/components/common/form/input/TextArea";
import { Modal } from "@/components/ui/modal";
import { StatusPill } from "@/components/data/cells/StatusPill";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { toast } from "@/lib/toast";
import { fetchApprovalState, signApproval } from "./approvals.api";
import { statusTone, type ApprovalTable } from "./approvalStatus";

const errorMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } }).response?.data
    ?.message ?? fallback;

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

/** Approval status, the plan's sign-offs, and Approve / Reject for whoever is next. */
const ApprovalPanel = ({
  table,
  recordId,
  onSigned
}: {
  table: ApprovalTable;
  recordId: string;
  onSigned?: () => void;
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const queryKey = ["limsApproval", table, recordId];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchApprovalState(table, recordId, signal),
    staleTime: 0
  });
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [comment, setComment] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  if (isLoading || !data) return <LoadingSpinner />;

  const current = data.signOffs.filter((row) => row.cycle === data.cycle);
  const history = data.signOffs.filter((row) => row.cycle !== data.cycle);
  const close = () => {
    setAction(null);
    setComment("");
    setPassword("");
  };

  const submit = async () => {
    if (!action) return;
    if (action === "reject" && !comment.trim()) {
      toast(t("approvalRejectCommentRequired"), "error");
      return;
    }
    if (data.plan?.eSign && !password) {
      toast(t("approvalPasswordRequired"), "error");
      return;
    }
    setSaving(true);
    try {
      await signApproval(table, recordId, {
        action,
        comment: comment.trim() || undefined,
        password: data.plan?.eSign ? password : undefined
      });
      toast(
        action === "approve" ? t("approvalApproved") : t("approvalRejected"),
        "success"
      );
      close();
      await queryClient.invalidateQueries({ queryKey });
      await queryClient.invalidateQueries({ queryKey: ["limsMyApprovals"] });
      onSigned?.();
    } catch (error) {
      toast(errorMessage(error, t("approvalSignFailed")), "error");
    } finally {
      setSaving(false);
    }
  };

  const rowsTable = (rows: typeof current) => (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
            <th className="px-2 py-2">{t("approvalOrderNo")}</th>
            <th className="px-2 py-2">{t("approvalSigner")}</th>
            <th className="px-2 py-2">{t("approvalInspectionStatus")}</th>
            <th className="px-2 py-2">{t("status")}</th>
            <th className="px-2 py-2">{t("approvalComment")}</th>
            <th className="px-2 py-2">{t("approvalDoneBy")}</th>
            <th className="px-2 py-2">{t("approvalDoneOn")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-gray-100 dark:border-gray-800"
            >
              <td className="px-2 py-2">{row.orderNo}</td>
              <td className="px-2 py-2">
                {row.type === "Role"
                  ? `${t("limsRole")}: ${row.role?.name ?? "—"}`
                  : (row.person?.name ?? "—")}
              </td>
              <td className="px-2 py-2">{row.inspectionStatus}</td>
              <td className="px-2 py-2">
                <StatusPill
                  label={row.status}
                  center={false}
                  tone={
                    row.status === "Authorized"
                      ? "success"
                      : row.status === "Rejected"
                        ? "error"
                        : row.status === "Pending"
                          ? "warning"
                          : "neutral"
                  }
                />
              </td>
              <td className="px-2 py-2">{row.inspectionText ?? "—"}</td>
              <td className="px-2 py-2">{row.doneByName ?? "—"}</td>
              <td className="px-2 py-2">{formatDate(row.doneDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {t("status")}
          </div>
          <StatusPill
            label={data.status}
            center={false}
            tone={statusTone(data.status)}
          />
        </div>
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {t("approvalExpectedStatus")}
          </div>
          <div className="py-2 text-sm">{data.expectedStatus ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {t("limsInspectionPlan")}
          </div>
          <div className="py-2 text-sm">
            {data.plan
              ? `${data.plan.inspectionId} · ${data.plan.name} (${data.plan.inspectionType ?? "Linear"}, ${t("approvalInspectionFor")}: ${data.plan.inspectionFor}${data.plan.eSign ? ", e-sign" : ""})`
              : t("approvalNoPlan")}
          </div>
        </div>
      </div>

      {current.length ? rowsTable(current) : null}

      {data.canSign ? (
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => setAction("approve")}>
            {t("approvalApprove")}
          </Button>
          <Button variant="destructive" onClick={() => setAction("reject")}>
            {t("approvalReject")}
          </Button>
        </div>
      ) : data.status === "In-Progress" ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {data.alreadySigned
            ? t("approvalAlreadySigned")
            : t("approvalWaitingOthers")}
        </p>
      ) : null}

      {history.length ? (
        <div>
          <button
            type="button"
            className="text-sm text-brand-600 hover:underline dark:text-brand-400"
            onClick={() => setShowHistory((value) => !value)}
          >
            {showHistory ? t("approvalHideHistory") : t("approvalShowHistory")}
          </button>
          {showHistory ? (
            <div className="mt-2">{rowsTable(history)}</div>
          ) : null}
        </div>
      ) : null}

      <Modal
        isOpen={action !== null}
        onClose={close}
        className="m-4 max-w-[520px] dark:bg-gray-900"
        showCloseButton={false}
      >
        <div className="space-y-3 p-5 dark:text-white">
          <h3 className="text-lg font-semibold">
            {action === "approve"
              ? t("approvalApproveTitle", { step: data.expectedStatus })
              : t("approvalRejectTitle")}
          </h3>
          <div>
            <Label required={action === "reject"}>{t("approvalComment")}</Label>
            <TextArea
              value={comment}
              onChange={setComment}
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          {data.plan?.eSign ? (
            <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-700">
              <div className="mb-2 text-sm font-medium">
                {t("approvalESignature")}
              </div>
              <Label required>{t("password")}</Label>
              <Input
                type="password"
                value={password}
                autoComplete="current-password"
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  setPassword(event.target.value)
                }
              />
            </div>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={close} disabled={saving}>
              {t("cancel")}
            </Button>
            <Button
              variant={action === "reject" ? "destructive" : "primary"}
              loading={saving}
              onClick={() => void submit()}
            >
              {action === "approve"
                ? t("approvalApprove")
                : t("approvalReject")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ApprovalPanel;
