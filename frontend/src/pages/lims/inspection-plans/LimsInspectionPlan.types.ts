/** LimsInspectionPlan types (STANDARDS.md §1). See LIMS_BACKEND_SPEC.md §5. */

export interface LimsRef {
  id: string;
  name?: string;
}

export interface LimsPersonnelRow extends Record<string, unknown> {
  inspectionType?: string | number;
  orderNo?: number;
  inspectionStatus?: string;
  person?: string | number;
  role?: string | number;
  /** The chosen person's / role's name, carried beside the id so a saved row
   *  still reads as a name after a reload. Display only — stripped before the
   *  row is sent, since the server stores the id. */
  personName?: string;
  roleName?: string;
}

export interface LimsInspectionPlan {
  id: string;
  /** @deprecated compatibility shim — read `id`. */
  _id: string;
  inspectionId?: string;
  name?: string;
  inspectionType?: string;
  inspectionFor?: string;
  eSign?: boolean;
  group?: LimsRef | null;
  description?: string;
  details?: string;
  personnel?: LimsPersonnelRow[];
  isRemoved?: boolean;
  modifiedOn?: string | null;
  modifiedBy?: string | null;
}

export interface LimsInspectionPlanPayload {
  inspectionId: string;
  name: string;
  inspectionType?: string;
  inspectionFor?: string;
  eSign?: boolean;
  group?: string;
  description?: string;
  details?: string;
  personnel?: LimsPersonnelRow[];
  changeReason?: string;
}
