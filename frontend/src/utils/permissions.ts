export const ADMIN_PERMISSIONS = {
  // Dashboard
  VIEW_DASHBOARD: "VIEW:DASHBOARD",

  // Permission Management
  CREATE_PERMISSION: "CREATE:PERMISSION",
  VIEW_PERMISSION: "VIEW:PERMISSION",
  UPDATE_PERMISSION: "UPDATE:PERMISSION",
  DELETE_PERMISSION: "DELETE:PERMISSION",

  // Role Management
  CREATE_ROLE: "CREATE:ROLE",
  VIEW_ROLE: "VIEW:ROLE",
  UPDATE_ROLE: "UPDATE:ROLE",
  DELETE_ROLE: "DELETE:ROLE",

  // User Management
  CREATE_USER: "CREATE:USER",
  VIEW_USER: "VIEW:USER",
  UPDATE_USER: "UPDATE:USER",
  DELETE_USER: "DELETE:USER",

  // Department Management
  CREATE_DEPARTMENT: "CREATE:DEPARTMENT",
  VIEW_DEPARTMENT: "VIEW:DEPARTMENT",
  UPDATE_DEPARTMENT: "UPDATE:DEPARTMENT",
  DELETE_DEPARTMENT: "DELETE:DEPARTMENT",

  // Designation Management
  CREATE_DESIGNATION: "CREATE:DESIGNATION",
  VIEW_DESIGNATION: "VIEW:DESIGNATION",
  UPDATE_DESIGNATION: "UPDATE:DESIGNATION",
  DELETE_DESIGNATION: "DELETE:DESIGNATION",

  // Location Management
  CREATE_LOCATION: "CREATE:LOCATION",
  VIEW_LOCATION: "VIEW:LOCATION",
  UPDATE_LOCATION: "UPDATE:LOCATION",
  DELETE_LOCATION: "DELETE:LOCATION",

  // Admin permissions
  OPERATE_ALL: "OPERATE:ALL"
};

export const GXP_PERMISSIONS = {
  CREATE_ROLE: "GXP:CREATE:ROLE",
  VIEW_ROLE: "GXP:VIEW:ROLE",
  UPDATE_ROLE: "GXP:UPDATE:ROLE",
  DELETE_ROLE: "GXP:DELETE:ROLE",

  CREATE_USER: "GXP:CREATE:USER",
  VIEW_USER: "GXP:VIEW:USER",
  UPDATE_USER: "GXP:UPDATE:USER",
  DELETE_USER: "GXP:DELETE:USER",

  CREATE_ASSIGNMENT_GROUP: "GXP:CREATE:ASSIGNMENT_GROUP",
  VIEW_ASSIGNMENT_GROUP: "GXP:VIEW:ASSIGNMENT_GROUP",
  UPDATE_ASSIGNMENT_GROUP: "GXP:UPDATE:ASSIGNMENT_GROUP",
  DELETE_ASSIGNMENT_GROUP: "GXP:DELETE:ASSIGNMENT_GROUP",

  CREATE_WORKFLOW: "GXP:CREATE:WORKFLOW",
  VIEW_WORKFLOW: "GXP:VIEW:WORKFLOW",
  UPDATE_WORKFLOW: "GXP:UPDATE:WORKFLOW",
  DELETE_WORKFLOW: "GXP:DELETE:WORKFLOW",

  CREATE_ENVIRONMENT: "GXP:CREATE:ENVIRONMENT",
  VIEW_ENVIRONMENT: "GXP:VIEW:ENVIRONMENT",
  UPDATE_ENVIRONMENT: "GXP:UPDATE:ENVIRONMENT",
  DELETE_ENVIRONMENT: "GXP:DELETE:ENVIRONMENT",

  // Values match gxp-service's actual entity codes (GXP_ENTITIES in
  // gxp-service/src/utils/permissions.ts) — the keys keep their old names since every
  // consumer references the key, not the string, but the codes themselves are named after
  // the real entities in backend/src/migrations/002-seed-reference-data.ts
  // (Application/ApplicationModule/Supplier), not the stale SOFTWARE*/SUPPLIERS vocabulary.
  CREATE_SUPPLIERS: "GXP:CREATE:SUPPLIER",
  VIEW_SUPPLIERS: "GXP:VIEW:SUPPLIER",
  UPDATE_SUPPLIERS: "GXP:UPDATE:SUPPLIER",
  DELETE_SUPPLIERS: "GXP:DELETE:SUPPLIER",

  CREATE_SOFTWARE_MODULES: "GXP:CREATE:APPLICATION_MODULE",
  VIEW_SOFTWARE_MODULES: "GXP:VIEW:APPLICATION_MODULE",
  UPDATE_SOFTWARE_MODULES: "GXP:UPDATE:APPLICATION_MODULE",
  DELETE_SOFTWARE_MODULES: "GXP:DELETE:APPLICATION_MODULE",

  CREATE_SOFTWARE: "GXP:CREATE:APPLICATION",
  VIEW_SOFTWARE: "GXP:VIEW:APPLICATION",
  UPDATE_SOFTWARE: "GXP:UPDATE:APPLICATION",
  DELETE_SOFTWARE: "GXP:DELETE:APPLICATION",

  CREATE_SERVICE_REQUEST: "GXP:CREATE:SERVICE_REQUEST",
  VIEW_SERVICE_REQUEST: "GXP:VIEW:SERVICE_REQUEST",
  UPDATE_SERVICE_REQUEST: "GXP:UPDATE:SERVICE_REQUEST",
  DELETE_SERVICE_REQUEST: "GXP:DELETE:SERVICE_REQUEST"
};

