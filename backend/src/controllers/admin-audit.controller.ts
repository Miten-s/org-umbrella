import { Request, Response } from "express";
import asyncHandler from "../middlewares/error.middleware";
import { getPaginationOptions } from "../utils/pagination.util";
import {
  AdminAuditTarget,
  getAdminAudit
} from "../services/admin-audit.service";

/** GET {list}/:id/audit for one of the System IT Administration lists. */
export const adminAuditTrail = (target: AdminAuditTarget) =>
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    res
      .status(200)
      .json(
        await getAdminAudit(
          target,
          req.params.id as string,
          getPaginationOptions(req.query)
        )
      );
  });
