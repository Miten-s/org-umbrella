import { Op, WhereOptions } from "sequelize";

/** Statuses from the client's "Guidance for Approval Workflow". */
export const IN_PROCESS = "In-Process";
export const IN_PROGRESS = "In-Progress";
export const REJECTED = "Rejected";
export const CANCELLED = "Cancelled";

/** "Inspection for": the status a record lands on once every sign-off is done. */
export const FINAL_STATUSES = [
  "Authorized",
  "Approved",
  "Reviewed",
  REJECTED,
  CANCELLED
] as const;

/** A personnel row's job on the plan. */
export const STEP_STATUSES = ["Reviewed", "Approved"] as const;

/** Final statuses that let a Lab Setup record be used elsewhere (Test Group, Sample, …). */
export const RELEASED_STATUSES = ["Authorized", "Approved", "Reviewed"];

export const INSPECTOR_STATUS = {
  PENDING: "Pending",
  CANCELLED: "Cancelled",
  AUTHORIZED: "Authorized",
  REJECTED: "Rejected"
} as const;

export const isReleased = (status: unknown) =>
  RELEASED_STATUSES.includes(String(status ?? ""));

export const releasedWhere = (attr = "status"): WhereOptions => ({
  [attr]: { [Op.in]: RELEASED_STATUSES }
});
