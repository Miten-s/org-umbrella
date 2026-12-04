import { Router, Request, Response } from "express";
import asyncHandler from "../middlewares/error.middleware";
import { authorize } from "../middlewares/authorize.middleware";
import {
  getUserContext,
  hasPermission
} from "../services/user-context.service";
import {
  approvalState,
  myPendingSignOffs,
  signRecord,
  WORKFLOW_TABLES,
  workflowTable
} from "../services/approval-workflow.service";

const router = Router();

const entityOf = (req: Request) =>
  WORKFLOW_TABLES[req.params.table as string]?.permissionEntity;

/** Everything waiting on the signed-in user (or their roles), across modules. */
router.get(
  "/mine",
  asyncHandler(async (req: Request, res: Response) => {
    const context = req.user?.id ? await getUserContext(req.user.id) : null;
    if (!context)
      return res
        .status(403)
        .json({ message: "You do not have access to LIMS." });
    const items = (await myPendingSignOffs(context.limsUserId)).filter((item) =>
      hasPermission(
        context,
        "VIEW",
        WORKFLOW_TABLES[item.table].permissionEntity
      )
    );
    res.status(200).json({ data: items });
  })
);

router.get(
  "/:table/:id",
  authorize(entityOf, "VIEW"),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await approvalState({
      table: workflowTable(req.params.table as string),
      recordId: req.params.id as string,
      limsUserId: req.access!.limsUserId
    });
    res.status(200).json({ data });
  })
);

/** Being named on the plan is what lets someone sign; VIEW on the module is the floor. */
router.post(
  "/:table/:id/sign",
  authorize(entityOf, "VIEW"),
  asyncHandler(async (req: Request, res: Response) => {
    const { action, comment, password } = req.body ?? {};
    if (action !== "approve" && action !== "reject")
      return res
        .status(400)
        .json({ message: 'action must be "approve" or "reject".' });
    const data = await signRecord({
      table: workflowTable(req.params.table as string),
      recordId: req.params.id as string,
      action,
      comment: typeof comment === "string" ? comment : null,
      password: typeof password === "string" ? password : null,
      limsUserId: req.access!.limsUserId,
      platformUserId: req.user!.id,
      actor: { id: req.user!.id, fullName: req.user?.fullName }
    });
    res.status(200).json({ data });
  })
);

export default router;
