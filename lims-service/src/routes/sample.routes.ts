import Sample from "../models/sample.model";
import Lot from "../models/lot.model";
import Project from "../models/project.model";
import Specification from "../models/specification.model";
import TestGroup from "../models/test-group.model";
import Location from "../models/location.model";
import StockBatch from "../models/stock-batch.model";
import PhraseEntry from "../models/phrase-entry.model";
import Group from "../models/group.model";
import TestWindow from "../models/test-window.model";
import {
  buildCrudRouter,
  buildCrudService,
  CrudConfig,
  groupWhere
} from "../utils/crud-factory";
import { Request, Response } from "express";
import asyncHandler from "../middlewares/error.middleware";
import { buildSampleView } from "../services/sample-view.service";
import {
  CreateSampleDto,
  SampleComponentsQueryDto,
  UpdateSampleDto
} from "../dtos/execution.dto";
import { authorize } from "../middlewares/authorize.middleware";
import { validateDto } from "../middlewares/validate-dto.middleware";
import { listSampleComponents } from "../services/test-components.service";
import { attachCancelRoutes } from "../utils/cancel-routes";
import Test from "../models/test.model";
import { evaluateAndAudit } from "../services/result-evaluation.service";
import { assignSampleTests } from "../services/sample-tests.service";
import { sequelize } from "../configs/db.sequelize";
import { withApprovalWorkflow } from "../services/approval-crud";
import { isReleased } from "../utils/approval-workflow";
import {
  cancelPendingSignOffs,
  startApproval,
  workflowTable
} from "../services/approval-workflow.service";

/** Samples — 10k a day. `sampleId` is locked, always server-generated. Test Windows are NOT
 * nested — their own endpoint, since rewriting the whole grid on each save doesn't hold at volume. */
export const sampleConfig: CrudConfig<Sample> = {
  model: Sample,
  entityName: "Sample",
  permissionEntity: "SAMPLE",
  uniqueField: "sampleId",
  businessId: { field: "sampleId", prefix: "SMP", locked: true, pad: 9 },
  searchFields: [
    "sampleId",
    "idText",
    "sampleName",
    "lotNumber",
    "serialNumber"
  ],
  defaultSortBy: "createdAt",
  relations: [
    { model: Group, as: "group", attributes: ["id", "name"], required: false },
    {
      model: Lot,
      as: "lot",
      attributes: ["id", "lotId", "lotName", ["lot_name", "name"]],
      required: false
    },
    {
      model: Project,
      as: "project",
      attributes: ["id", "projectId", "name"],
      required: false
    },
    {
      model: PhraseEntry,
      as: "sampleType",
      attributes: ["id", "phraseEntryId", "name"],
      required: false
    },
    {
      model: Specification,
      as: "specification",
      attributes: ["id", "specId", "name"],
      required: false
    },
    {
      model: TestGroup,
      as: "testGroup",
      attributes: ["id", "testGroupId", "name"],
      required: false
    },
    {
      model: Location,
      as: "location",
      attributes: [
        "id",
        "locationId",
        "locationName",
        ["location_name", "name"]
      ],
      required: false
    },
    {
      model: StockBatch,
      as: "stockBatch",
      attributes: ["id", "stockBatchId", ["stock_batch_id", "name"]],
      required: false
    },
    // Tests assigned at login — counts only; a test's result rows load when it's opened, so a
    // sample with thousands of tests stays a small payload. Detail view only (listExcludeRelations).
    {
      model: Test,
      as: "tests",
      required: false,
      attributes: [
        "id",
        "testId",
        "testName",
        "status",
        "analysisId",
        "repeatNumber",
        "sourceTestGroupId",
        [
          sequelize.literal(
            `(SELECT count(*)::int FROM lims_test_windows w WHERE w.test_id = "tests"."id")`
          ),
          "componentCount"
        ]
      ],
      include: [
        {
          model: TestGroup,
          as: "sourceTestGroup",
          required: false,
          attributes: ["id", "testGroupId", "name"]
        }
      ]
    },
    {
      model: TestWindow,
      as: "testWindows",
      required: false,
      // Must mirror the children config's own `scopeWhere` below — a claimed test window is
      // that Test's own row, not the sample's unclaimed pool, or a save re-inserts and duplicates it.
      where: { testId: null }
    }
  ],
  children: [
    // Bounded per sample (tens of rows), so nesting is safe here — the volume
    // argument applies to Results across all samples, not to one sample's grid.
    {
      field: "testWindows",
      model: TestWindow,
      foreignKey: "sampleId",
      fields: [
        "testId",
        "analysisName",
        "componentId",
        "componentName",
        "description",
        "value",
        "unit",
        "outOfRange",
        "enteredOn",
        "enteredBy",
        "instrumentId",
        "stockId"
      ],
      relationFields: { instrument: "instrumentId", stock: "stockId" },
      matchKey: "componentId",
      // A Test's own `components` grid stamps rows into this same table with `testId` set —
      // without this scope, saving this grid would see those as orphans and delete them.
      scopeWhere: { testId: null }
    }
  ],
  relationFields: {
    group: "groupId",
    lot: "lotId",
    project: "projectId",
    sampleType: "sampleTypeId",
    specification: "specificationId",
    sampleTemplate: "sampleTemplateId",
    testGroup: "testGroupId",
    location: "locationId",
    stockBatch: "stockBatchId"
  },

  // The list table doesn't render anything from the Test windows grid —
  // Edit/View-only.
  listExcludeRelations: ["testWindows", "tests"],

  // Only finished (Authorized/Approved/Reviewed) Lab Setup can be used on a sample.
  validatePayload: async (payload, transaction, existing) => {
    const checks = [
      {
        key: "specification",
        column: "specificationId",
        model: Specification,
        label: "Specification"
      },
      {
        key: "testGroup",
        column: "testGroupId",
        model: TestGroup,
        label: "Test Group"
      }
    ] as const;
    for (const check of checks) {
      const id = payload[check.key];
      if (!id || id === existing?.get(check.column)) continue;
      const row = await (check.model as any).findByPk(id, {
        attributes: ["id", "name", "status"],
        transaction
      });
      if (row && !isReleased(row.status))
        throw Object.assign(
          new Error(
            `${check.label} "${row.name}" is ${row.status} — only Authorized/Approved ones can be used on a sample.`
          ),
          { statusCode: 400 }
        );
    }
  },

  // `testTemplates: {analysisId, sourceTestGroupId?}[]` → one Test (+ result rows) per template, in this save's transaction.
  afterSave: async (args) => {
    await assignSampleTests(args);
    await evaluateAndAudit({
      sampleId: args.record.id,
      actor: args.ctx.actor,
      changeReason: args.payload.changeReason,
      transaction: args.transaction
    });
  }
};

