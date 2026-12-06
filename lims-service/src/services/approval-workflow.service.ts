import { Op, Transaction, Model, ModelStatic } from "sequelize";
import { sequelize } from "../configs/db.sequelize";
import { deleteCacheByPrefix } from "../configs/redis.config";
import Inspector from "../models/inspector.model";
import InspectionPlan from "../models/inspection-plan.model";
import InspectionPersonnel from "../models/inspection-personnel.model";
import UserRole from "../models/user-role.model";
import LimsUser from "../models/lims-user.model";
import Specification from "../models/specification.model";
import Analysis from "../models/analysis.model";
import TestGroup from "../models/test-group.model";
import Instrument from "../models/instrument.model";
import Stock from "../models/stock.model";
import Sample from "../models/sample.model";
import { writeAudit, AuditActor } from "../utils/audit.util";
import {
  INSPECTOR_STATUS,
  IN_PROCESS,
  IN_PROGRESS,
  REJECTED
} from "../utils/approval-workflow";
import { verifyPassword } from "./backend-auth.client";
import { labRoleRefs } from "./lab-role.service";

export interface WorkflowTable {
  key: string;
  model: ModelStatic<Model>;
  /** Instruments keep `status` for their calibration pick list. */
  statusAttr: "status" | "approvalStatus";
  kind: "setup" | "execution";
  entityName: string;
  permissionEntity: string;
  idField: string;
  nameField: string;
}

/** Every table that carries STATUS / EXPECTED_STATUS / INSPECTION_PLAN. */
export const WORKFLOW_TABLES: Record<string, WorkflowTable> = {
  specification: {
    key: "specification",
    model: Specification,
    statusAttr: "status",
    kind: "setup",
    entityName: "Specification",
    permissionEntity: "SPECIFICATION",
    idField: "specId",
    nameField: "name"
  },
  analysis: {
    key: "analysis",
    model: Analysis,
    statusAttr: "status",
    kind: "setup",
    entityName: "Test Template",
    permissionEntity: "ANALYSIS",
    idField: "analysisId",
    nameField: "name"
  },
  testGroup: {
    key: "testGroup",
    model: TestGroup,
    statusAttr: "status",
    kind: "setup",
    entityName: "Test Group",
    permissionEntity: "TEST_GROUP",
    idField: "testGroupId",
    nameField: "name"
  },
  instrument: {
    key: "instrument",
    model: Instrument,
    statusAttr: "approvalStatus",
    kind: "setup",
    entityName: "Instrument",
    permissionEntity: "INSTRUMENT",
    idField: "instrumentId",
    nameField: "name"
  },
  stock: {
    key: "stock",
    model: Stock,
    statusAttr: "status",
    kind: "setup",
    entityName: "Stock Item",
    permissionEntity: "STOCK",
    idField: "stockId",
    nameField: "stockName"
  },
  sample: {
    key: "sample",
    model: Sample,
    statusAttr: "status",
    kind: "execution",
    entityName: "Sample",
    permissionEntity: "SAMPLE",
    idField: "sampleId",
    nameField: "sampleName"
  }
};

export const workflowTable = (key: string): WorkflowTable => {
  const table = WORKFLOW_TABLES[key];
  if (!table)
    throw Object.assign(new Error(`Unknown approval table "${key}".`), {
      statusCode: 400
    });
  return table;
};

/** Lab Setup with no plan is Authorized; Lab Execution with no plan is In-Process. */
export const noPlanStatus = (table: WorkflowTable) =>
  table.kind === "setup" ? "Authorized" : IN_PROCESS;

const fail = (message: string, statusCode = 400) =>
  Object.assign(new Error(message), { statusCode });

const currentCycle = async (
  table: WorkflowTable,
  recordId: string,
  transaction?: Transaction
) =>
  ((await Inspector.max("cycle", {
    where: { tableName: table.key, recordKey: recordId },
    transaction
  })) as number | null) ?? 0;

const cycleRows = async (
  table: WorkflowTable,
  recordId: string,
  transaction?: Transaction
) => {
  const cycle = await currentCycle(table, recordId, transaction);
  if (!cycle) return [];
  return Inspector.findAll({
    where: { tableName: table.key, recordKey: recordId, cycle },
    order: [
      ["orderNo", "ASC"],
      ["createdAt", "ASC"]
    ],
    transaction
  });
};

/** Linear: every row signs, one after another by Order No. Round Robin: rows are grouped
 * by step (Reviewed, Approved…) and any one person in the active step signs for it. */
