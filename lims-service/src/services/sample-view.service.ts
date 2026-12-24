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
import Phrase from "../models/phrase.model";
import PhraseEntry from "../models/phrase-entry.model";
import { BOOLEAN_ANSWERS_PHRASE } from "../configs/component-types";
import { approvalState, workflowTable } from "./approval-workflow.service";
import { answerKey, answerLabel, specLine } from "./sample-view-text";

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
          "id",
          "analysisId",
          "componentId",
          "name",
          "description",
          "sortOrder",
          "list",
          "option"
        ]
      })
    : [];
  const limits = sample.specificationId
    ? await SpecLimit.findAll({
        where: { specificationId: sample.specificationId }
      })
    : [];

  // Results and limits store answer codes; the view shows the answers' names.
  const listCodes = [
    ...new Set(
      [
        ...windows.map((w) => w.componentList),
        ...components.map((c) => c.list)
      ].filter(Boolean) as string[]
    )
  ];
  const usesBoolean = windows.some((w) => w.componentType === "BOOLEAN");
  const phrases = [
    ...listCodes,
    ...(usesBoolean ? [BOOLEAN_ANSWERS_PHRASE] : [])
  ];
  const entries = phrases.length
    ? await PhraseEntry.findAll({
        attributes: ["phraseEntryId", "name"],
        include: [
          {
            model: Phrase,
            as: "phrase",
            attributes: ["phrase"],
            where: { phrase: { [Op.in]: phrases } },
            required: true
          }
        ]
      })
    : [];
  const listNames = new Map<string, string>();
  const booleanPairs = new Map<string, string>();
  for (const entry of entries) {
    if (!entry.name) continue;
    const list = (entry as any).phrase.phrase as string;
    listNames.set(answerKey(list, entry.phraseEntryId), entry.name);
    if (list === BOOLEAN_ANSWERS_PHRASE)
      booleanPairs.set(entry.phraseEntryId, entry.name);
  }

  const componentOf = (analysisId: string | null, componentId: string | null) =>
    components.find(
      (c) => c.analysisId === analysisId && c.componentId === componentId
    );
  // A limit points at the component's row, not at its written ID.
  const limitOf = (rowId: string | undefined) =>
    rowId ? limits.find((l) => l.componentId === rowId) : undefined;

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
          const kind = {
            type: w.componentType,
            list: w.componentList || component?.list,
            option: w.componentOption || component?.option
          };
          return {
            sortOrder: component?.sortOrder ?? 0,
            name: w.componentName || component?.name || w.componentId,
            type: w.componentType,
            value: w.value,
            valueLabel:
              w.valueLabel ||
              answerLabel(kind, w.value, listNames, booleanPairs),
            unit: w.unit,
            description: w.description || component?.description || null,
            specLine: specLine(
              kind,
              limitOf(component?.id),
              w.unit,
              listNames,
              booleanPairs
            ),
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
