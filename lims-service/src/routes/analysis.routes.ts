import Analysis from "../models/analysis.model";
import AnalysisComponent from "../models/analysis-component.model";
import Group from "../models/group.model";
import PhraseEntry from "../models/phrase-entry.model";
import {
  buildCrudRouter,
  buildCrudService,
  CrudConfig
} from "../utils/crud-factory";
import { CreateAnalysisDto, UpdateAnalysisDto } from "../dtos/analytical.dto";
import {
  normalizeComponents,
  validateComponents
} from "../services/test-template-components.service";
import { withApprovalWorkflow } from "../services/approval-crud";

/** Test Templates (the `Analysis` model), with the Component grid nested. */
export const analysisConfig: CrudConfig<Analysis> = {
  model: Analysis,
  entityName: "Test Template",
  // Audit rows written before the rename still belong to this entity's history.
  legacyEntityNames: ["Analysis"],
  permissionEntity: "ANALYSIS",
  uniqueField: "analysisId",
  businessId: { field: "analysisId", prefix: "ANL" },
  searchFields: ["analysisId", "name", "sopReference", "description"],
  defaultSortBy: "name",
  relations: [
    { model: Group, as: "group", attributes: ["id", "name"], required: false },
    {
      model: PhraseEntry,
      as: "analysisType",
      attributes: ["id", "phraseEntryId", "name"],
      required: false
    },
    { model: AnalysisComponent, as: "components", required: false }
  ],
  relationFields: {
    group: "groupId",
    analysisType: "analysisTypeId",
    inspectionPlan: "inspectionPlanId"
  },


  normalizePayload: normalizeComponents,
  validatePayload: validateComponents,

  // The list column only shows a count (LimsAnalysis.columns.tsx:
  // `components?.length`) — no row content needed for the list at all.
  listRelationAttributes: { components: ["id"] },

  children: [
    {
      field: "components",
      model: AnalysisComponent,
      foreignKey: "analysisId",
      fields: [
        "componentId",
        "name",
        "description",
        "type",
        "unit",
        "calculation",
        "formula",
        "option",
        "list",
        "entity",
        "entityTemplateId",
        "min",
        "max",
        "sortOrder"
      ],
      matchKey: "componentId"
    }
  ]
};

const service = buildCrudService(
  withApprovalWorkflow(analysisConfig, "analysis")
);

export default buildCrudRouter({
  service,
  entityName: analysisConfig.entityName,
  permissionEntity: analysisConfig.permissionEntity,
  createDto: CreateAnalysisDto,
  updateDto: UpdateAnalysisDto,
  model: Analysis,
  businessId: analysisConfig.businessId
});