const activeRows = (rows: Inspector[], inspectionType: string | null) => {
  const pending = rows.filter((r) => r.status === INSPECTOR_STATUS.PENDING);
  if (!pending.length) return [];
  if (inspectionType !== "Round robin") return [pending[0]];
  const step = pending[0].inspectionStatus;
  return pending.filter((r) => r.inspectionStatus === step);
};

const setRecordStatus = async (
  table: WorkflowTable,
  recordId: string,
  status: string,
  expectedStatus: string | null,
  transaction: Transaction
) => {
  await table.model.update(
    { [table.statusAttr]: status, expectedStatus } as any,
    { where: { id: recordId } as any, transaction }
  );
};

export const clearListCache = (table: WorkflowTable) =>
  deleteCacheByPrefix(`lims:all:${table.entityName}:`);

/** Attaches `planId` (or none) and starts a fresh approval round: earlier pending rows are
 * cancelled, the plan's personnel are copied as new rows, and the record goes In-Progress. */
export const startApproval = async (params: {
  table: WorkflowTable;
  recordId: string;
  planId: string | null;
  actor: AuditActor;
  reason?: string | null;
  transaction: Transaction;
}) => {
  const { table, recordId, planId, actor, reason, transaction } = params;
  await table.model.update({ inspectionPlanId: planId } as any, {
    where: { id: recordId } as any,
    transaction
  });

  await Inspector.update(
    { status: INSPECTOR_STATUS.CANCELLED, modifiedBy: actor.id },
    {
      where: {
        tableName: table.key,
        recordKey: recordId,
        status: INSPECTOR_STATUS.PENDING
      },
      transaction
    }
  );

  const plan = planId
    ? await InspectionPlan.findOne({
        where: { id: planId, isDeleted: false },
        include: [{ model: InspectionPersonnel, as: "personnel" }],
        transaction
      })
    : null;
  if (planId && !plan)
    throw fail("The selected Inspection Plan was not found.");

  if (!plan) {
    await setRecordStatus(
      table,
      recordId,
      noPlanStatus(table),
      null,
      transaction
    );
    return;
  }

  const personnel = [
    ...(((plan as any).personnel ?? []) as InspectionPersonnel[])
  ].sort((a, b) => (a.orderNo ?? 0) - (b.orderNo ?? 0));

  if (!personnel.length) {
    await setRecordStatus(
      table,
      recordId,
      plan.inspectionFor ?? "Approved",
      null,
      transaction
    );
    return;
  }

  const cycle = (await currentCycle(table, recordId, transaction)) + 1;
  await Inspector.bulkCreate(
    personnel.map((row, index) => ({
      tableName: table.key,
      recordKey: recordId,
      inspectionPlanId: plan.id,
      cycle,
      orderNo: row.orderNo ?? index + 1,
      type: row.inspectionType ?? (row.roleId ? "Role" : "User"),
      personId: row.personId,
      roleId: row.roleId,
      inspectionStatus: row.inspectionStatus ?? "Approved",
      status: INSPECTOR_STATUS.PENDING,
      inspectionAssignedBy: actor.id,
      inspectionReason: reason ?? null
    })),
    { transaction }
  );

  await setRecordStatus(
    table,
    recordId,
    IN_PROGRESS,
    personnel[0].inspectionStatus ?? "Approved",
    transaction
  );
};

/** Cancelling a record ends its open sign-offs. */
export const cancelPendingSignOffs = async (
  table: WorkflowTable,
  recordId: string,
  actorId: string,
  transaction?: Transaction
) => {
  await Inspector.update(
    { status: INSPECTOR_STATUS.CANCELLED, modifiedBy: actorId },
    {
      where: {
        tableName: table.key,
        recordKey: recordId,
        status: INSPECTOR_STATUS.PENDING
      },
      transaction
    }
  );
};

// Platform Super Admins have no lab user (empty id), so they hold no roles and sign nothing.
const roleIdsOf = async (limsUserId: string) =>
  limsUserId
    ? (
        await UserRole.findAll({
          where: { limsUserId },
          attributes: ["roleId"]
        })
      ).map((link) => link.roleId)
    : [];

const matches = (row: Inspector, limsUserId: string, roleIds: string[]) =>
  row.type === "Role"
    ? Boolean(row.roleId && roleIds.includes(row.roleId))
    : row.personId === limsUserId;

const loadRecord = async (
  table: WorkflowTable,
  recordId: string,
  transaction?: Transaction
) => {
  const record = await table.model.findOne({
    where: { id: recordId, isDeleted: false } as any,
    transaction
  });
  if (!record) throw fail(`${table.entityName} not found.`, 404);
  return record;
};

