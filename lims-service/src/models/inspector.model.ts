import { Model, DataTypes } from "sequelize";
import { sequelize } from "../configs/db.sequelize";

/** One person's (or role's) sign-off on one record, copied from its Inspection Plan when the
 * plan is attached. `cycle` bumps each time approval restarts, so earlier rounds stay as history. */
export interface IInspector {
  id?: string;
  tableName: string;
  recordKey: string;
  inspectionPlanId?: string | null;
  cycle?: number;
  orderNo?: number;
  type?: string | null;
  personId?: string | null;
  roleId?: string | null;
  inspectionStatus: string;
  status?: string;
  oldStatus?: string | null;
  inspectionText?: string | null;
  doneDate?: Date | null;
  doneBy?: string | null;
  doneByName?: string | null;
  inspectionAssignedBy?: string | null;
  inspectionReason?: string | null;
  modifiedBy?: string | null;
}

export class Inspector extends Model<IInspector> implements IInspector {
  public id!: string;
  public tableName!: string;
  public recordKey!: string;
  public inspectionPlanId!: string | null;
  public cycle!: number;
  public orderNo!: number;
  public type!: string | null;
  public personId!: string | null;
  public roleId!: string | null;
  public inspectionStatus!: string;
  public status!: string;
  public oldStatus!: string | null;
  public inspectionText!: string | null;
  public doneDate!: Date | null;
  public doneBy!: string | null;
  public doneByName!: string | null;
  public inspectionAssignedBy!: string | null;
  public inspectionReason!: string | null;
  public modifiedBy!: string | null;
  public readonly createdAt!: Date;
}

Inspector.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    tableName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: "table_name"
    },
    recordKey: { type: DataTypes.UUID, allowNull: false, field: "record_key" },
    inspectionPlanId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "inspection_plan_id"
    },
    cycle: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    orderNo: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      field: "order_no"
    },
    type: { type: DataTypes.STRING(10), allowNull: true },
    personId: { type: DataTypes.UUID, allowNull: true, field: "person_id" },
    roleId: { type: DataTypes.UUID, allowNull: true, field: "role_id" },
    inspectionStatus: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: "inspection_status"
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "Pending"
    },
    oldStatus: {
      type: DataTypes.STRING(30),
      allowNull: true,
      field: "old_status"
    },
    inspectionText: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "inspection_text"
    },
    doneDate: { type: DataTypes.DATE, allowNull: true, field: "done_date" },
    doneBy: { type: DataTypes.STRING(100), allowNull: true, field: "done_by" },
    doneByName: {
      type: DataTypes.STRING(200),
      allowNull: true,
      field: "done_by_name"
    },
    inspectionAssignedBy: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "inspection_assigned_by"
    },
    inspectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "inspection_reason"
    },
    modifiedBy: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "modified_by"
    }
  },
  {
    sequelize,
    tableName: "lims_inspectors",
    underscored: true,
    timestamps: true
  }
);

export default Inspector;