const service = buildCrudService(withApprovalWorkflow(sampleConfig, "sample"));

const router = buildCrudRouter({
  service,
  entityName: sampleConfig.entityName,
  permissionEntity: sampleConfig.permissionEntity,
  createDto: CreateSampleDto,
  updateDto: UpdateSampleDto,
  hasAttachments: true
});

router.get(
  "/:id/view",
  authorize("SAMPLE", "VIEW"),
  asyncHandler(async (req: Request, res: Response) => {
    const access = req.access!;
    const data = await buildSampleView({
      sampleId: req.params.id as string,
      limsUserId: access.limsUserId,
      where: groupWhere(Sample, {
        accessGroupIds: access.accessGroupIds,
        homeGroupId: access.homeGroupId,
        operateAll: access.operateAll,
        resolved: true
      }) as Record<string, unknown>
    });
    if (!data) return res.status(404).json({ message: "Sample not found" });
    res.status(200).json({ data });
  })
);

// Before the cancel routes so "/components" never reads as an id.
router.post(
  "/components",
  authorize("SAMPLE", "VIEW"),
  validateDto(SampleComponentsQueryDto),
  listSampleComponents
);

export default attachCancelRoutes(router, {
  model: Sample,
  permissionEntity: "SAMPLE",
  entityName: "Sample",
  afterTransition: async ({ id, action, req }) => {
    const table = workflowTable("sample");
    if (action === "CANCEL") {
      await cancelPendingSignOffs(table, id, req.user?.id ?? "system");
    } else {
      const sample = await Sample.findByPk(id, {
        attributes: ["id", "inspectionPlanId"]
      });
      await sequelize.transaction((transaction) =>
        startApproval({
          table,
          recordId: id,
          planId: sample?.inspectionPlanId ?? null,
          actor: { id: req.user?.id ?? "system", fullName: req.user?.fullName },
          reason: (req.body as { changeReason?: string })?.changeReason,
          transaction
        })
      );
    }
  }
});
