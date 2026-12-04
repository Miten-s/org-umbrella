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
