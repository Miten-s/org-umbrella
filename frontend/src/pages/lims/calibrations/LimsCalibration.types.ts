/** LimsCalibration types (STANDARDS.md §1). See LIMS_BACKEND_SPEC.md §5. */

export interface LimsRef {
  id: string;
  name?: string;
}

/** A Test Template to run for this calibration. */
export interface LimsCalibrationTestRow {
  analysisId: string;
  sortOrder?: number | null;
  analysis?: { id: string; analysisId?: string; name?: string } | null;
}

export interface LimsCalibration {
  id: string;
  /** @deprecated compatibility shim — read `id`. */
  _id: string;
  calibrationId?: string;
  calibrationName?: string;
  instrument?: LimsRef | null;
  calibrationType?: LimsRef | null;
  status?: LimsRef | null;
  /** How often it falls due: every `planInterval` × `plan` (Daily, Weekly, …). */
  plan?: string;
  planInterval?: number | null;
  planTime?: string;
  leadTimeValue?: number | string;
  leadTimeUnit?: string;
  owner?: LimsRef | null;
  contractor?: string;
  lastMaintenanceDate?: string;
  nextMaintenanceDate?: string;
  autoLogin?: boolean;
  tests?: LimsCalibrationTestRow[];
  isRemoved?: boolean;
  modifiedOn?: string | null;
  modifiedBy?: string | null;
}

export interface LimsCalibrationPayload {
  calibrationId: string;
  calibrationName: string;
  instrument?: string;
  calibrationType?: string;
  status?: string;
  /** How often it falls due: every `planInterval` × `plan` (Daily, Weekly, …). */
  plan?: string;
  planInterval?: number | null;
  planTime?: string;
  leadTimeValue?: number | string;
  leadTimeUnit?: string;
  owner?: string;
  contractor?: string;
  lastMaintenanceDate?: string;
  nextMaintenanceDate?: string;
  autoLogin?: boolean;
  tests?: { analysisId: string; sortOrder: number }[];
  changeReason?: string;
}
