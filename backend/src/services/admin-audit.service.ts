import { Model, ModelStatic, Transaction } from "sequelize";
import RbacAuditLog, {
  RbacAuditAction,
  RbacAuditTargetType
} from "../models/rbac-audit-log.model";
import { User } from "../models/user.model";
import { Department } from "../models/department.model";
import { Designation } from "../models/designation.model";
import { Location } from "../models/location.model";
import { actorContext } from "../configs/actor-context";
import { recordRbacChange } from "./rbac-audit.service";

/** The audit trail of the System IT Administration lists. Written by model hooks, so every
 * way of changing a record (form, copy, bulk edit, bulk remove…) is covered, and inside the
 * change's own transaction when it has one. */

export type AdminAuditTarget = Extract<
  RbacAuditTargetType,
  "user" | "department" | "designation" | "location"
>;

interface AuditedField {
  label: string;
  /** Turns the stored value into what a reader should see. */
  show?: (value: any, transaction?: Transaction) => unknown;
}

interface AuditedModel {
  model: ModelStatic<any>;
  nameOf: (row: any) => string;
  fields: Record<string, AuditedField>;
}

const nameById =
  (model: () => ModelStatic<any>, field: string) =>
  async (id: string | null, transaction?: Transaction) => {
    if (!id) return "";
    const row = await model().findByPk(id, {
      attributes: ["id", field],
      paranoid: false,
      transaction
    });
    return row?.get(field) ?? id;
  };

const yesNo = (value: unknown) => (value ? "Yes" : "No");
const status = (value: unknown) =>
  value === "active" ? "Active" : value === "disabled" ? "Inactive" : value;

const AUDITED: Record<AdminAuditTarget, AuditedModel> = {
  user: {
    model: User,
    nameOf: (row) => row.fullName || row.name || row.email,
    fields: {
      fullName: { label: "Full name" },
      email: { label: "Email" },
      userType: { label: "User type" },
      status: { label: "Status", show: status },
      phone: { label: "Phone" },
      departmentId: {
        label: "Department",
        show: nameById(() => Department, "departmentName")
      },
      designationId: {
        label: "Designation",
        show: nameById(() => Designation, "designationName")
      },
      locationId: {
        label: "Location",
        show: nameById(() => Location, "locationName")
      },
      managerId: { label: "Manager", show: nameById(() => User, "name") },
      description: { label: "Description" },
      modifiable: { label: "Modifiable", show: yesNo },
      trainingCompleted: { label: "Training completed", show: yesNo },
      signature: { label: "Signature", show: (v) => (v ? "Signed" : "") },
      // The value itself never reaches the trail, only that it changed.
      password: { label: "Password", show: () => "" }
    }
  },
  department: {
    model: Department,
    nameOf: (row) => row.departmentName,
    fields: {
      departmentName: { label: "Name" },
      departmentManagerId: {
        label: "Manager",
        show: nameById(() => User, "name")
      },
      departmentGroupLocationId: {
        label: "Location",
        show: nameById(() => Location, "locationName")
      },
      description: { label: "Description" },
      status: { label: "Status", show: status }
    }
  },
  designation: {
    model: Designation,
    nameOf: (row) => row.designationName,
    fields: {
      designationName: { label: "Name" },
      description: { label: "Description" },
      status: { label: "Status", show: status }
    }
  },
  location: {
    model: Location,
    nameOf: (row) => row.locationName,
    fields: {
      locationName: { label: "Name" },
      description: { label: "Description" },
      comments: { label: "Comments" },
      status: { label: "Status", show: status }
    }
  }
};

const shown = async (
  field: AuditedField,
  value: unknown,
  transaction?: Transaction
) => (field.show ? await field.show(value, transaction) : (value ?? ""));

const record = async (
  target: AdminAuditTarget,
  verb: "CREATE" | "UPDATE" | "REMOVE" | "RESTORE",
  row: Model,
  transaction?: Transaction | null
) => {
  const { nameOf, fields } = AUDITED[target];
  const tx = transaction ?? undefined;
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = {};

  if (verb === "CREATE" || verb === "UPDATE") {
    for (const [key, field] of Object.entries(fields)) {
      if (key === "password" && verb === "CREATE") continue;
      if (verb === "UPDATE" && !row.changed(key as never)) continue;
      const newValue = await shown(field, row.get(key), tx);
      if (verb === "CREATE") {
        if (newValue !== "" && newValue !== null) after[field.label] = newValue;
        continue;
      }
      const oldValue = await shown(field, row.previous(key as never), tx);
      after[field.label] =
        key === "password" || (key === "signature" && newValue)
          ? "Changed"
          : newValue;
      if (after[field.label] === oldValue) delete after[field.label];
      else before[field.label] = oldValue;
    }
    // A sign-in only stamps `lastLogin`; that is not a change to the record.
    if (verb === "UPDATE" && !Object.keys(after).length) return;
  }

  const context = actorContext.getStore();
  await recordRbacChange(
    {
      actor: context?.actor,
      action: `${target.toUpperCase()}_${verb}` as RbacAuditAction,
      targetType: target,
      targetId: row.get("id") as string,
      targetName: nameOf(row),
      beforeState: verb === "UPDATE" ? before : null,
      afterState: verb === "CREATE" || verb === "UPDATE" ? after : null,
      reason: context?.reason ?? null
    },
    tx
  );
};

let registered = false;

/** Called once at start-up. */
export const registerAdminAudit = () => {
  if (registered) return;
  registered = true;
  for (const target of Object.keys(AUDITED) as AdminAuditTarget[]) {
    const { model } = AUDITED[target];
    model.addHook("afterCreate", "adminAudit", (row: Model, options: any) =>
      record(target, "CREATE", row, options?.transaction)
    );
    model.addHook("afterUpdate", "adminAudit", (row: Model, options: any) =>
      record(target, "UPDATE", row, options?.transaction)
    );
    model.addHook("afterDestroy", "adminAudit", (row: Model, options: any) =>
      record(target, "REMOVE", row, options?.transaction)
    );
    model.addHook("afterRestore", "adminAudit", (row: Model, options: any) =>
      record(target, "RESTORE", row, options?.transaction)
    );
  }
};

/** One record's history, newest first, in the shape the audit dialog reads. */
export const getAdminAudit = async (
  target: AdminAuditTarget,
  id: string,
  { limit, skip }: { limit: number; skip: number }
) => {
  const { count, rows } = await RbacAuditLog.findAndCountAll({
    where: { targetType: target, targetId: id },
    order: [["created_at", "DESC"]],
    offset: skip,
    limit
  });
  const actorIds = [
    ...new Set(rows.map((row) => row.actorUserId).filter(Boolean))
  ] as string[];
  const actors = actorIds.length
    ? await User.findAll({
        where: { id: actorIds },
        attributes: ["id", "name", "fullName", "email"],
        paranoid: false
      })
    : [];
  const names = new Map(
    actors.map((user) => [user.id, user.fullName || user.name || user.email])
  );

  return {
    audit: rows.map((row) => ({
      id: row.id,
      uniqueId: row.targetId,
      action: row.action.split("_").pop(),
      oldValue: row.beforeState,
      newValue: row.afterState,
      changeReason: row.reason,
      who: names.get(row.actorUserId ?? "") ?? row.actorEmail ?? "System",
      when: row.created_at
    })),
    total: count
  };
};
