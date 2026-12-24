import { Router } from "express";
import {
  createDesignation,
  deleteDesignation,
  getAllDesignations,
  getDesignationByName,
  updateDesignation,
  bulkDeleteDesignations,
  bulkDuplicateDesignations,
  bulkCopyDesignations,
  bulkUpdateDesignations
} from "../controllers/designation.controller";
import { adminAuditTrail } from "../controllers/admin-audit.controller";
import API_ROUTES from "../utils/routes";
import {
  BulkCreateDto,
  BulkUpdateDto,
  IsValidParamsIdDto
} from "../dtos/common.dto";
import {
  CreateDesignationDto,
  UpdateDesignationDto
} from "../dtos/designation.dto";
import {
  validateDto,
  validateDtoArray
} from "../middlewares/validate-dto.middleware";
import { checkPermissions } from "../middlewares/permission.middleware";

const router = Router();

// ---------------------------------------------------------------------------------------- GET Requests ----------------------------------------------------------------------------------------

router.get(
  API_ROUTES.DESIGNATION,
  checkPermissions(["VIEW:DESIGNATION"]),
  getAllDesignations
);

router.get(
  API_ROUTES.DESIGNATION + API_ROUTES.PARAMS,
  checkPermissions(["VIEW:DESIGNATION"]),
  validateDto(IsValidParamsIdDto, "params"),
  getDesignationByName
);

router.get(
  API_ROUTES.DESIGNATION + API_ROUTES.PARAMS + API_ROUTES.AUDIT,
  checkPermissions(["VIEW:DESIGNATION"]),
  validateDto(IsValidParamsIdDto, "params"),
  adminAuditTrail("designation")
);

// ---------------------------------------------------------------------------------------- POST Requests ----------------------------------------------------------------------------------------

router.post(
  API_ROUTES.DESIGNATION,
  checkPermissions(["CREATE:DESIGNATION"]),
  createDesignation
);

router.post(
  API_ROUTES.DESIGNATION + API_ROUTES.BULK_DELETE,
  checkPermissions(["DELETE:DESIGNATION"]),
  bulkDeleteDesignations
);

router.post(
  API_ROUTES.DESIGNATION + API_ROUTES.BULK_DUPLICATE,
  checkPermissions(["CREATE:DESIGNATION"]),
  bulkDuplicateDesignations
);

router.post(
  API_ROUTES.DESIGNATION + API_ROUTES.BULK_COPY,
  checkPermissions(["CREATE:DESIGNATION"]),
  validateDto(BulkCreateDto),
  validateDtoArray(CreateDesignationDto, "records"),
  bulkCopyDesignations
);

// ---------------------------------------------------------------------------------------- PATCH Requests ----------------------------------------------------------------------------------------

// Registered BEFORE the single-record PARAMS patch below: both are one-segment PATCH
// routes ("/bulk-update" vs "/:id"), so PARAMS going first would match "/bulk-update" as id="bulk-update".
router.patch(
  API_ROUTES.DESIGNATION + API_ROUTES.BULK_UPDATE,
  checkPermissions(["UPDATE:DESIGNATION"]),
  validateDto(BulkUpdateDto),
  validateDtoArray(UpdateDesignationDto, "updates", "payload"),
  bulkUpdateDesignations
);

router.patch(
  API_ROUTES.DESIGNATION + API_ROUTES.PARAMS,
  checkPermissions(["UPDATE:DESIGNATION"]),
  validateDto(IsValidParamsIdDto, "params"),
  updateDesignation
);

// ---------------------------------------------------------------------------------------- DELETE Requests ----------------------------------------------------------------------------------------

router.delete(
  API_ROUTES.DESIGNATION + API_ROUTES.PARAMS,
  checkPermissions(["DELETE:DESIGNATION"]),
  validateDto(IsValidParamsIdDto, "params"),
  deleteDesignation
);

export default router;