/** Any GXP Access permission (users/roles/assignment groups) — gates the GXP Access sidebar group. */
export const GXP_ACCESS_PERMISSIONS = Object.entries(GXP_PERMISSIONS)
  .filter(([key]) => /_(PERMISSION|ROLE|USER|ASSIGNMENT_GROUP)$/.test(key))
  .map(([, value]) => value);

/** GXP Service Request permissions — gates the GXP Execution sidebar group. */
export const GXP_EXECUTION_PERMISSIONS = Object.entries(GXP_PERMISSIONS)
  .filter(([key]) => /_SERVICE_REQUEST$/.test(key))
  .map(([, value]) => value);

/** Any GXP master-data permission — gates the GXP Setup sidebar group. */
export const GXP_SETUP_PERMISSIONS = Object.values(GXP_PERMISSIONS).filter(
  (permission) =>
    !GXP_ACCESS_PERMISSIONS.includes(permission) &&
    !GXP_EXECUTION_PERMISSIONS.includes(permission)
);

/**
 * LIMS permissions. Same `AREA:ACTION:ENTITY` shape as GXP so `hasPermission`
 * and the OPERATE:ALL wildcard work unchanged.
 */
export const LIMS_PERMISSIONS = {
  // Lab Access
  CREATE_USER: "LIMS:CREATE:USER",
  VIEW_USER: "LIMS:VIEW:USER",
  UPDATE_USER: "LIMS:UPDATE:USER",
  DELETE_USER: "LIMS:DELETE:USER",

  CREATE_ROLE: "LIMS:CREATE:ROLE",
  VIEW_ROLE: "LIMS:VIEW:ROLE",
  UPDATE_ROLE: "LIMS:UPDATE:ROLE",
  DELETE_ROLE: "LIMS:DELETE:ROLE",

  CREATE_ENTITY_TEMPLATE: "LIMS:CREATE:ENTITY_TEMPLATE",
  VIEW_ENTITY_TEMPLATE: "LIMS:VIEW:ENTITY_TEMPLATE",
  UPDATE_ENTITY_TEMPLATE: "LIMS:UPDATE:ENTITY_TEMPLATE",
  DELETE_ENTITY_TEMPLATE: "LIMS:DELETE:ENTITY_TEMPLATE",

  CREATE_GROUP: "LIMS:CREATE:GROUP",
  VIEW_GROUP: "LIMS:VIEW:GROUP",
  UPDATE_GROUP: "LIMS:UPDATE:GROUP",
  DELETE_GROUP: "LIMS:DELETE:GROUP",

  // Lab Setup — master data
  CREATE_PROJECT: "LIMS:CREATE:PROJECT",
  VIEW_PROJECT: "LIMS:VIEW:PROJECT",
  UPDATE_PROJECT: "LIMS:UPDATE:PROJECT",
  DELETE_PROJECT: "LIMS:DELETE:PROJECT",

  CREATE_STUDY: "LIMS:CREATE:STUDY",
  VIEW_STUDY: "LIMS:VIEW:STUDY",
  UPDATE_STUDY: "LIMS:UPDATE:STUDY",
  DELETE_STUDY: "LIMS:DELETE:STUDY",

  CREATE_SUPPLIER: "LIMS:CREATE:SUPPLIER",
  VIEW_SUPPLIER: "LIMS:VIEW:SUPPLIER",
  UPDATE_SUPPLIER: "LIMS:UPDATE:SUPPLIER",
  DELETE_SUPPLIER: "LIMS:DELETE:SUPPLIER",

  CREATE_CUSTOMER: "LIMS:CREATE:CUSTOMER",
  VIEW_CUSTOMER: "LIMS:VIEW:CUSTOMER",
  UPDATE_CUSTOMER: "LIMS:UPDATE:CUSTOMER",
  DELETE_CUSTOMER: "LIMS:DELETE:CUSTOMER",

  CREATE_LOCATION: "LIMS:CREATE:LOCATION",
  VIEW_LOCATION: "LIMS:VIEW:LOCATION",
  UPDATE_LOCATION: "LIMS:UPDATE:LOCATION",
  DELETE_LOCATION: "LIMS:DELETE:LOCATION",

  CREATE_STOCK: "LIMS:CREATE:STOCK",
  VIEW_STOCK: "LIMS:VIEW:STOCK",
  UPDATE_STOCK: "LIMS:UPDATE:STOCK",
  DELETE_STOCK: "LIMS:DELETE:STOCK",

  CREATE_PARAMETER: "LIMS:CREATE:PARAMETER",
  VIEW_PARAMETER: "LIMS:VIEW:PARAMETER",
  UPDATE_PARAMETER: "LIMS:UPDATE:PARAMETER",
  DELETE_PARAMETER: "LIMS:DELETE:PARAMETER",

  CREATE_STOCK_BATCH: "LIMS:CREATE:STOCK_BATCH",
  VIEW_STOCK_BATCH: "LIMS:VIEW:STOCK_BATCH",
  UPDATE_STOCK_BATCH: "LIMS:UPDATE:STOCK_BATCH",
  DELETE_STOCK_BATCH: "LIMS:DELETE:STOCK_BATCH",

  CREATE_ALIQUOT: "LIMS:CREATE:ALIQUOT",
  VIEW_ALIQUOT: "LIMS:VIEW:ALIQUOT",
  UPDATE_ALIQUOT: "LIMS:UPDATE:ALIQUOT",
  DELETE_ALIQUOT: "LIMS:DELETE:ALIQUOT",

  CREATE_INSTRUMENT: "LIMS:CREATE:INSTRUMENT",
  VIEW_INSTRUMENT: "LIMS:VIEW:INSTRUMENT",
  UPDATE_INSTRUMENT: "LIMS:UPDATE:INSTRUMENT",
  DELETE_INSTRUMENT: "LIMS:DELETE:INSTRUMENT",

  CREATE_INSTRUMENT_PART: "LIMS:CREATE:INSTRUMENT_PART",
  VIEW_INSTRUMENT_PART: "LIMS:VIEW:INSTRUMENT_PART",
  UPDATE_INSTRUMENT_PART: "LIMS:UPDATE:INSTRUMENT_PART",
  DELETE_INSTRUMENT_PART: "LIMS:DELETE:INSTRUMENT_PART",

  CREATE_CALIBRATION: "LIMS:CREATE:CALIBRATION",
  VIEW_CALIBRATION: "LIMS:VIEW:CALIBRATION",
  UPDATE_CALIBRATION: "LIMS:UPDATE:CALIBRATION",
  DELETE_CALIBRATION: "LIMS:DELETE:CALIBRATION",

  CREATE_INSPECTION_PLAN: "LIMS:CREATE:INSPECTION_PLAN",
  VIEW_INSPECTION_PLAN: "LIMS:VIEW:INSPECTION_PLAN",
  UPDATE_INSPECTION_PLAN: "LIMS:UPDATE:INSPECTION_PLAN",
  DELETE_INSPECTION_PLAN: "LIMS:DELETE:INSPECTION_PLAN",

  CREATE_ANALYSIS: "LIMS:CREATE:ANALYSIS",
  VIEW_ANALYSIS: "LIMS:VIEW:ANALYSIS",
  UPDATE_ANALYSIS: "LIMS:UPDATE:ANALYSIS",
  DELETE_ANALYSIS: "LIMS:DELETE:ANALYSIS",

  CREATE_TEST_GROUP: "LIMS:CREATE:TEST_GROUP",
  VIEW_TEST_GROUP: "LIMS:VIEW:TEST_GROUP",
  UPDATE_TEST_GROUP: "LIMS:UPDATE:TEST_GROUP",
  DELETE_TEST_GROUP: "LIMS:DELETE:TEST_GROUP",

  CREATE_SPECIFICATION: "LIMS:CREATE:SPECIFICATION",
  VIEW_SPECIFICATION: "LIMS:VIEW:SPECIFICATION",
  UPDATE_SPECIFICATION: "LIMS:UPDATE:SPECIFICATION",
  DELETE_SPECIFICATION: "LIMS:DELETE:SPECIFICATION",

  CREATE_SAMPLE_TEMPLATE: "LIMS:CREATE:SAMPLE_TEMPLATE",
  VIEW_SAMPLE_TEMPLATE: "LIMS:VIEW:SAMPLE_TEMPLATE",
  UPDATE_SAMPLE_TEMPLATE: "LIMS:UPDATE:SAMPLE_TEMPLATE",
  DELETE_SAMPLE_TEMPLATE: "LIMS:DELETE:SAMPLE_TEMPLATE",

  // C. Lab Executions
  CREATE_BATCH: "LIMS:CREATE:BATCH",
  VIEW_BATCH: "LIMS:VIEW:BATCH",
  UPDATE_BATCH: "LIMS:UPDATE:BATCH",
  DELETE_BATCH: "LIMS:DELETE:BATCH",

  CREATE_LOT: "LIMS:CREATE:LOT",
  VIEW_LOT: "LIMS:VIEW:LOT",
  UPDATE_LOT: "LIMS:UPDATE:LOT",
  DELETE_LOT: "LIMS:DELETE:LOT",

  CREATE_SAMPLE: "LIMS:CREATE:SAMPLE",
  VIEW_SAMPLE: "LIMS:VIEW:SAMPLE",
  UPDATE_SAMPLE: "LIMS:UPDATE:SAMPLE",
  DELETE_SAMPLE: "LIMS:DELETE:SAMPLE",

  CREATE_TEST: "LIMS:CREATE:TEST",
  VIEW_TEST: "LIMS:VIEW:TEST",
  UPDATE_TEST: "LIMS:UPDATE:TEST",
  DELETE_TEST: "LIMS:DELETE:TEST",

  CREATE_RESULT: "LIMS:CREATE:RESULT",
  VIEW_RESULT: "LIMS:VIEW:RESULT",
  UPDATE_RESULT: "LIMS:UPDATE:RESULT",
  DELETE_RESULT: "LIMS:DELETE:RESULT",

  CREATE_SCHEDULER: "LIMS:CREATE:SCHEDULER",
  VIEW_SCHEDULER: "LIMS:VIEW:SCHEDULER",
  UPDATE_SCHEDULER: "LIMS:UPDATE:SCHEDULER",
  DELETE_SCHEDULER: "LIMS:DELETE:SCHEDULER",

  CREATE_PHRASE: "LIMS:CREATE:PHRASE",
  VIEW_PHRASE: "LIMS:VIEW:PHRASE",
  UPDATE_PHRASE: "LIMS:UPDATE:PHRASE",
  DELETE_PHRASE: "LIMS:DELETE:PHRASE"
};

