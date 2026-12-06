import { lazy } from "react";
import { Navigate } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import Login from "@/components/sign-in/Login";
import { PageUrl } from "@/types/utils.types";
import {
  ADMIN_PERMISSIONS,
  GXP_PERMISSIONS,
  LIMS_PERMISSIONS
} from "@/utils/permissions";
import type { AppRoute } from "./types";

// Dashboard & Access Management
const Home = lazy(() => import("../pages/home"));
const Dashboard = lazy(() => import("../pages/dashboard"));
const ServiceDashboard = lazy(() => import("../pages/service-dashboard"));
const RolesAndPermissions = lazy(
  () => import("../pages/access-management/roles-and-permissions")
);

// My Space
const ProfileInfo = lazy(() => import("../pages/my-space/profile-info"));

// System IT Admin
const SysUsers = lazy(() => import("../pages/system-it-admin/users"));
const SysDepartments = lazy(
  () => import("../pages/system-it-admin/departments")
);
const SysDesignations = lazy(
  () => import("../pages/system-it-admin/designations")
);
const SysLocations = lazy(() => import("../pages/system-it-admin/locations"));

// Company
const CompanyManagement = lazy(() => import("../pages/company-management"));

const LIMSLocationsPage = lazy(() => import("../pages/lims/locations"));
const LIMSGroupsPage = lazy(() => import("../pages/lims/groups"));
const LIMSParametersPage = lazy(() => import("../pages/lims/parameters"));
const LIMSPhrasesPage = lazy(() => import("../pages/lims/phrases"));
const LIMSSuppliersPage = lazy(() => import("../pages/lims/suppliers"));
const LIMSCustomersPage = lazy(() => import("../pages/lims/customers"));
const LIMSProjectsPage = lazy(() => import("../pages/lims/projects"));
const LIMSStudiesPage = lazy(() => import("../pages/lims/studies"));
const LIMSRolesPage = lazy(() => import("../pages/lims/roles"));
const LIMSTestGroupsPage = lazy(() => import("../pages/lims/test-groups"));
const LIMSEntityTemplatesPage = lazy(
  () => import("../pages/lims/entity-templates")
);
const LIMSEntityTemplateWorkspacePage = lazy(
  () => import("../pages/lims/entity-templates/LimsEntityTemplateWorkspacePage")
);
const LIMSSampleTemplatesPage = lazy(
  () => import("../pages/lims/sample-templates")
);
const LIMSSampleTemplateWorkspacePage = lazy(
  () => import("../pages/lims/sample-templates/LimsSampleTemplateWorkspacePage")
);
const LIMSInstrumentPartsPage = lazy(
  () => import("../pages/lims/instrument-parts")
);
const LIMSInstrumentsPage = lazy(() => import("../pages/lims/instruments"));
const LIMSCalibrationsPage = lazy(() => import("../pages/lims/calibrations"));
const LIMSUsersLimsPage = lazy(() => import("../pages/lims/users"));
const LIMSStocksPage = lazy(() => import("../pages/lims/stocks"));
const LIMSStockBatchesPage = lazy(() => import("../pages/lims/stock-batches"));
const LIMSAliquotsPage = lazy(() => import("../pages/lims/aliquots"));
const LIMSInspectionPlansPage = lazy(
  () => import("../pages/lims/inspection-plans")
);
const LIMSAnalysesPage = lazy(() => import("../pages/lims/analyses"));
const LIMSPhraseWorkspacePage = lazy(
  () => import("../pages/lims/phrases/LimsPhraseWorkspacePage")
);
const LIMSInspectionPlanWorkspacePage = lazy(
  () => import("../pages/lims/inspection-plans/LimsInspectionPlanWorkspacePage")
);
const LIMSInstrumentWorkspacePage = lazy(
  () => import("../pages/lims/instruments/LimsInstrumentWorkspacePage")
);
const LIMSInstrumentPartWorkspacePage = lazy(
  () => import("../pages/lims/instrument-parts/LimsInstrumentPartWorkspacePage")
);
const LIMSStockWorkspacePage = lazy(
  () => import("../pages/lims/stocks/LimsStockWorkspacePage")
);
const LIMSStockBatchWorkspacePage = lazy(
  () => import("../pages/lims/stock-batches/LimsStockBatchWorkspacePage")
);
const LIMSAliquotWorkspacePage = lazy(
  () => import("../pages/lims/aliquots/LimsAliquotWorkspacePage")
);
const LIMSTestGroupWorkspacePage = lazy(
  () => import("../pages/lims/test-groups/LimsTestGroupWorkspacePage")
);
const LIMSTestWorkspacePage = lazy(
  () => import("../pages/lims/tests/LimsTestWorkspacePage")
);
const LIMSSpecificationWorkspacePage = lazy(
  () => import("../pages/lims/specifications/LimsSpecificationWorkspacePage")
);
const LIMSAnalysisWorkspacePage = lazy(
  () => import("../pages/lims/analyses/LimsAnalysisWorkspacePage")
);
const LIMSSpecificationsPage = lazy(
  () => import("../pages/lims/specifications")
);
const LIMSBatchesPage = lazy(() => import("../pages/lims/batches"));
const LIMSLotsPage = lazy(() => import("../pages/lims/lots"));
const LIMSSamplesPage = lazy(() => import("../pages/lims/samples"));
const LIMSSamplesBulkPage = lazy(
  () => import("../pages/lims/samples/LimsSampleBulkPage")
);
const LIMSSampleWorkspacePage = lazy(
  () => import("../pages/lims/samples/LimsSampleWorkspacePage")
);
const LIMSSampleViewPage = lazy(
  () => import("../pages/lims/samples/LimsSampleViewPage")
);
const LIMSMyApprovalsPage = lazy(
  () => import("../pages/lims/approvals/MyApprovalsPage")
);
const LIMSPersonalApprovalsPage = lazy(
  () => import("../pages/lims/approvals/PersonalApprovalsPage")
);
const LIMSGroupApprovalsPage = lazy(
  () => import("../pages/lims/approvals/GroupApprovalsPage")
);
const LIMSInProgressApprovalsPage = lazy(
  () => import("../pages/lims/approvals/InProgressApprovalsPage")
);
const LIMSAllApprovalsPage = lazy(
  () => import("../pages/lims/approvals/AllApprovalsPage")
);
const LIMSTestsPage = lazy(() => import("../pages/lims/tests"));
const LIMSResultsPage = lazy(() => import("../pages/lims/results"));
const LIMSSchedulersPage = lazy(() => import("../pages/lims/schedulers"));

