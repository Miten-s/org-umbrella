import { Request, Response } from "express";
import userService from "../services/user.service";
import { CUSTOM_MESSAGES } from "../utils/common.util";
import asyncHandler from "../middlewares/error.middleware";
import { IUser } from "../models/user.model";
import { getListFilters, getPaginationOptions } from "../utils/pagination.util";

export const getUsers = async (req: Request, res: Response): Promise<void> => {
  const paginationOptions = getPaginationOptions(req.query);
  const filters = getListFilters(req.query, ["status"]);
  const result = await userService.getUsers(
    paginationOptions,
    req?.user,
    filters
  );
  res.status(200).json(result);
};

export const getUserDetail = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const userId = (req.user as IUser)?.id;
    if (!userId) {
      res.status(401).json({ error: "Invalid token" });
      return;
    }
    const user = await userService.getUserDetail(String(userId));
    res.status(200).json({ user });
  }
);

// Fetches any user by id (not just the caller's own) — used by the bulk Edit/View
// review steppers. Distinct from getUserDetail above, which only ever reads req.user.
export const getUserById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const user = await userService.getUserDetail(req.params.id as string, true);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.status(200).json({ user });
  }
);

export const createUser = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await userService.createUser(req);
    res.status(201).json({
      message: CUSTOM_MESSAGES.ENTITY_CREATED.replace("{{ entity }}", "User")
    });
  }
);

export const updateUser = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await userService.updateUser(req);
    res.status(201).json({
      message: CUSTOM_MESSAGES.ENTITY_UPDATED.replace("{{ entity }}", "User")
    });
  }
);

const requestedIds = (req: Request, res: Response): string[] | null => {
  const { ids } = req.body ?? {};
  if (Array.isArray(ids) && ids.length) return ids;
  res.status(400).json({ message: "An array of ids is required" });
  return null;
};

export const deleteUser = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await userService.setUsersRemoved(
      [req.params.id as string],
      true,
      (req.user as IUser)?.id
    );
    res.status(201).json({ message: "User removed successfully" });
  }
);

export const bulkDeleteUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const ids = requestedIds(req, res);
    if (!ids) return;
    const result = await userService.setUsersRemoved(
      ids,
      true,
      (req.user as IUser)?.id
    );
    res.status(200).json({ message: "Users removed", result });
  }
);

export const bulkRestoreUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const ids = requestedIds(req, res);
    if (!ids) return;
    const result = await userService.setUsersRemoved(ids, false);
    res.status(200).json({ message: "Users restored", result });
  }
);

export const bulkCopyUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const results = await userService.bulkCopyUsers(
      req.body.records,
      req.user as IUser
    );
    res.status(201).json({
      message: `${results.length} record(s) copied`,
      count: results.length,
      results
    });
  }
);

export const bulkUpdateUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { updates } = req.body;
    const results = await userService.bulkUpdateUsers(updates, req.user);
    res.status(200).json({
      message: `${results.length} record(s) updated`,
      count: results.length,
      results
    });
  }
);