/** The record's approval state as the signing panel needs it. */
export const approvalState = async (params: {
  table: WorkflowTable;
  recordId: string;
  limsUserId: string;
}) => {
  const { table, recordId, limsUserId } = params;
  const record = await loadRecord(table, recordId);
  const planId = record.get("inspectionPlanId") as string | null;
  const plan = planId
    ? await InspectionPlan.findByPk(planId, {
        attributes: [
          "id",
          "inspectionId",
          "name",
          "inspectionType",
          "inspectionFor",
          "eSign"
        ]
      })
    : null;
  const rows = await Inspector.findAll({
    where: { tableName: table.key, recordKey: recordId },
    include: [
      {
        association: "person",
        attributes: ["id", "userName"],
        required: false
      }
    ],
    order: [
      ["cycle", "DESC"],
      ["orderNo", "ASC"],
      ["createdAt", "ASC"]
    ]
  });
  const roleNames = await labRoleRefs(
    rows.map((r) => r.roleId).filter((id): id is string => Boolean(id))
  );
  const cycle = rows[0]?.cycle ?? 0;
  const current = rows.filter((r) => r.cycle === cycle);
  const roleIds = await roleIdsOf(limsUserId);
  const status = record.get(table.statusAttr) as string;
  const alreadySigned = current.some((r) => r.doneBy === limsUserId);
  const mine =
    status === IN_PROGRESS && !alreadySigned
      ? activeRows(current, plan?.inspectionType ?? null).filter((r) =>
          matches(r, limsUserId, roleIds)
        )
      : [];

  return {
    status,
    expectedStatus: record.get("expectedStatus") as string | null,
    plan,
    cycle,
    canSign: mine.length > 0,
    alreadySigned,
    signOffs: rows.map((r) => ({
      id: r.id,
      cycle: r.cycle,
      orderNo: r.orderNo,
      type: r.type,
      personId: r.personId,
      person: (r as any).person
        ? { id: (r as any).person.id, name: (r as any).person.userName }
        : null,
      roleId: r.roleId,
      role: r.roleId
        ? { id: r.roleId, name: roleNames.get(r.roleId)?.name || r.roleId }
        : null,
      inspectionStatus: r.inspectionStatus,
      status: r.status,
      // The record status this step moved the record away from — the
      // Inspection Plan details panel shows it as "Old Status".
      oldStatus: r.oldStatus,
      inspectionText: r.inspectionText,
      doneDate: r.doneDate,
      doneBy: r.doneBy,
      doneByName: r.doneByName,
      inspectionReason: r.inspectionReason
    }))
  };
};

/** Approve or reject the active step of a record's approval for the signed-in user. */
export const signRecord = async (params: {
  table: WorkflowTable;
  recordId: string;
  action: "approve" | "reject";
  comment?: string | null;
  password?: string | null;
  limsUserId: string;
  platformUserId: string;
  actor: AuditActor;
}) => {
  const { table, recordId, action, comment, password, limsUserId } = params;
  if (!limsUserId)
    throw fail("Only lab users named on the Inspection Plan can sign.", 403);
  if (action === "reject" && !comment?.trim())
    throw fail("A comment is required to reject.");

  const outcome = await sequelize.transaction(async (transaction) => {
    const record = await loadRecord(table, recordId, transaction);
    const before = record.toJSON();
    if (record.get(table.statusAttr) !== IN_PROGRESS)
      throw fail(`This ${table.entityName} is not waiting for approval.`);

    const plan = await InspectionPlan.findByPk(
      record.get("inspectionPlanId") as string,
      { transaction }
    );
    const rows = await cycleRows(table, recordId, transaction);
    if (rows.some((r) => r.doneBy === limsUserId))
      throw fail(`You have already signed this ${table.entityName}.`, 403);

    const roleIds = await roleIdsOf(limsUserId);
    const active = activeRows(rows, plan?.inspectionType ?? null);
    const row = active.find((r) => matches(r, limsUserId, roleIds));
    if (!row)
      throw fail(
        `You are not the next signer for this ${table.entityName}.`,
        403
      );

    if (plan?.eSign) {
      if (!password) throw fail("Password is required for e-signature.");
      if (!(await verifyPassword(params.platformUserId, password)))
        throw fail("Password is incorrect.", 400);
    }

    const oldStatus = record.get(table.statusAttr) as string;
    const now = new Date();
    await row.update(
      {
        status:
          action === "approve"
            ? INSPECTOR_STATUS.AUTHORIZED
            : INSPECTOR_STATUS.REJECTED,
        oldStatus,
        inspectionText: comment?.trim() || null,
        doneDate: now,
        doneBy: limsUserId,
        doneByName: params.actor.fullName ?? null,
        modifiedBy: limsUserId
      },
      { transaction }
    );

    let newStatus = IN_PROGRESS;
    let expected: string | null = null;
    if (action === "reject") {
      newStatus = REJECTED;
      await cancelPendingSignOffs(table, recordId, limsUserId, transaction);
    } else {
      // Round Robin: the rest of this step is no longer needed once one person signs.
      if (plan?.inspectionType === "Round robin") {
        const others = active.filter((r) => r.id !== row.id).map((r) => r.id);
        if (others.length)
          await Inspector.update(
            { status: INSPECTOR_STATUS.CANCELLED, modifiedBy: limsUserId },
            { where: { id: { [Op.in]: others } }, transaction }
          );
      }
      const left = await Inspector.findOne({
        where: {
          tableName: table.key,
          recordKey: recordId,
          cycle: row.cycle,
          status: INSPECTOR_STATUS.PENDING
        },
        order: [
          ["orderNo", "ASC"],
          ["createdAt", "ASC"]
        ],
        transaction
      });
      if (left) expected = left.inspectionStatus;
      else newStatus = plan?.inspectionFor ?? "Approved";
    }

    await setRecordStatus(table, recordId, newStatus, expected, transaction);
    const after = await table.model.findByPk(recordId, { transaction });
    await writeAudit({
      entityName: table.entityName,
      entityId: recordId,
      action: action === "approve" ? "APPROVE" : "REJECT",
      oldValue: before,
      newValue: after!.toJSON(),
      changeReason: comment?.trim() || null,
      actor: params.actor,
      transaction
    });
    return { status: newStatus, expectedStatus: expected };
  });

  await clearListCache(table);
  return outcome;
};

