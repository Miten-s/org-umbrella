import { Op } from "sequelize";
import Sample from "../models/sample.model";
import Lot from "../models/lot.model";
import Batch from "../models/batch.model";
import Group from "../models/group.model";
import InspectionPlan from "../models/inspection-plan.model";
import SampleTemplate from "../models/sample-template.model";
import Test from "../models/test.model";
import TestWindow from "../models/test-window.model";
import AnalysisComponent from "../models/analysis-component.model";
import SpecLimit from "../models/spec-limit.model";
import PhraseEntry from "../models/phrase-entry.model";
import { approvalState, workflowTable } from "./approval-workflow.service";

const specLine = (limit: SpecLimit | undefined, unit: string | null) => {
  if (!limit) return null;
  const u = unit ? ` ${unit}` : "";
  if (limit.min && limit.max) return `${limit.min} – ${limit.max}${u}`;
  if (limit.min) return `NLT ${limit.min}${u}`;
  if (limit.max) return `NMT ${limit.max}${u}`;
  return (
    limit.text || limit.phrase || limit.boolean || limit.calculation || null
  );
};

/** "Individual Sample View": the whole sample, every test's components in order, and signatures. */
export const buildSampleView = async (params: {
  sampleId: string;
  limsUserId: string;
  where: Record<string, unknown>;
}) => {
  const sample = await Sample.findOne({
    where: { id: params.sampleId, isDeleted: false, ...params.where } as any,
    include: [
      {
        model: Lot,
        as: "lot",
        attributes: ["id", "lotId", "lotName"],
        include: [
          {
            model: Batch,
            as: "batch",
            attributes: ["id", "batchId", "batchName"]
          }
        ]
      },
      { model: Group, as: "group", attributes: ["id", "name"] },
      {
        model: InspectionPlan,
        as: "inspectionPlan",
        attributes: ["id", "inspectionId", "name"]
      }
    ]
  });
  if (!sample) return null;

  const template = sample.sampleTemplateId
    ? await SampleTemplate.findByPk(sample.sampleTemplateId, {
        attributes: ["id", "sampleTemplateId", "name"]
      })
    : null;

  const tests = await Test.findAll({
    where: {
      sampleId: sample.id,
      isDeleted: false,
      status: { [Op.ne]: "Cancelled" }
    } as any,
    attributes: [
      "id",
      "testId",
      "testName",
      "analysisId",
      "repeatNumber",
      "result"
    ],
    order: [["createdAt", "ASC"]]
  });
  const windows = tests.length
    ? await TestWindow.findAll({
        where: { testId: { [Op.in]: tests.map((test) => test.id) } }
      })
    : [];
  const analysisIds = [
    ...new Set(tests.map((test) => test.analysisId).filter(Boolean))
  ] as string[];
  const components = analysisIds.length
    ? await AnalysisComponent.findAll({
        where: { analysisId: { [Op.in]: analysisIds } },
        attributes: [
          "analysisId",
          "componentId",
          "name",
          "description",
          "sortOrder"
        ]
      })
    : [];
  const limits = sample.specificationId
    ? await SpecLimit.findAll({
        where: { specificationId: sample.specificationId }
      })
    : [];

  const listCodes = [
    ...new Set(
      windows
        .filter((w) => w.componentType === "LIST" && w.value)
        .map((w) => w.value as string)
    )
  ];
  const listLabels = new Map(
    (listCodes.length
      ? await PhraseEntry.findAll({
          where: { phraseEntryId: { [Op.in]: listCodes } },
          attributes: ["phraseEntryId", "name"]
        })
      : []
    ).map((entry) => [entry.phraseEntryId, entry.name])
  );

  const componentOf = (analysisId: string | null, componentId: string | null) =>
    components.find(
      (c) => c.analysisId === analysisId && c.componentId === componentId
    );
  const limitOf = (analysisId: string | null, componentId: string | null) =>
    limits.find(
      (l) => l.analysisId === analysisId && l.componentId === componentId
    );

  const lot = (sample as any).lot;
  return {
    sopNumber: sample.sopNumber,
    sampleId: sample.sampleId,
    sampleName: sample.sampleName,
    status: sample.status,
    expectedStatus: sample.expectedStatus,
    batch: lot?.batch
      ? { batchId: lot.batch.batchId, name: lot.batch.batchName }
      : null,
    lot: lot ? { lotId: lot.lotId, name: lot.lotName } : null,
    labGroup: (sample as any).group?.name ?? null,
    inspectionPlan: (sample as any).inspectionPlan ?? null,
    sampleTemplate: template
      ? { sampleTemplateId: template.sampleTemplateId, name: template.name }
      : null,
    description: sample.description,
    comments: sample.comments,
    tests: tests.map((test) => ({
      testId: test.testId,
      name: test.testName,
      repeatNumber: test.repeatNumber,
      result: test.result,
      components: windows
        .filter((w) => w.testId === test.id)
        .map((w) => {
          const component = componentOf(test.analysisId, w.componentId);
          return {
            sortOrder: component?.sortOrder ?? 0,
            name: w.componentName || component?.name || w.componentId,
            type: w.componentType,
            value: w.value,
            valueLabel:
              w.valueLabel ||
              (w.componentType === "LIST" && w.value
                ? (listLabels.get(w.value) ?? null)
                : null),
            unit: w.unit,
            description: w.description || component?.description || null,
            specLine: specLine(limitOf(test.analysisId, w.componentId), w.unit),
            outOfRange: w.outOfRange,
            enteredBy: w.enteredBy,
            enteredOn: w.enteredOn
          };
        })
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    })),
    approval: await approvalState({
      table: workflowTable("sample"),
      recordId: sample.id,
      limsUserId: params.limsUserId
    })
  };
};