/** Any LIMS Lab Access permission — gates the Lab Access sidebar group. */
export const LIMS_ACCESS_PERMISSIONS = [
  LIMS_PERMISSIONS.CREATE_USER,
  LIMS_PERMISSIONS.VIEW_USER,
  LIMS_PERMISSIONS.UPDATE_USER,
  LIMS_PERMISSIONS.DELETE_USER,
  LIMS_PERMISSIONS.CREATE_ROLE,
  LIMS_PERMISSIONS.VIEW_ROLE,
  LIMS_PERMISSIONS.UPDATE_ROLE,
  LIMS_PERMISSIONS.DELETE_ROLE,
  LIMS_PERMISSIONS.CREATE_GROUP,
  LIMS_PERMISSIONS.VIEW_GROUP,
  LIMS_PERMISSIONS.UPDATE_GROUP,
  LIMS_PERMISSIONS.DELETE_GROUP
];

/** The entity a LIMS permission acts on: `VIEW_STOCK_BATCH` -> `STOCK_BATCH`. */
const limsEntityOf = (key: string) =>
  /^(?:CREATE|VIEW|UPDATE|DELETE)_(.+)$/.exec(key)?.[1];

/**
 * The permissions for a set of LIMS entities, gating one header menu.
 *
 * Matching is on the WHOLE entity name, not a suffix: a suffix test lets
 * `STOCK_BATCH` be caught by `BATCH` and `SAMPLE_TEMPLATE` by `SAMPLE`, which
 * files a Material Management entity under Lab Executions and hides its link
 * from anyone holding only that permission.
 */