/** Pending sign-offs the user (or one of their roles) can act on right now. */
/** Which approval queue the caller is asking for. */
export type ApprovalScope = "my" | "personal" | "group" | "in-progress" | "all";

/**
 * The assignment half each self-scoped queue keeps.
 *
 * A step names either a person (only they can sign) or a role (any holder of
 * it can). "personal" and "group" are those two halves, so their union is
 * exactly "my" — My Approvals stays the combined inbox.
 */
const ASSIGNMENT_OF: Partial<Record<ApprovalScope, "User" | "Role">> = {
  personal: "User",
  group: "Role"
};

/** The pending rows a scope looks at, before the per-record checks below. */
const assignedWhere = (
  limsUserId: string,
  roleIds: string[],
  assignment: "User" | "Role" | null
) => {
  if (assignment === "User")
    return { type: { [Op.ne]: "Role" }, personId: limsUserId };
  if (assignment === "Role")
    return { type: "Role", roleId: { [Op.in]: roleIds } };
  return {
    [Op.or]: [
      { personId: limsUserId },
      ...(roleIds.length ? [{ roleId: { [Op.in]: roleIds } }] : [])
    ]
  };
};

/**
 * Names for the person and role ids carried on inspector rows.
 *
 * Every surface that shows a step — the approval queues, the Inspection Plan
 * details panel, the Personnel tab — must print these, never the raw UUID.
 */
export const inspectorRefNames = async (
  rows: { personId?: string | null; roleId?: string | null }[]
) => {
  const personIds = [
    ...new Set(rows.map((row) => row.personId).filter(Boolean))
  ] as string[];
  const roleIds = [
    ...new Set(rows.map((row) => row.roleId).filter(Boolean))
  ] as string[];
  const [users, roles] = await Promise.all([
    personIds.length
      ? LimsUser.findAll({
          where: { id: { [Op.in]: personIds } },
          attributes: ["id", "userName"]
        })
      : Promise.resolve([] as LimsUser[]),
    roleIds.length
      ? labRoleRefs(roleIds)
      : Promise.resolve(new Map<string, { name: string }>())
  ]);
  const userName = new Map(users.map((user) => [user.id, user.userName]));
  return {
    personName: (id?: string | null) =>
      id ? (userName.get(id) ?? null) : null,
    roleName: (id?: string | null) =>
      id ? (roles.get(id)?.name ?? null) : null
  };
};

