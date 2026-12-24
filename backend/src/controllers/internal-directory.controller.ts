import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Op } from "sequelize";
import asyncHandler from "../middlewares/error.middleware";
import { User } from "../models/user.model";
import { Role } from "../models/role.model";
import { Permission } from "../models/permission.model";
import { Location } from "../models/location.model";
import { getSuperAdminUserIds } from "../utils/common.util";
import { getPaginationOptions } from "../utils/pagination.util";
import { Department } from "../models/department.model";
import { Designation } from "../models/designation.model";

/** Batch lookups so other services can show names for ids they store, without reading
 * backend's database directly. Only active (not deleted) records are returned. */

const MAX_IDS = 500;

const listFrom = (value: unknown): string[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((v): v is string => typeof v === "string"))]
    : [];

const tooMany = (res: Response, ...lists: string[][]) => {
  if (lists.every((list) => list.length <= MAX_IDS)) return false;
  res.status(400).json({ error: `At most ${MAX_IDS} values per request` });
  return true;
};

const DETAIL_FIELDS = [
  "fullName",
  "phone",
  "userType",
  "status",
  "signature",
  "trainingCompleted"
];
const DETAIL_RELATIONS = [
  { model: Department, as: "department", attributes: ["departmentName"] },
  { model: Designation, as: "designation", attributes: ["designationName"] },
  { model: Location, as: "location", attributes: ["locationName"] }
];

/** The rest of a person's record, for screens that show it without keeping a copy. */
const userDetails = (user: User) => {
  const { department, designation, location } = user as unknown as {
    department?: Department | null;
    designation?: Designation | null;
    location?: Location | null;
  };
  return {
    fullName: user.fullName,
    phone: user.phone,
    userType: user.userType,
    status: user.status,
    signature: user.signature,
    trainingCompleted: user.trainingCompleted,
    department: department?.departmentName ?? null,
    designation: designation?.designationName ?? null,
    location: location?.locationName ?? null
  };
};

export const lookupUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const ids = listFrom(req.body?.ids);
    const emails = listFrom(req.body?.emails).map((e) =>
      e.trim().toLowerCase()
    );
    const details = req.body?.details === true;
    if (tooMany(res, ids, emails)) return;
    if (!ids.length && !emails.length) {
      res.status(200).json({ users: [] });
      return;
    }

    const users = await User.findAll({
      where: {
        [Op.or]: [
          ...(ids.length ? [{ id: ids }] : []),
          ...(emails.length ? [{ email: emails }] : [])
        ]
      },
      attributes: ["id", "name", "email", ...(details ? DETAIL_FIELDS : [])],
      ...(details ? { include: DETAIL_RELATIONS } : {})
    });
    res.status(200).json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        ...(details ? userDetails(u) : {})
      }))
    });
  }
);

/** Active people to pick from, a page at a time, for other services' own user screens. Their
 * administrators need not hold the platform's VIEW:USER. Super Admins are left out: they
 * already have access everywhere. */
export const searchUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip, search } = getPaginationOptions(req.body ?? {});
    const hidden = [
      ...listFrom(req.body?.excludeIds),
      ...(await getSuperAdminUserIds())
    ];
    const like = `%${search.trim()}%`;
    const { rows, count } = await User.findAndCountAll({
      where: {
        status: "active",
        ...(hidden.length ? { id: { [Op.notIn]: hidden } } : {}),
        ...(search.trim()
          ? {
              [Op.or]: [
                { fullName: { [Op.iLike]: like } },
                { name: { [Op.iLike]: like } },
                { email: { [Op.iLike]: like } }
              ]
            }
          : {})
      } as any,
      attributes: ["id", "name", "fullName", "email"],
      order: [
        ["fullName", "ASC"],
        ["id", "ASC"]
      ],
      offset: skip,
      limit
    });
    res.status(200).json({
      users: rows.map((u) => ({
        id: u.id,
        name: u.fullName || u.name,
        email: u.email
      })),
      metadata: {
        totalCount: count,
        currentPage: page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    });
  }
);

export const lookupLocations = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const ids = listFrom(req.body?.ids);
    if (tooMany(res, ids)) return;
    const locations = ids.length
      ? await Location.findAll({
          where: { id: ids },
          attributes: ["id", "locationName", "status"]
        })
      : [];
    res.status(200).json({
      locations: locations.map((l) => ({
        id: l.id,
        locationName: l.locationName,
        status: l.status
      }))
    });
  }
);

export const lookupDepartments = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const ids = listFrom(req.body?.ids);
    if (tooMany(res, ids)) return;
    const departments = ids.length
      ? await Department.findAll({
          where: { id: ids },
          attributes: ["id", "departmentName", "status"]
        })
      : [];
    res.status(200).json({
      departments: departments.map((d) => ({
        id: d.id,
        departmentName: d.departmentName,
        status: d.status
      }))
    });
  }
);

/** Roles with their permission ids, for display (the GXP Users list shows role names). */
export const lookupRoles = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const ids = listFrom(req.body?.ids);
    if (tooMany(res, ids)) return;
    const roles = ids.length
      ? await Role.findAll({
          where: { id: ids },
          attributes: ["id", "name", "type"],
          include: [
            {
              model: Permission,
              as: "permissions",
              attributes: ["id"],
              through: { attributes: [] }
            }
          ]
        })
      : [];
    res.status(200).json({
      roles: roles.map((r) => ({
        id: r.id,
        name: r.name,
        type: r.type,
        permissionIds: (r.permissions ?? []).map((p) => p.id)
      }))
    });
  }
);

/** E-signature for other services: does this password belong to this user? Never says why not. */
export const verifyUserPassword = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { userId, password } = req.body ?? {};
    if (
      typeof userId !== "string" ||
      typeof password !== "string" ||
      !password
    ) {
      res.status(200).json({ valid: false });
      return;
    }
    const user = await User.findByPk(userId, {
      attributes: ["id", "password", "status"]
    });
    const valid = Boolean(
      user?.password &&
      user.status !== "disabled" &&
      (await bcrypt.compare(password, user.password))
    );
    res.status(200).json({ valid });
  }
);
