import { Model, Transaction } from "sequelize";
import InspectionPlan from "../models/inspection-plan.model";
import { CrudConfig } from "../utils/crud-factory";
import {
  IN_PROGRESS,
  REJECTED,
  releasedWhere
} from "../utils/approval-workflow";
import { startApproval, workflowTable } from "./approval-workflow.service";

const planOf = (value: unknown) =>
  value && typeof value === "object"
    ? ((value as { id?: string }).id ?? null)
    : (value as string | null | undefined) || null;

/** Adds STATUS / EXPECTED_STATUS / INSPECTION_PLAN behaviour to a module's CRUD config.
 * Status is never taken from the client; attaching, changing or re-saving the plan drives it. */
export const withApprovalWorkflow = <M extends Model>(
  config: CrudConfig<M>,
  key: string
): CrudConfig<M> => {
  const table = workflowTable(key);
  const before = new WeakMap<
    Transaction,
    Map<string, { planId: string | null; status: string }>
  >();

  return {
    ...config,
    relations: [
      ...(config.relations ?? []).filter(
        (relation) => relation.as !== "inspectionPlan"
      ),
      {
        model: InspectionPlan,
        as: "inspectionPlan",
        attributes: [
          "id",
          "inspectionId",
          "name",
          "inspectionType",
          "inspectionFor",
          "eSign"
        ],
        required: false
      }
    ],
    relationFields: {
      ...config.relationFields,
      inspectionPlan: "inspectionPlanId"
    },
    // `filter[released]=1` — pickers that may only offer finished (Authorized/Approved) records.
    customFilters: {
      ...config.customFilters,
      released: () => releasedWhere(table.statusAttr)
    },

    normalizePayload: (raw) => {
      const payload = { ...(config.normalizePayload?.(raw) ?? raw) };
      delete payload[table.statusAttr];
      delete payload.expectedStatus;
      return payload;
    },

    validatePayload: async (payload, transaction, existing) => {
      await config.validatePayload?.(payload, transaction, existing);
      if (!existing) return;
      const planId = (existing.get("inspectionPlanId") as string) ?? null;
      const status = existing.get(table.statusAttr) as string;
      const map = before.get(transaction) ?? new Map();
      map.set(existing.get("id") as string, { planId, status });
      before.set(transaction, map);

      const changingPlan =
        "inspectionPlan" in payload &&
        planOf(payload.inspectionPlan) !== planId;
      if (table.kind === "setup" && status === IN_PROGRESS && !changingPlan)
        throw Object.assign(
          new Error(
            `This ${table.entityName} is waiting for approval and can't be edited until it is approved or rejected.`
          ),
          { statusCode: 409 }
        );
    },

    afterSave: async (args) => {
      await config.afterSave?.(args);
      const { record, payload, ctx, transaction, isCreate } = args;
      const planId = (record.inspectionPlanId as string) ?? null;
      const start = () =>
        startApproval({
          table,
          recordId: record.id,
          planId,
          actor: ctx.actor,
          reason: payload.changeReason,
          transaction
        });

      if (isCreate) {
        if (planId) await start();
        return;
      }
      const old = before.get(transaction)?.get(record.id);
      if (!old) return;
      if (planId !== old.planId) return start();
      // An edit after the plan finished (or rejected) needs signing again.
      if (!planId) return;
      if (table.kind === "setup" && old.status !== IN_PROGRESS) return start();
      if (table.kind === "execution" && old.status === REJECTED) return start();
    },

    afterDuplicate: async (args) => {
      await config.afterDuplicate?.(args);
      await startApproval({
        table,
        recordId: args.record.id,
        planId: (args.record.inspectionPlanId as string) ?? null,
        actor: args.ctx.actor,
        reason: "Copied from existing record",
        transaction: args.transaction
      });
    }
  };
};