const limsPermissionsFor = (entities: readonly string[]) =>
  Object.entries(LIMS_PERMISSIONS)
    .filter(([key]) => {
      const entity = limsEntityOf(key);
      return entity !== undefined && entities.includes(entity);
    })
    .map(([, value]) => value);

/** Lab Execution permissions — gates the Lab Executions header menu. */
export const LIMS_EXECUTION_PERMISSIONS = limsPermissionsFor([
  "BATCH",
  "LOT",
  "SAMPLE",
  "TEST",
  "RESULT",
  "SCHEDULER"
]);

/** Master Data — the reference data every other LIMS dropdown reads from. */
export const LIMS_MASTER_DATA_PERMISSIONS = limsPermissionsFor([
  "PHRASE",
  "PROJECT",
  "STUDY",
  "CUSTOMER",
  "PARAMETER",
  "LOCATION"
]);

/** Instrument Management — equipment, its parts, and its calibration schedule. */
export const LIMS_INSTRUMENT_PERMISSIONS = limsPermissionsFor([
  "INSTRUMENT",
  "INSTRUMENT_PART",
  "CALIBRATION"
]);

/** Material Management — what is held in the lab and who supplies it. */
export const LIMS_MATERIAL_PERMISSIONS = limsPermissionsFor([
  "STOCK",
  "STOCK_BATCH",
  "ALIQUOT",
  "SUPPLIER"
]);

