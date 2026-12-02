import limsApi from "@/utils/lims.axios.interceptor";
import {
  buildServerParams,
  toListResult,
  toOptionsPage
} from "@/lib/query/listAdapter";
import { bulkSelectionToBody, type BulkSelection } from "@/lib/query/listTypes";
import type { ServerListParams } from "@/lib/query/listTypes";
import type { LimsComponentRow } from "@/pages/lims/analyses/LimsAnalysis.types";
import type {
  LimsTestGroup,
  LimsTestGroupPayload
} from "./LimsTestGroup.types";

/** LIMS Test Group API. Pure HTTP — toasts live in the mutation layer. */
const ROUTE = "/lims-test-groups";

/** Full record for the Edit/View modal — fetched on demand when it opens,
 * not reused from the list row (see useLimsRecordById). */
export const fetchLimsTestGroupById = async (
  id: string,
  signal?: AbortSignal
) => {
  const response = await limsApi.get(`${ROUTE}/${id}`, { signal });
  return (response.data?.data ?? response.data) as LimsTestGroup;
};
const DATA_KEYS = ["testGroups", "data"];
const RELATION_KEYS = ["group"];

export const fetchLimsTestGroupList = async (
  includeRemoved: boolean,
  params: ServerListParams,
  signal?: AbortSignal
) => {
  const response = await limsApi.get(ROUTE, {
    params: {
      ...buildServerParams(params),
      includeRemoved: includeRemoved || undefined
    },
    signal
  });
  return toListResult<LimsTestGroup>(
    response.data,
    params,
    DATA_KEYS,
    RELATION_KEYS
  );
};

/** Options for other modules selecting this entity. */
/** `released` limits the list to Authorized/Approved ones — what a Sample may use. */
export const fetchLimsTestGroupOptions = async (
  args: { search: string; page: number },
  signal?: AbortSignal,
  released = false
) => {
  const params: ServerListParams = {
    page: args.page,
    limit: 20,
    search: args.search || undefined,
    ...(released ? { filters: { released: "1" } } : {})
  };
  const response = await limsApi.get(ROUTE, {
    params: buildServerParams(params),
    signal
  });
  return toOptionsPage<LimsTestGroup>(
    response.data,
    params,
    (row) => row.name,
    DATA_KEYS
  );
};

export const createLimsTestGroup = async (payload: LimsTestGroupPayload) => {
  const response = await limsApi.post(ROUTE, payload);
  return response.data;
};

export const updateLimsTestGroup = async (
  id: string,
  payload: LimsTestGroupPayload
) => {
  const response = await limsApi.patch(`${ROUTE}/${id}`, payload);
  return response.data;
};

export const bulkDeleteLimsTestGroup = async (
  selection: BulkSelection,
  changeReason: string
) => {
  const response = await limsApi.post(`${ROUTE}/bulk-delete`, {
    ...bulkSelectionToBody(selection),
    changeReason
  });
  return response.data;
};

export const bulkRestoreLimsTestGroup = async (
  selection: BulkSelection,
  changeReason: string
) => {
  const response = await limsApi.post(`${ROUTE}/bulk-restore`, {
    ...bulkSelectionToBody(selection),
    changeReason
  });
  return response.data;
};

export const bulkCloneLimsTestGroup = async (selection: BulkSelection) => {
  const response = await limsApi.post(
    `${ROUTE}/bulk-duplicate`,
    bulkSelectionToBody(selection)
  );
  return response.data;
};

/**
 * The Copy flow's one and only network call — every reviewed record is
 * sent together, once. See `bulkCreate` in crud-factory.ts.
 */
export const bulkCopyLimsTestGroup = async (
  records: LimsTestGroupPayload[]
) => {
  const response = await limsApi.post(`${ROUTE}/bulk-copy`, { records });
  return response.data as {
    message: string;
    count: number;
    results: { id: string; warning?: string }[];
  };
};

export const bulkUpdateLimsTestGroup = async (
  updates: { id: string; payload: LimsTestGroupPayload }[],
  changeReason: string
) => {
  const response = await limsApi.patch(`${ROUTE}/bulk-update`, {
    updates,
    changeReason
  });
  return response.data as {
    message: string;
    count: number;
    results: { id: string; skipped?: boolean }[];
  };
};

export const restoreLimsTestGroup = async (
  id: string,
  changeReason: string
) => {
  const response = await limsApi.patch(`${ROUTE}/restore/${id}`, {
    changeReason
  });
  return response.data;
};

export const fetchLimsTestGroupAudit = async (
  id: string,
  signal?: AbortSignal,
  params?: { page?: number; limit?: number }
) => {
  const response = await limsApi.get(`${ROUTE}/${id}/audit`, {
    params,
    signal
  });
  return response.data;
};

export interface ExpandedTemplate {
  id: string;
  analysisId: string;
  name: string;
  componentCount: number;
  approved: boolean;
  /** Only with `includeComponents`. */
  components?: LimsComponentRow[];
}

export interface ExpandedTestSources {
  groups: {
    id: string;
    testGroupId: string;
    name: string;
    templates: ExpandedTemplate[];
  }[];
  templates: ExpandedTemplate[];
}

/** Picked Test Groups and Templates → their templates with component counts, in one request. */
export const expandLimsTestSources = async (body: {
  testGroupIds: string[];
  analysisIds: string[];
  includeComponents?: boolean;
}) => {
  const response = await limsApi.post(`${ROUTE}/expand`, body);
  return response.data.data as ExpandedTestSources;
};
