import { Request } from "express";
import { IUser, User } from "../models/user.model";
import { Role, RoleType } from "../models/role.model";
import { Permission } from "../models/permission.model";
import { Department } from "../models/department.model";
import { Location } from "../models/location.model";
import { Designation } from "../models/designation.model";
import { PaginationOptions } from "../utils/pagination.util";
import { Op } from "sequelize";
import { sequelize } from "../configs/db.sequelize";
import { getSuperAdminUserIds } from "../utils/common.util";
import { publishRbacInvalidation } from "./rbac-invalidation.publisher";

const formatUser = (user: any) => {
  if (!user) return null;
  const json = user.toJSON ? user.toJSON() : { ...user };
  json._id = json.id;
  json.isRemoved = Boolean(json.deletedAt);

  if (json.roles) {
    json.roles = json.roles.map((r: any) => ({
      _id: r.id,
      id: r.id,
      name: r.name,
      type: r.type,
      permissions: r.permissions
        ? r.permissions.map((p: any) => ({
            _id: p.id,
            id: p.id,
            name: p.name
          }))
        : []
    }));
  }
  if (json.department) {
    json.department = {
      _id: json.department.id,
      id: json.department.id,
      departmentName: json.department.departmentName
    };
  }
  if (json.location) {
    json.location = {
      _id: json.location.id,
      id: json.location.id,
      locationName: json.location.locationName
    };
  }
  if (json.designation) {
    json.designation = {
      _id: json.designation.id,
      id: json.designation.id,
      designationName: json.designation.designationName
    };
  }
  return json;
};

/** Other services keep a user's access for a few minutes; a change of standing can't wait. */
const announceAccessChange = (userIds: string[]) =>
  Promise.all(
    userIds.map((id) =>
      publishRbacInvalidation({ scope: "user", platformUserId: id })
    )
  );

/** A removed user keeps their email, so "already exists" alone would be baffling. */
const assertEmailNotRemoved = async (email: unknown) => {
  if (typeof email !== "string") return;
  const existing = await User.findOne({
    where: { email: email.trim().toLowerCase() },
    attributes: ["id", "deletedAt"],
    paranoid: false
  });
  if (!existing) return;
  throw Object.assign(
    new Error(
      existing.deletedAt
        ? "A removed user already has this email. Restore them from the Removed tab instead."
        : "A user with this email already exists."
    ),
    { statusCode: 409 }
  );
};

/** Form names → columns, shared by every way of saving a user. */
const toUserColumns = (raw: Record<string, any>) => {
  const { roles, ...data } = raw;
  const move = (from: string, to: string) => {
    if (data[from] === undefined) return;
    const value = Array.isArray(data[from]) ? data[from][0] : data[from];
    data[to] = value || null;
    delete data[from];
  };
  move("department", "departmentId");
  move("location", "locationId");
  move("designation", "designationId");
  move("manager", "managerId");
  delete data.changeReason;
  return { data, roles };
};

const assignDefaultRole = async (payload: Record<string, any>) => {
  if (!payload.userType) return payload;

  const defaultRole = await Role.findOne({
    where: {
      name: payload.userType,
      type: RoleType.BUILT_IN
    }
  });

  if (!defaultRole) return payload;

  const existingRoles = Array.isArray(payload.roles) ? payload.roles : [];
  const roleIds = new Set([
    defaultRole.id,
    ...existingRoles.map((roleId: any) => roleId.toString())
  ]);

  payload.roles = Array.from(roleIds);
  return payload;
};

