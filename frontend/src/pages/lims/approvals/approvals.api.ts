import limsApi from "@/utils/lims.axios.interceptor";
import type { ApprovalTable } from "./approvalStatus";

export interface SignOff {
  id: string;
  cycle: number;
  orderNo: number;
  type: "User" | "Role" | null;
  person: { id: string; name: string } | null;
  roleId: string | null;
  role: { id: string; name: string } | null;
  inspectionStatus: string;
  status: "Pending" | "Cancelled" | "Authorized" | "Rejected";
  oldStatus: string | null;
  inspectionText: string | null;
  doneDate: string | null;
  doneByName: string | null;
  inspectionReason: string | null;
}

export interface ApprovalState {
  status: string;
  expectedStatus: string | null;
  plan: {
    id: string;
    inspectionId: string;
    name: string;
    inspectionType: string | null;
    inspectionFor: string;
    eSign: boolean;
  } | null;
  cycle: number;
  canSign: boolean;
  alreadySigned: boolean;
  signOffs: SignOff[];
}

/** The five queues. "my" is the union of "personal" and "group". */
export type ApprovalScope = "my" | "personal" | "group" | "in-progress" | "all";

/** Whether a scope is the signed-in user's own queue or the whole lab's. */
export const isLabScope = (scope: ApprovalScope) =>
  scope === "all" || scope === "in-progress";

/** A record in one of the lab-wide queues. */
export interface LabApproval {
  table: ApprovalTable;
  entityName: string;
  recordId: string;
  businessId: string;
  name: string | null;
  status: string;
  cycle: number;
  step: string | null;
  /** Already resolved to names by the service — never a raw id. */
  waitingOn: { type: string | null; name: string | null }[];
  plan: { id: string; inspectionId: string; name: string } | null;
  eSign: boolean;
  signedCount: number;
  totalSteps: number;
  lastActionOn: string | null;
}

export interface PendingApproval {
  table: ApprovalTable;
  entityName: string;
  recordId: string;
  businessId: string;
  name: string | null;
  step: string;
  plan: { id: string; inspectionId: string; name: string } | null;
  eSign: boolean;
  assignedOn: string;
}

const ROUTE = "/lims-approvals";

export const fetchApprovalState = async (
  table: ApprovalTable,
  id: string,
  signal?: AbortSignal
) =>
  (await limsApi.get(`${ROUTE}/${table}/${id}`, { signal })).data
    .data as ApprovalState;

export const signApproval = async (
  table: ApprovalTable,
  id: string,
  body: { action: "approve" | "reject"; comment?: string; password?: string }
) =>
  (await limsApi.post(`${ROUTE}/${table}/${id}/sign`, body)).data.data as {
    status: string;
    expectedStatus: string | null;
  };

export const fetchMyApprovals = async (signal?: AbortSignal) =>
  (await limsApi.get(`${ROUTE}/mine`, { signal })).data
    .data as PendingApproval[];

/**
 * One queue. The service trims every scope to the modules the caller may
 * VIEW, so the lab-wide scopes cannot disclose records from a module the
 * user has no access to.
 */
export const fetchApprovals = async (
  scope: ApprovalScope,
  signal?: AbortSignal
) =>
  (await limsApi.get(ROUTE, { params: { scope }, signal })).data.data as (
    PendingApproval | LabApproval
  )[];
