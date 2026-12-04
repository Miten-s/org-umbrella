import { PageUrl } from "@/types/utils.types";

/** Statuses from the client's "Guidance for Approval Workflow" — mirrors lims-service. */
export const FINAL_STATUSES = [
  "Authorized",
  "Approved",
  "Reviewed",
  "Rejected",
  "Cancelled"
] as const;

export const STEP_STATUSES = ["Reviewed", "Approved"] as const;

export type ApprovalTable =
  | "specification"
  | "analysis"
  | "testGroup"
  | "instrument"
  | "stock"
  | "sample";

export const statusTone = (
  status?: string | null
): "success" | "error" | "warning" | "neutral" => {
  if (!status) return "neutral";
  if (["Authorized", "Approved", "Reviewed"].includes(status)) return "success";
  if (["Rejected", "Cancelled"].includes(status)) return "error";
  if (status === "In-Progress") return "warning";
  return "neutral";
};

const WORKSPACE_PATHS: Record<ApprovalTable, string> = {
  specification: PageUrl.LIMSSpecificationWorkspace.path,
  analysis: PageUrl.LIMSAnalysisWorkspace.path,
  testGroup: PageUrl.LIMSTestGroupsWorkspace.path,
  instrument: PageUrl.LIMSInstrumentsWorkspace.path,
  stock: PageUrl.LIMSStocksWorkspace.path,
  sample: PageUrl.LIMSSampleWorkspace.path
};

export const recordUrl = (table: ApprovalTable, id: string) =>
  WORKSPACE_PATHS[table].replace(":id", id);
