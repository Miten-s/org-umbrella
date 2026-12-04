/** LimsSpecification types (STANDARDS.md §1). See LIMS_BACKEND_SPEC.md §5. */

export interface LimsRef {
  id: string;
  name?: string;
}

export interface LimsAttachment {
  id: string;
  attachment: string;
  comment?: string;
}

export interface LimsLimitRow extends Record<string, unknown> {
  id?: string;
  analysisName?: string | number;
  componentName?: string | number;
  /** Set only when populated via the Analysis/Component picker — drives Min/Max rendering
   * read-only for the row; a manually-typed row leaves both unset and stays editable.
   */
  analysisId?: string;
  componentId?: string;
  /** The Test Group this limit was added through; unset for a template added on its own. */
  sourceTestGroupId?: string | null;
  sourceTestGroup?: { id: string; name?: string } | null;
  min?: string | number;
  max?: string | number;
  text?: string | number;
  phrase?: string | number;
  boolean?: string | number;
  calculation?: string | number;
}

export interface LimsSpecification {
  id: string;
  /** @deprecated compatibility shim — read `id`. */
  _id: string;
  specId?: string;
  name?: string;
  group?: LimsRef | null;
  status?: string;
  expectedStatus?: string | null;
  inspectionPlan?: { id: string; inspectionId?: string; name?: string } | null;
  description?: string;
  limits?: LimsLimitRow[];
  attachments?: LimsAttachment[];
  isRemoved?: boolean;
  modifiedOn?: string | null;
  modifiedBy?: string | null;
}

export interface LimsSpecificationPayload {
  specId: string;
  name: string;
  group?: string;
  inspectionPlan?: string;
  description?: string;
  limits?: LimsLimitRow[];
  keptAttachmentIds?: string[];
  changeReason?: string;
}
