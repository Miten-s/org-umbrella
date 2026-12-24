import { useQuery } from "@tanstack/react-query";
import limsApi from "@/utils/lims.axios.interceptor";
import { buildServerParams, toOptionsPage } from "@/lib/query/listAdapter";
import type { ServerListParams } from "@/lib/query/listTypes";
import { useAsyncOptions } from "@/hooks/useAsyncOptions";

/** INTERIM SEED (MIGRATION.md §3.1-B) — once the Lab Users module exists, move the fetcher
 * into `LimsUser.api.ts` and the hook into `LimsUser.queries.ts`, delete this file. */
const ROUTE = "/lims-users";
const DATA_KEYS = ["users", "data"];

interface LimsUserRow extends Record<string, unknown> {
  id: string;
  /** Flat columns, not a nested `user` object — lims-service can't SQL-join across databases. */
  userName?: string;
}

export const limsUserKeys = {
  options: ["limsUser", "options"] as const
};

export const fetchLimsUserOptions = async (
  args: { search: string; page: number },
  signal?: AbortSignal
) => {
  const params: ServerListParams = {
    page: args.page,
    limit: 20,
    search: args.search || undefined
  };
  const response = await limsApi.get(ROUTE, {
    params: buildServerParams(params),
    signal
  });
  return toOptionsPage<LimsUserRow>(
    response.data,
    params,
    (row) => String(row.userName ?? ""),
    DATA_KEYS
  );
};

export const useLimsUserOptions = (args: {
  search: string;
  enabled?: boolean;
  selectedValues?: string[];
}) =>
  useAsyncOptions({
    queryKey: limsUserKeys.options,
    fetchPage: fetchLimsUserOptions,
    search: args.search,
    enabled: args.enabled,
    selectedValues: args.selectedValues
  });

interface PlatformUserRow extends Record<string, unknown> {
  id: string;
  name: string;
}

const fetchAvailablePlatformUsers = async (
  args: { search: string; page: number },
  signal?: AbortSignal
) => {
  const params: ServerListParams = {
    page: args.page,
    limit: 20,
    search: args.search || undefined
  };
  const response = await limsApi.get(`${ROUTE}/platform-users`, {
    params: buildServerParams(params),
    signal
  });
  return toOptionsPage<PlatformUserRow>(
    response.data,
    params,
    (row) => row.name,
    ["users"]
  );
};

/** Main-application users who can still be made a Lab User. The server leaves out anyone
 * already linked, and asks only for the LIMS right to create Lab Users. */
export const useAvailablePlatformUserOptions = (args: {
  search: string;
  enabled?: boolean;
  selectedValues?: string[];
}) =>
  useAsyncOptions({
    queryKey: ["limsUser", "platform-users"],
    fetchPage: fetchAvailablePlatformUsers,
    ...args
  });

/** A user's record in the main application, read-only in LIMS. */
export interface PlatformUserDetails {
  id: string;
  name: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  userType: string | null;
  status: "active" | "disabled";
  signature: string | null;
  department: string | null;
  designation: string | null;
  location: string | null;
}

export const usePlatformUserDetails = (userId?: string) =>
  useQuery({
    queryKey: ["limsUser", "platform-user", userId],
    queryFn: async ({ signal }) => {
      const response = await limsApi.get<{ data: PlatformUserDetails }>(
        `${ROUTE}/platform-users/${userId}`,
        { signal }
      );
      return response.data.data;
    },
    enabled: Boolean(userId)
  });