export const myPendingSignOffs = async (
  limsUserId: string,
  assignment: "User" | "Role" | null = null
) => {
  if (!limsUserId) return [];
  const roleIds = await roleIdsOf(limsUserId);
  const rows = await Inspector.findAll({
    where: {
      status: INSPECTOR_STATUS.PENDING,
      ...assignedWhere(limsUserId, roleIds, assignment)
    },
    include: [
      {
        model: InspectionPlan,
        as: "inspectionPlan",
        attributes: ["id", "inspectionId", "name", "inspectionType", "eSign"]
      }
    ],
    order: [["createdAt", "ASC"]]
  });

  const items: { table: string; recordId: string; [key: string]: unknown }[] =
    [];
  for (const row of rows) {
    const table = WORKFLOW_TABLES[row.tableName];
    if (!table) continue;
    const plan = (row as any).inspectionPlan as InspectionPlan | null;
    const all = await cycleRows(table, row.recordKey);
    if (all[0]?.cycle !== row.cycle) continue;
    if (all.some((r) => r.doneBy === limsUserId)) continue;
    if (
      !activeRows(all, plan?.inspectionType ?? null).some(
        (r) => r.id === row.id
      )
    )
      continue;
    const record = await table.model.findOne({
      where: { id: row.recordKey, isDeleted: false } as any,
      attributes: ["id", table.idField, table.nameField, table.statusAttr]
    });
    if (!record || record.get(table.statusAttr) !== IN_PROGRESS) continue;
    if (
      items.some((i) => i.table === table.key && i.recordId === row.recordKey)
    )
      continue;
    items.push({
      table: table.key,
      entityName: table.entityName,
      recordId: row.recordKey,
      businessId: record.get(table.idField),
      name: record.get(table.nameField),
      step: row.inspectionStatus,
      plan: plan
        ? { id: plan.id, inspectionId: plan.inspectionId, name: plan.name }
        : null,
      eSign: Boolean(plan?.eSign),
      assignedOn: row.createdAt
    });
  }
  return items;
};

/**
 * Every record that has entered an approval cycle, newest cycle only.
 *
 * Unlike the self-scoped queues this applies no user filter — it is the whole
 * lab's workload. The route trims it to the modules the caller may VIEW, so a
 * user without VIEW on an entity never learns its records exist.
 */
const labApprovals = async (openOnly: boolean) => {
  const keys = (await Inspector.findAll({
    attributes: ["tableName", "recordKey"],
    group: ["tableName", "recordKey"],
    raw: true
  })) as unknown as { tableName: string; recordKey: string }[];

  const items: { table: string; recordId: string; [key: string]: unknown }[] =
    [];
  for (const { tableName, recordKey } of keys) {
    const table = WORKFLOW_TABLES[tableName];
    if (!table) continue;
    const record = await table.model.findOne({
      where: { id: recordKey, isDeleted: false } as any,
      attributes: ["id", table.idField, table.nameField, table.statusAttr]
    });
    if (!record) continue;
    const status = String(record.get(table.statusAttr) ?? "");
    // "In Progress" is the open subset of "All"; everything else is history.
    if (openOnly && status !== IN_PROGRESS) continue;

    const rows = await cycleRows(table, recordKey);
    if (!rows.length) continue;
    const plan = rows[0].inspectionPlanId
      ? await InspectionPlan.findByPk(rows[0].inspectionPlanId, {
          attributes: ["id", "inspectionId", "name", "inspectionType", "eSign"]
        })
      : null;
    const waiting = activeRows(rows, plan?.inspectionType ?? null);
    const names = await inspectorRefNames(waiting);
    const signed = rows.filter((row) => row.doneDate);

    items.push({
      table: table.key,
      entityName: table.entityName,
      recordId: recordKey,
      businessId: record.get(table.idField),
      name: record.get(table.nameField),
      status,
      cycle: rows[0].cycle,
      step: waiting[0]?.inspectionStatus ?? null,
      // Named, never a raw id — see inspectorRefNames.
      waitingOn: waiting.map((row) => ({
        type: row.type,
        name:
          row.type === "Role"
            ? names.roleName(row.roleId)
            : names.personName(row.personId)
      })),
      plan: plan
        ? { id: plan.id, inspectionId: plan.inspectionId, name: plan.name }
        : null,
      eSign: Boolean(plan?.eSign),
      signedCount: signed.length,
      totalSteps: rows.length,
      lastActionOn:
        signed[signed.length - 1]?.doneDate ?? rows[0].createdAt ?? null
    });
  }
  return items;
};

/** One entry point for all five approval queues. */
export const listApprovals = async (params: {
  limsUserId: string;
  scope: ApprovalScope;
}) => {
  const { limsUserId, scope } = params;
  if (scope === "all" || scope === "in-progress")
    return labApprovals(scope === "in-progress");
  return myPendingSignOffs(limsUserId, ASSIGNMENT_OF[scope] ?? null);
};