// GXP Service
const GXPUsersPage = lazy(() => import("../pages/gxp-service/users"));
const GXPRolesAndPermissionsPage = lazy(
  () => import("../pages/gxp-service/roles-and-permissions")
);
const GXPWorkflowsPage = lazy(() => import("../pages/gxp-service/workflows"));
const GXPAssignmentGroupsPage = lazy(
  () => import("../pages/gxp-service/assignment-groups")
);
const GXPEnvironmentsPage = lazy(
  () => import("../pages/gxp-service/environments")
);
const GXPSuppliersPage = lazy(() => import("../pages/gxp-service/suppliers"));
const GXPApplicationSoftwareModulePage = lazy(
  () => import("../pages/gxp-service/application-software-module")
);
const GXPAddNewApplicationPage = lazy(
  () => import("../pages/gxp-service/add-new-application")
);
const GXPCreateNewServiceRequestPage = lazy(
  () => import("../pages/gxp-service/create-new-service-request")
);

const LIMS_ROUTES: [
  url: (typeof PageUrl)[string],
  permission: string,
  element: AppRoute["element"]
][] = [
  // Lab Access
  [PageUrl.LIMSUsers, LIMS_PERMISSIONS.VIEW_USER, <LIMSUsersLimsPage />],
  [PageUrl.LIMSRoles, LIMS_PERMISSIONS.VIEW_ROLE, <LIMSRolesPage />],
  [PageUrl.LIMSGroups, LIMS_PERMISSIONS.VIEW_GROUP, <LIMSGroupsPage />],
  // Lab Setup
  [PageUrl.LIMSProjects, LIMS_PERMISSIONS.VIEW_PROJECT, <LIMSProjectsPage />],
  [PageUrl.LIMSStudies, LIMS_PERMISSIONS.VIEW_STUDY, <LIMSStudiesPage />],
  [
    PageUrl.LIMSSuppliers,
    LIMS_PERMISSIONS.VIEW_SUPPLIER,
    <LIMSSuppliersPage />
  ],
  [
    PageUrl.LIMSCustomers,
    LIMS_PERMISSIONS.VIEW_CUSTOMER,
    <LIMSCustomersPage />
  ],
  [
    PageUrl.LIMSLocations,
    LIMS_PERMISSIONS.VIEW_LOCATION,
    <LIMSLocationsPage />
  ],
  [PageUrl.LIMSStocks, LIMS_PERMISSIONS.VIEW_STOCK, <LIMSStocksPage />],
  [
    PageUrl.LIMSStocksWorkspace,
    LIMS_PERMISSIONS.VIEW_STOCK,
    <LIMSStockWorkspacePage />
  ],
  [
    PageUrl.LIMSParameters,
    LIMS_PERMISSIONS.VIEW_PARAMETER,
    <LIMSParametersPage />
  ],
  [
    PageUrl.LIMSStockBatches,
    LIMS_PERMISSIONS.VIEW_STOCK_BATCH,
    <LIMSStockBatchesPage />
  ],
  [
    PageUrl.LIMSStockBatchesWorkspace,
    LIMS_PERMISSIONS.VIEW_STOCK_BATCH,
    <LIMSStockBatchWorkspacePage />
  ],
  [PageUrl.LIMSAliquots, LIMS_PERMISSIONS.VIEW_ALIQUOT, <LIMSAliquotsPage />],
  [
    PageUrl.LIMSAliquotsWorkspace,
    LIMS_PERMISSIONS.VIEW_ALIQUOT,
    <LIMSAliquotWorkspacePage />
  ],
  [
    PageUrl.LIMSInstruments,
    LIMS_PERMISSIONS.VIEW_INSTRUMENT,
    <LIMSInstrumentsPage />
  ],
  [
    PageUrl.LIMSInstrumentsWorkspace,
    LIMS_PERMISSIONS.VIEW_INSTRUMENT,
    <LIMSInstrumentWorkspacePage />
  ],
  [
    PageUrl.LIMSInstrumentParts,
    LIMS_PERMISSIONS.VIEW_INSTRUMENT_PART,
    <LIMSInstrumentPartsPage />
  ],
  [
    PageUrl.LIMSInstrumentPartsWorkspace,
    LIMS_PERMISSIONS.VIEW_INSTRUMENT_PART,
    <LIMSInstrumentPartWorkspacePage />
  ],
  [
    PageUrl.LIMSCalibrations,
    LIMS_PERMISSIONS.VIEW_CALIBRATION,
    <LIMSCalibrationsPage />
  ],
  [
    PageUrl.LIMSInspectionPlans,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSInspectionPlansPage />
  ],
  [
    PageUrl.LIMSInspectionPlansWorkspace,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSInspectionPlanWorkspacePage />
  ],
  [PageUrl.LIMSAnalyses, LIMS_PERMISSIONS.VIEW_ANALYSIS, <LIMSAnalysesPage />],
  [
    PageUrl.LIMSAnalysisWorkspace,
    LIMS_PERMISSIONS.VIEW_ANALYSIS,
    <LIMSAnalysisWorkspacePage />
  ],
  [
    PageUrl.LIMSTestGroups,
    LIMS_PERMISSIONS.VIEW_TEST_GROUP,
    <LIMSTestGroupsPage />
  ],
  [
    PageUrl.LIMSTestGroupsWorkspace,
    LIMS_PERMISSIONS.VIEW_TEST_GROUP,
    <LIMSTestGroupWorkspacePage />
  ],
  [
    PageUrl.LIMSSpecifications,
    LIMS_PERMISSIONS.VIEW_SPECIFICATION,
    <LIMSSpecificationsPage />
  ],
  [
    PageUrl.LIMSSpecificationWorkspace,
    LIMS_PERMISSIONS.VIEW_SPECIFICATION,
    <LIMSSpecificationWorkspacePage />
  ],
  [
    PageUrl.LIMSSampleTemplates,
    LIMS_PERMISSIONS.VIEW_SAMPLE_TEMPLATE,
    <LIMSSampleTemplatesPage />
  ],
  [
    PageUrl.LIMSSampleTemplateWorkspace,
    LIMS_PERMISSIONS.VIEW_SAMPLE_TEMPLATE,
    <LIMSSampleTemplateWorkspacePage />
  ],
  [
    PageUrl.LIMSEntityTemplates,
    LIMS_PERMISSIONS.VIEW_ENTITY_TEMPLATE,
    <LIMSEntityTemplatesPage />
  ],
  [
    PageUrl.LIMSEntityTemplateWorkspace,
    LIMS_PERMISSIONS.VIEW_ENTITY_TEMPLATE,
    <LIMSEntityTemplateWorkspacePage />
  ],
  [PageUrl.LIMSBatches, LIMS_PERMISSIONS.VIEW_BATCH, <LIMSBatchesPage />],
  [PageUrl.LIMSLots, LIMS_PERMISSIONS.VIEW_LOT, <LIMSLotsPage />],
  [PageUrl.LIMSSamples, LIMS_PERMISSIONS.VIEW_SAMPLE, <LIMSSamplesPage />],
  [
    PageUrl.LIMSSamplesBulk,
    LIMS_PERMISSIONS.VIEW_SAMPLE,
    <LIMSSamplesBulkPage />
  ],
  [
    PageUrl.LIMSSampleWorkspace,
    LIMS_PERMISSIONS.VIEW_SAMPLE,
    <LIMSSampleWorkspacePage />
  ],
  [
    PageUrl.LIMSSampleView,
    LIMS_PERMISSIONS.VIEW_SAMPLE,
    <LIMSSampleViewPage />
  ],
  [
    PageUrl.LIMSMyApprovals,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSMyApprovalsPage />
  ],
  [
    PageUrl.LIMSPersonalApprovals,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSPersonalApprovalsPage />
  ],
  [
    PageUrl.LIMSGroupApprovals,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSGroupApprovalsPage />
  ],
  [
    PageUrl.LIMSInProgressApprovals,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSInProgressApprovalsPage />
  ],
  [
    PageUrl.LIMSAllApprovals,
    LIMS_PERMISSIONS.VIEW_INSPECTION_PLAN,
    <LIMSAllApprovalsPage />
  ],
  [PageUrl.LIMSTests, LIMS_PERMISSIONS.VIEW_TEST, <LIMSTestsPage />],
  [
    PageUrl.LIMSTestsWorkspace,
    LIMS_PERMISSIONS.VIEW_TEST,
    <LIMSTestWorkspacePage />
  ],
  [PageUrl.LIMSResults, LIMS_PERMISSIONS.VIEW_RESULT, <LIMSResultsPage />],
  [
    PageUrl.LIMSSchedulers,
    LIMS_PERMISSIONS.VIEW_SCHEDULER,
    <LIMSSchedulersPage />
  ],
  [PageUrl.LIMSPhrases, LIMS_PERMISSIONS.VIEW_PHRASE, <LIMSPhrasesPage />],
  [
    PageUrl.LIMSPhrasesWorkspace,
    LIMS_PERMISSIONS.VIEW_PHRASE,
    <LIMSPhraseWorkspacePage />
  ]
];