const getUsers = async (
  options: PaginationOptions,
  user?: IUser,
  filters: Record<string, string | string[]> = {}
) => {
  const { page, limit, skip, search } = options;
  const superAdminIds = await getSuperAdminUserIds();
  const where: any = {
    id: { [Op.notIn]: [...superAdminIds, user?.id ?? ""] }
  };

  // Canonical list filter: filter[status]=active|disabled (BACKEND_ASKS #2).
  const statusValues = Array.isArray(filters.status)
    ? filters.status
    : filters.status
      ? [filters.status]
      : [];
  // "removed" is its own list: everyone else only ever sees users who are still there.
  const removed = statusValues.includes("removed");
  if (removed) where.deletedAt = { [Op.ne]: null };
  const allowedStatus = statusValues.filter(
    (value) => value === "active" || value === "disabled"
  );
  if (allowedStatus.length) {
    where.status =
      allowedStatus.length === 1
        ? allowedStatus[0]
        : { [Op.in]: allowedStatus };
  }

  if (search) {
    const searchVal = `%${search}%`;
    where[Op.and] = [
      {
        [Op.or]: [
          { fullName: { [Op.iLike]: searchVal } },
          { email: { [Op.iLike]: searchVal } },
          { name: { [Op.iLike]: searchVal } }
        ]
      }
    ];
  }

  const { count: totalCount, rows: data } = await User.findAndCountAll({
    where,
    paranoid: !removed,
    attributes: { exclude: ["password"] },
    distinct: true,
    offset: skip,
    limit,
    include: [
      {
        model: Role,
        as: "roles",
        attributes: ["id", "name", "type"],
        include: [
          { model: Permission, as: "permissions", attributes: ["id", "name"] }
        ]
      },
      {
        model: Department,
        as: "department",
        attributes: ["id", "departmentName"]
      },
      { model: Location, as: "location", attributes: ["id", "locationName"] },
      {
        model: Designation,
        as: "designation",
        attributes: ["id", "designationName"]
      }
    ],
    order: [[removed ? "deleted_at" : "created_at", "DESC"]]
  });

  return {
    users: data.map(formatUser),
    metadata: {
      totalCount,
      currentPage: page,
      limit,
      totalPages: Math.ceil(totalCount / limit)
    }
  };
};

const createUser = async (req: Request) => {
  const payload =
    typeof req.body?.data === "string" ? JSON.parse(req.body.data) : req.body;
  const signature = req.file?.filename;
  payload["createdBy"] = (req?.user as any)?.id || (req?.user as any)?._id;

  if (signature) {
    payload["signature"] = signature;
  }
  await assertEmailNotRemoved(payload.email);
  await assignDefaultRole(payload);
  const { data, roles } = toUserColumns(payload);

  const t = await sequelize.transaction();
  try {
    const user = await User.create(data as any, { transaction: t });
    if (roles && roles.length > 0) {
      await (user as any).setRoles(roles, { transaction: t });
    }
    await t.commit();

    const fetched = await User.findByPk(user.id, {
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "name", "type"],
          include: [
            { model: Permission, as: "permissions", attributes: ["id", "name"] }
          ]
        },
        {
          model: Department,
          as: "department",
          attributes: ["id", "departmentName"]
        },
        { model: Location, as: "location", attributes: ["id", "locationName"] },
        {
          model: Designation,
          as: "designation",
          attributes: ["id", "designationName"]
        }
      ]
    });
    return formatUser(fetched);
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

