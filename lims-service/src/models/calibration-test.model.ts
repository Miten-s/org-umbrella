import { Model, DataTypes } from "sequelize";
import { sequelize } from "../configs/db.sequelize";

/** One Test Template related to a Calibration. */
export interface ICalibrationTest {
  id?: string;
  calibrationId: string;
  analysisId: string;
  sortOrder?: number | null;
}

export class CalibrationTest
  extends Model<ICalibrationTest>
  implements ICalibrationTest
{
  public id!: string;
  public calibrationId!: string;
  public analysisId!: string;
  public sortOrder!: number | null;
}

CalibrationTest.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    calibrationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "calibration_id"
    },
    analysisId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "analysis_id"
    },
    sortOrder: { type: DataTypes.INTEGER, allowNull: true, field: "sort_order" }
  },
  {
    sequelize,
    tableName: "lims_calibration_tests",
    underscored: true,
    timestamps: true
  }
);

export default CalibrationTest;