const limsChildren: AppRoute[] = LIMS_ROUTES.map(
  ([url, permission, element]) => ({
    path: url.path.replace(`${PageUrl.LIMS.path}/`, ""),
    element,
    protection: { requiredPermission: permission },
    meta: { title: url.pageTitle }
  })
);

const routes: AppRoute[] = [
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        path: "",
        element: <Home />,
        meta: {
          title: "Home",
          icon: "home"
        }
      },
      {
        path: PageUrl.Dashboard.path,
        element: <Dashboard />,
        protection: {
          requiredPermission: ADMIN_PERMISSIONS.VIEW_DASHBOARD
        },
        meta: {
          title: "Dashboard",
          icon: "dashboard"
        }
      },
      {
        path: PageUrl.AccessManagement.path,
        children: [
          {
            path: PageUrl.Roles.path.replace(
              `${PageUrl.AccessManagement.path}/`,
              ""
            ),
            element: <RolesAndPermissions />,
            protection: {
              requiredPermission: ADMIN_PERMISSIONS.VIEW_ROLE
            },
            meta: {
              title: "Roles & Permissions",
              icon: "roles"
            }
          }
        ]
      },

      // My Space
      {
        path: PageUrl.MySpace.path,
        children: [
          {
            path: PageUrl.ProfileInfo.path.replace(
              `${PageUrl.MySpace.path}/`,
              ""
            ),
            element: <ProfileInfo />,
            protection: {
              requiredPermission: ADMIN_PERMISSIONS.VIEW_DASHBOARD
            },
            meta: {
              title: "Profile Info",
              icon: "profile"
            }
          }
        ]
      },

      // System IT Admin
      {
        path: PageUrl.System.path,
        children: [
          {
            path: PageUrl.Users.path.replace(`${PageUrl.System.path}/`, ""),
            element: <SysUsers />,
            protection: {
              requiredPermission: ADMIN_PERMISSIONS.VIEW_USER
            },
            meta: {
              title: "Users",
              icon: "users"
            }
          },
          {
            path: PageUrl.Departments.path.replace(
              `${PageUrl.System.path}/`,
              ""
            ),
            element: <SysDepartments />,
            protection: {
              requiredPermission: ADMIN_PERMISSIONS.VIEW_DEPARTMENT
            },
            meta: {
              title: "Departments",
              icon: "departments"
            }
          },
          {
            path: PageUrl.Designations.path.replace(
              `${PageUrl.System.path}/`,
              ""
            ),
            element: <SysDesignations />,
            protection: {
              requiredPermission: ADMIN_PERMISSIONS.VIEW_DESIGNATION
            },
            meta: {
              title: "Designations",
              icon: "designations"
            }
          },
          {
            path: PageUrl.LocationsGroups.path.replace(
              `${PageUrl.System.path}/`,
              ""
            ),
            element: <SysLocations />,
            protection: {
              requiredPermission: ADMIN_PERMISSIONS.VIEW_LOCATION
            },
            meta: {
              title: "Locations",
              icon: "locations"
            }
          }
        ]
      },

      // Company
      {
        path: PageUrl.CompanySettings.path,
        element: <CompanyManagement />,
        protection: {
          requiredPermission: ADMIN_PERMISSIONS.OPERATE_ALL
        },
        meta: {
          title: "Company Settings",
          icon: "company"
        }
      },

      // GXP Service
      {
        path: PageUrl.GXPService.path,
        children: [
          {
            path: "",
            element: <Navigate to={PageUrl.GXPDashboard.path} replace />
          },
          {
            path: "dashboard",
            element: <ServiceDashboard service="gxp" />,
            meta: { title: PageUrl.GXPDashboard.pageTitle }
          },
          {
            path: PageUrl.GXPUsers.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPUsersPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_USER
            },
            meta: {
              title: "Users",
              icon: "users"
            }
          },
          {
            path: PageUrl.GXPRolesAndPermissions.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPRolesAndPermissionsPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_ROLE
            },
            meta: {
              title: "Roles and Permissions",
              icon: "roles"
            }
          },
          {
            path: PageUrl.GXPWorkflows.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPWorkflowsPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_WORKFLOW
            },
            meta: {
              title: "Workflows",
              icon: "workflows"
            }
          },
          {
            path: PageUrl.GXPAssignmentGroups.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPAssignmentGroupsPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_ASSIGNMENT_GROUP
            },
            meta: {
              title: "Assignment Groups",
              icon: "assignment-groups"
            }
          },
          {
            path: PageUrl.GXPEnvironments.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPEnvironmentsPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_ENVIRONMENT
            },
            meta: {
              title: "Environments",
              icon: "environments"
            }
          },
          {
            path: PageUrl.GXPSuppliers.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPSuppliersPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_SUPPLIERS
            },
            meta: {
              title: "Suppliers",
              icon: "suppliers"
            }
          },
          {
            path: PageUrl.GXPApplicationSoftwareModule.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPApplicationSoftwareModulePage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_SOFTWARE_MODULES
            },
            meta: {
              title: "Application/Software Module",
              icon: "application-software-module"
            }
          },
          {
            path: PageUrl.GXPAddNewApplication.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPAddNewApplicationPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_SOFTWARE
            },
            meta: {
              title: "Add a new GxP Portal Application/Software form",
              icon: "add-new-application"
            }
          },
          {
            path: PageUrl.GXPCreateNewServiceRequest.path.replace(
              `${PageUrl.GXPService.path}/`,
              ""
            ),
            element: <GXPCreateNewServiceRequestPage />,
            protection: {
              requiredPermission: GXP_PERMISSIONS.VIEW_SERVICE_REQUEST
            },
            meta: {
              title: "Create a new Service Request",
              icon: "create-new-service-request"
            }
          }
        ]
      },

      // LIMS
      {
        path: PageUrl.LIMS.path,
        children: [
          {
            path: "",
            element: <Navigate to={PageUrl.LIMSDashboard.path} replace />
          },
          {
            path: "dashboard",
            element: <ServiceDashboard service="lims" />,
            meta: { title: PageUrl.LIMSDashboard.pageTitle }
          },
          ...limsChildren
        ]
      }
    ]
  },

  // Auth - Public route
  {
    path: PageUrl.SignIn.path,
    element: <Login />,
    meta: {
      title: "Sign In",
      hideFromMenu: true
    }
  },

  // Fallback
  {
    path: "*",
    element: <div>404 - Not Found</div>,
    meta: {
      title: "Not Found",
      hideFromMenu: true
    }
  }
];

export default routes;