const updateUser = async (req: Request) => {
  const payload =
    typeof req.body?.data === "string" ? JSON.parse(req.body.data) : req.body;
  const signature = req.file?.filename;
  if (signature) {
    payload["signature"] = signature;
  }

  payload["modifiedBy"] = (req?.user as any)?.id || (req?.user as any)?._id;
  payload["modifiedOn"] = new Date();

  const { data, roles } = toUserColumns(payload);

  const t = await sequelize.transaction();
  try {
    const user = await User.findByPk(req.params.id as string);
    if (!user) throw new Error("User not found");
    const statusBefore = user.status;
    await user.update(data, { transaction: t });
    if (roles !== undefined) {
      await (user as any).setRoles(roles, { transaction: t });
    }
    await t.commit();
    if (user.status !== statusBefore) await announceAccessChange([user.id]);
    return { success: true };
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

const getUserDetail = async (id: string, includeRemoved = false) => {
  const user = await User.findByPk(id, {
    paranoid: !includeRemoved,
    attributes: { exclude: ["password"] },
    include: [
      {
        model: Role,
        as: "roles",
        attributes: ["id", "name", "type"],
        include: [
          { model: Permission, as: "permissions", attributes: ["id", "name"] }
        ]
      },
      {
        model: Department,
        as: "department",
        attributes: ["id", "departmentName"]
      },
      { model: Location, as: "location", attributes: ["id", "locationName"] },
      {
        model: Designation,
        as: "designation",
        attributes: ["id", "designationName"]
      }
    ]
  });
  return formatUser(user);
};

/** Removes or restores users in one transaction. A Super Admin and the caller's own account
 * are left alone, as is anyone already in the wanted state. */
const setUsersRemoved = async (
  ids: string[],
  removed: boolean,
  requestingUserId?: string
) => {
  const superAdminIds = await getSuperAdminUserIds();
  const users = await User.findAll({
    where: {
      id: {
        [Op.in]: ids,
        [Op.notIn]: [...superAdminIds, requestingUserId ?? ""].filter(Boolean)
      },
      deletedAt: removed ? null : { [Op.ne]: null }
    } as any,
    paranoid: false
  });

  await sequelize.transaction(async (transaction) => {
    for (const user of users) {
      if (removed) await user.destroy({ transaction });
      else await user.restore({ transaction });
    }
  });
  await announceAccessChange(users.map((user) => user.id));
  return users.length;
};

/** The Copy flow's save: every reviewed copy is created, or none is. */
const bulkCopyUsers = async (records: Record<string, any>[], actor?: IUser) => {
  const emails = records.map((r) => String(r.email).trim().toLowerCase());
  if (new Set(emails).size !== emails.length) {
    throw Object.assign(new Error("Each copied user needs their own email."), {
      statusCode: 409
    });
  }
  for (const email of emails) await assertEmailNotRemoved(email);

  return sequelize.transaction(async (transaction) => {
    const results: { id: string }[] = [];
    for (const record of records) {
      const payload = await assignDefaultRole({
        ...record,
        createdBy: actor?.id
      });
      const { data, roles } = toUserColumns(payload);
      const user = await User.create(data as any, { transaction });
      if (roles?.length) await (user as any).setRoles(roles, { transaction });
      results.push({ id: user.id });
    }
    return results;
  });
};

// Bulk Edit's batched save — only the records the reviewer actually reviewed and changed.
// A missing id (deleted by someone else meanwhile) is skipped, not fatal to the rest.
const bulkUpdateUsers = async (
  updates: { id: string; payload: Record<string, any> }[],
  requestingUser?: any
) => {
  const t = await sequelize.transaction();
  try {
    const results: { id: string; skipped?: boolean }[] = [];
    const superAdminIds = await getSuperAdminUserIds();
    const statusChanged: string[] = [];

    for (const { id, payload } of updates) {
      const user = await User.findByPk(id, { transaction: t });
      // Same protection bulkDeleteUsers already gives Super Admin — a bulk edit shouldn't
      // be able to touch it either.
      if (!user || superAdminIds.includes(id)) {
        results.push({ id, skipped: true });
        continue;
      }

      const { data, roles } = toUserColumns(payload);

      data.modifiedBy =
        (requestingUser as any)?.id || (requestingUser as any)?._id;
      data.modifiedOn = new Date();

      const statusBefore = user.status;
      await user.update(data, { transaction: t });
      if (user.status !== statusBefore) statusChanged.push(id);
      if (roles !== undefined) {
        await (user as any).setRoles(roles, { transaction: t });
      }
      results.push({ id });
    }

    await t.commit();
    await announceAccessChange(statusChanged);
    return results;
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

export default {
  getUsers,
  createUser,
  updateUser,
  getUserDetail,
  setUsersRemoved,
  bulkCopyUsers,
  bulkUpdateUsers
};
