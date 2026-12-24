import Calibration from "../models/calibration.model";
import CalibrationTest from "../models/calibration-test.model";
import Analysis from "../models/analysis.model";
import Instrument from "../models/instrument.model";
import Group from "../models/group.model";
import PhraseEntry from "../models/phrase-entry.model";
import LimsUser from "../models/lims-user.model";
import {
  buildCrudRouter,
  buildCrudService,
  CrudConfig
} from "../utils/crud-factory";
import {
  CreateCalibrationDto,
  UpdateCalibrationDto
} from "../dtos/instrument.dto";
import { assertTemplatesAssignable } from "../services/approved-templates.service";

/**
 * Calibrations and their schedules. `nextMaintenanceDate` is indexed because
 * the scheduler will sweep it to raise calibration samples when they fall due.
 */
export const calibrationConfig: CrudConfig<Calibration> = {
  model: Calibration,
  entityName: "Calibration",
  permissionEntity: "CALIBRATION",
  uniqueField: "calibrationId",
  businessId: { field: "calibrationId", prefix: "CAL" },
  searchFields: ["calibrationId", "calibrationName", "contractor"],
  defaultSortBy: "calibrationName",
  relations: [
    { model: Group, as: "group", attributes: ["id", "name"], required: false },
    {
      model: Instrument,
      as: "instrument",
      attributes: ["id", "instrumentId", "name"],
      required: false
    },
    {
      model: PhraseEntry,
      as: "calibrationType",
      attributes: ["id", "phraseEntryId", "name"],
      required: false
    },
    {
      model: PhraseEntry,
      as: "status",
      attributes: ["id", "phraseEntryId", "name"],
      required: false
    },
    {
      model: LimsUser,
      as: "owner",
      attributes: ["id", "userName", ["user_name", "name"]],
      required: false
    },
    {
      model: CalibrationTest,
      as: "tests",
      required: false,
      include: [
        {
          model: Analysis,
          as: "analysis",
          attributes: ["id", "analysisId", "name"],
          required: false
        }
      ]
    }
  ],
  listExcludeRelations: ["tests"],
  relationFields: {
    group: "groupId",
    instrument: "instrumentId",
    calibrationType: "calibrationTypeId",
    status: "statusId",
    owner: "ownerId"
  },
  validatePayload: async (payload, transaction, existing) => {
    if (!Array.isArray(payload.tests)) return;
    const attached = existing
      ? await CalibrationTest.findAll({
          where: { calibrationId: existing.id },
          attributes: ["analysisId"],
          transaction
        })
      : [];
    await assertTemplatesAssignable(
      payload.tests.map((row: any) => row?.analysisId),
      new Set(attached.map((row) => row.analysisId)),
      transaction
    );
  },
  children: [
    {
      field: "tests",
      model: CalibrationTest,
      foreignKey: "calibrationId",
      fields: ["analysisId", "sortOrder"],
      matchKey: "analysisId"
    }
  ]
};

const service = buildCrudService(calibrationConfig);

export default buildCrudRouter({
  service,
  entityName: calibrationConfig.entityName,
  permissionEntity: calibrationConfig.permissionEntity,
  createDto: CreateCalibrationDto,
  updateDto: UpdateCalibrationDto,
  model: Calibration,
  businessId: calibrationConfig.businessId
});
