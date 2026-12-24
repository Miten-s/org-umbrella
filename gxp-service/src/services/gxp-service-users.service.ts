import {
  createUserRepo,
  findAllUsersRepo,
  findUserByIdRepo,
  updateUserRepo,
  disableUserRepo,
  enableUserRepo,
  deleteUserRepo,
  bulkDeleteUsersRepo,
  listEnabledUsersRepo,
  listLinkedPlatformIdsRepo
} from "../repo/gxp-service-users.repo";
import { fetchRolesFromAuthService } from "./inter-service-calls.service";
import { invalidateUserContext } from "./user-context.service";
import {
  activePlatformUserIds,
  searchPlatformUsers
} from "./platform-users.client";
import { PaginationOptions } from "../utils/pagination.util";

export const createUserService = async (data: any) => {
  const created = await createUserRepo(data);
  if (data.user?.id) await invalidateUserContext(data.user.id);
  return created;
};

export const getAllUsersService = async (
  options: PaginationOptions,
  includeDisabled = false
) => {
  const filter: any = {};
  if (!includeDisabled) filter.status = "enabled";
  const result = await findAllUsersRepo(filter, options);
  const usersWithRoles = await Promise.all(
    result.data.map(async (user: any) => {
      return {
        ...user,
        roles: await fetchRolesFromAuthService(
          Array.isArray(user.roles) ? user.roles : [user.roles]
        )
      };
    })
  );
  return { ...result, data: usersWithRoles };
};

/** Who can be named on a GXP record (manager, member, owner): enabled GXP users who are
 * still active on the platform. Keyed by platform user id, which is what records store. */
export const getUserOptionsService = async ({
  page,
  limit,
  skip,
  search
}: PaginationOptions) => {
  const enabled = await listEnabledUsersRepo(search);
  // With the directory down, a list that may include someone inactive is better than a form
  // nobody can fill in; the client has already logged the failure.
  const active = await activePlatformUserIds(
    enabled.map((user) => user.authUserId)
  ).catch(() => null);
  const users = active
    ? enabled.filter((user) => active.has(user.authUserId))
    : enabled;
  return {
    users: users
      .slice(skip, skip + limit)
      .map((user) => ({ id: user.authUserId, name: user.userName })),
    metadata: {
      totalCount: users.length,
      currentPage: page,
      limit,
      totalPages: Math.ceil(users.length / limit)
    }
  };
};

/** People who can still be made a GXP user; anyone already linked is left out. */
export const getPlatformUsersService = async ({
  page,
  limit,
  search
}: PaginationOptions) =>
  searchPlatformUsers({
    page,
    limit,
    search,
    excludeIds: await listLinkedPlatformIdsRepo()
  });

export const getUserService = async (id: string) => {
  const user = await findUserByIdRepo(id);
  if (!user) return null;
  return {
    ...user,
    roles: await fetchRolesFromAuthService(
      Array.isArray((user as any).roles)
        ? (user as any).roles
        : [(user as any).roles]
    )
  };
};

export const updateUserService = async (id: string, data: any) => {
  const existing = await findUserByIdRepo(id);
  if (!existing) throw new Error("User not found");
  const updated = await updateUserRepo(id, data);
  await invalidateUserContext((existing as any).authUserId);
  return updated;
};

export const disableUserService = async (id: any) => {
  const existing = await findUserByIdRepo(id);
  if (!existing) throw new Error("User not found");
  const result = await disableUserRepo(id);
  await invalidateUserContext((existing as any).authUserId);
  return result;
};

export const enableUserService = async (id: any, comments: any) => {
  const existing = await findUserByIdRepo(id);
  if (!existing) throw new Error("User not found");
  const result = await enableUserRepo(id, comments);
  await invalidateUserContext((existing as any).authUserId);
  return result;
};

export const deleteUserService = async (id: string) => {
  const existing = await findUserByIdRepo(id);
  if (!existing) throw new Error("User not found");
  const result = await deleteUserRepo(id);
  await invalidateUserContext((existing as any).authUserId);
  return result;
};

export const bulkDeleteUsersService = async (ids: string[]) => {
  const existing = await Promise.all(ids.map((id) => findUserByIdRepo(id)));
  const result = await bulkDeleteUsersRepo(ids);
  await Promise.all(
    existing
      .filter(Boolean)
      .map((user: any) => invalidateUserContext(user.authUserId))
  );
  return result;
};