/** Lab Setup — the methods and templates work is run against. */
export const LIMS_SETUP_PERMISSIONS = limsPermissionsFor([
  "ANALYSIS",
  "TEST_GROUP",
  "SAMPLE_TEMPLATE",
  "ENTITY_TEMPLATE",
  "INSPECTION_PLAN",
  "SPECIFICATION"
]);

/** Approvals — the sign-off queues, all driven by the inspection plan. */
export const LIMS_APPROVAL_PERMISSIONS = limsPermissionsFor([
  "INSPECTION_PLAN"
]);

// Matches the Built_In roles' actual seeded `name` (backend/src/migrations/002-seed-reference-data.ts)
// — these are compared against `role.name` in hasRole/hasAnyRole, so the strings must match exactly.
// Super Admin should be checked via OPERATE:ALL (isSuperAdmin below), not by role name — the
// name is not what grants the bypass, the permission is.
export const ROLES = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  USER: "User"
};

const getRoles = (user?: AuthenticatedUser | null): UserRole[] => {
  if (!user || !user.roles) return [];

  return user.roles;
};

const getPermissions = (user?: AuthenticatedUser | null): string[] =>
  getRoles(user)
    .flatMap((role) => role.permissions ?? [])
    .map((permission) => permission.name);

export const hasPermission = (
  user: AuthenticatedUser | null | undefined,
  permission: string
): boolean => {
  const permissions = getPermissions(user);
  return (
    permissions?.includes(permission) ||
    permissions?.includes(ADMIN_PERMISSIONS.OPERATE_ALL)
  );
};

export const hasRole = (
  user: AuthenticatedUser | null | undefined,
  role: string
): boolean => {
  const userRoles = getRoles(user).map((role) => role.name);
  return userRoles.includes(role);
};

export const hasAnyRole = (
  user: AuthenticatedUser | null | undefined,
  roles: string[]
): boolean => {
  const userRoles = getRoles(user).map((role) => role.name);
  return roles.some((role) => userRoles.includes(role));
};

export const hasAnyPermission = (
  user: AuthenticatedUser | null | undefined,
  permissions: string[]
): boolean => {
  const userPermissions = getPermissions(user);
  const hasPermission = permissions.some(
    (permission) =>
      userPermissions?.includes(permission) ||
      userPermissions?.includes(ADMIN_PERMISSIONS.OPERATE_ALL)
  );
  return hasPermission;
};

export const getUserPermissions = (
  user: AuthenticatedUser | null | undefined
): string[] => {
  return getPermissions(user);
};

export const getUserRoles = (
  user: AuthenticatedUser | null | undefined
): string[] => {
  return getRoles(user).map((role) => role.name);
};
import type { AuthenticatedUser, UserRole } from "@/types/common.types";
