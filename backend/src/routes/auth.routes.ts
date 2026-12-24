import { Router } from "express";
import { login, logout } from "../controllers/auth.controller";
import API_ROUTES from "../utils/routes";
import {
  createUser,
  deleteUser,
  getUserById,
  getUserDetail,
  getUsers,
  updateUser,
  bulkCopyUsers,
  bulkDeleteUsers,
  bulkRestoreUsers,
  bulkUpdateUsers
} from "../controllers/user.controller";
import { checkPermissions } from "../middlewares/permission.middleware";
import { authenticate } from "../middlewares/auth.middleware";
import {
  validateDto,
  validateDtoArray
} from "../middlewares/validate-dto.middleware";
import { CreateUserDTO, UpdateUserDto } from "../dtos/user.dto";
import { adminAuditTrail } from "../controllers/admin-audit.controller";
import {
  BulkCreateDto,
  BulkUpdateDto,
  IsValidParamsIdDto
} from "../dtos/common.dto";
import { upload } from "../middlewares/multer.middleware";
import { signInRateLimiter } from "../middlewares/rate-limit.middleware";

const router: Router = Router();

// ---------------------------------------------------------------------------------------- GET Requests ----------------------------------------------------------------------------------------

// Define a GET route for getting user detail.
router.get(API_ROUTES.AUTH + API_ROUTES.ME, authenticate, getUserDetail);

// Define a GET route for getting users.
router.get(
  API_ROUTES.AUTH + API_ROUTES.USER,
  authenticate,
  checkPermissions(["VIEW:USER"]),
  getUsers
);

// Fetch any user by id — used by the bulk Edit/View review steppers.
router.get(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.PARAMS,
  authenticate,
  checkPermissions(["VIEW:USER"]),
  validateDto(IsValidParamsIdDto, "params"),
  getUserById
);

router.get(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.PARAMS + API_ROUTES.AUDIT,
  authenticate,
  checkPermissions(["VIEW:USER"]),
  validateDto(IsValidParamsIdDto, "params"),
  adminAuditTrail("user")
);

// Define a GET route for user logout.
router.post(API_ROUTES.AUTH + API_ROUTES.LOGOUT, logout);

// ---------------------------------------------------------------------------------------- POST Requests ----------------------------------------------------------------------------------------

// Define a POST route for user login using the LOGIN route from API_ROUTES.
router.post(API_ROUTES.AUTH + API_ROUTES.LOGIN, signInRateLimiter, login);

// Define a POST route for add users.
router.post(
  API_ROUTES.AUTH + API_ROUTES.USER,
  authenticate,
  checkPermissions(["CREATE:USER"]),
  upload.single("signature"),
  validateDto(CreateUserDTO),
  createUser
);

// The Copy flow: every reviewed copy, saved together.
router.post(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.BULK_COPY,
  authenticate,
  checkPermissions(["CREATE:USER"]),
  validateDto(BulkCreateDto),
  validateDtoArray(CreateUserDTO, "records"),
  bulkCopyUsers
);

router.post(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.BULK_RESTORE,
  authenticate,
  checkPermissions(["UPDATE:USER"]),
  bulkRestoreUsers
);

// Define a POST route for bulk deleting users.
router.post(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.BULK_DELETE,
  authenticate,
  checkPermissions(["DELETE:USER"]),
  bulkDeleteUsers
);

// ---------------------------------------------------------------------------------------- PATCH Requests ----------------------------------------------------------------------------------------

// Registered BEFORE the single-record PARAMS patch below: both are one-segment PATCH
// routes ("/bulk-update" vs "/:id"), so PARAMS going first would match "/bulk-update" as id="bulk-update".
router.patch(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.BULK_UPDATE,
  authenticate,
  checkPermissions(["UPDATE:USER"]),
  validateDto(BulkUpdateDto),
  // whitelist:true strips anything not declared on UpdateUserDto (password, userType, …)
  // before it ever reaches the service — bulk-update must not become a credential-reset path.
  validateDtoArray(UpdateUserDto, "updates", "payload", { whitelist: true }),
  bulkUpdateUsers
);

// Define a PATCH route for add users.
router.patch(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.PARAMS,
  authenticate,
  checkPermissions(["UPDATE:USER"]),
  upload.single("signature"),
  updateUser
);

// ---------------------------------------------------------------------------------------- DELETE Requests ----------------------------------------------------------------------------------------

// Define a DELETE route for add users.
router.delete(
  API_ROUTES.AUTH + API_ROUTES.USER + API_ROUTES.PARAMS,
  authenticate,
  checkPermissions(["DELETE:USER"]),
  deleteUser
);

export default router;
