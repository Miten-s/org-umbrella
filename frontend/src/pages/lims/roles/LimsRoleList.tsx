import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import DataTable, {
  type DataTableBulkAction
} from "@/components/data/DataTable";
import LimsComplianceDialogs from "@/components/data/LimsComplianceDialogs";
import CopyStepper from "@/components/data/CopyStepper";
import ViewStepper from "@/components/data/ViewStepper";
import EditStepper from "@/components/data/EditStepper";
import { type AppDataTableRowAction } from "@/components/common/table/AppDataTable";
import { Modal } from "@/components/ui/modal";
import Switch from "@/components/common/form/switch/Switch";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { useServerTable } from "@/hooks/useServerTable";
import { useLimsCompliance } from "@/hooks/useLimsCompliance";
import { useModal } from "@/hooks/useModal";
import { LIMS_PERMISSIONS } from "@/utils/permissions";
import { toast } from "@/lib/toast";
import { idsSelection } from "@/lib/query/listTypes";
import {
  CopyIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  TimeIcon,
  TrashBinIcon
} from "@/public/icons";
import { fetchLimsRoleById, fetchLimsRoleList } from "./LimsRole.api";
import { getLimsRoleColumns } from "./LimsRole.columns";
import {
  limsRoleKeys,
  useBulkCloneLimsRole,
  useBulkCopyLimsRole,
  useBulkDeleteLimsRole,
  useBulkUpdateLimsRole,
  useCreateLimsRole,
  useLimsRoleAudit,
  useRestoreLimsRole,
  useBulkRestoreLimsRole,
  useUpdateLimsRole,
  useLimsRoleById,
  useLimsRolePermissions
} from "./LimsRole.queries";
import LimsRoleForm, { type LimsRoleFormMode } from "./LimsRoleForm";
import type { LimsRole, LimsRolePayload } from "./LimsRole.types";

// Mirrors lims-service/src/routes/role.routes.ts's PROTECTED_ROLE_ID — kept in sync by hand
// since frontend and backend don't share constants, but this is UI convenience only: the
// real enforcement is server-side regardless of this list.
const PROTECTED_ROLE_ID = "LIMS_MASTER_ADMIN";
const PROTECTED_ROLE_TOOLTIP =
  "This is a protected system role and cannot be viewed, edited, copied, or removed.";
const isProtectedRole = (role: { roleId?: string }) =>
  role.roleId === PROTECTED_ROLE_ID;

/** LIMS Lab Roles — permissions are a seeded, read-only catalog; roles only assign a subset
 * of it via PermissionPicker. */
const LimsRoleList = () => {
  const { t } = useTranslation();
  const { isOpen, openModal, closeModal } = useModal();

  // Full record (incl. attachments) is fetched fresh from this id, not the list row.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<LimsRoleFormMode>("create");
  const [includeRemoved, setIncludeRemoved] = useState(false);
  // Set instead of activeId/formMode while the Copy review flow is open.
  const [copyIds, setCopyIds] = useState<string[] | null>(null);
  const [viewIds, setViewIds] = useState<string[] | null>(null);
  const [editIds, setEditIds] = useState<string[] | null>(null);

  const compliance = useLimsCompliance<LimsRole, LimsRolePayload>();
  const auditQuery = useLimsRoleAudit(compliance.auditRow?.id);
  const detailQuery = useLimsRoleById(
    activeId ?? undefined,
    isOpen && formMode !== "create"
  );

  const fetchList = useCallback(
    (params: Parameters<typeof fetchLimsRoleList>[1], signal?: AbortSignal) =>
      fetchLimsRoleList(includeRemoved, params, signal),
    [includeRemoved]
  );

  const table = useServerTable<LimsRole>({
    entity: "limsRole",
    queryKey: [...limsRoleKeys.all, { includeRemoved }],
    fetchList
  });

  const createRole = useCreateLimsRole();
  const updateRole = useUpdateLimsRole();
  const bulkClone = useBulkCloneLimsRole();
  const bulkCopy = useBulkCopyLimsRole();
  const bulkDelete = useBulkDeleteLimsRole();
  const bulkUpdate = useBulkUpdateLimsRole();
  const restoreRole = useRestoreLimsRole();
  const bulkRestoreRole = useBulkRestoreLimsRole();

  const busy =
    createRole.isPending ||
    updateRole.isPending ||
    bulkClone.isPending ||
    bulkCopy.isPending ||
    bulkDelete.isPending ||
    bulkUpdate.isPending ||
    restoreRole.isPending ||
    bulkRestoreRole.isPending;

  const { data: permissionCatalogue = [] } = useLimsRolePermissions();
  const columnDefs = useMemo(
    () =>
      getLimsRoleColumns({
        t,
        includeRemoved,
        permissionLabels: Object.fromEntries(
          permissionCatalogue.map((p) => [p.name, p.label])
        )
      }),
    [permissionCatalogue, t, includeRemoved]
  );

  const openForm = useCallback(
    (mode: LimsRoleFormMode, role: LimsRole | null) => {
      setFormMode(mode);
      setActiveId(role?.id ?? null);
      openModal();
    },
    [openModal]
  );

  const openCopy = useCallback(
    (ids: string[]) => {
      setCopyIds(ids);
      openModal();
    },
    [openModal]
  );

  const openView = useCallback(
    (ids: string[]) => {
      setViewIds(ids);
      openModal();
    },
    [openModal]
  );

  const openEdit = useCallback(
    (ids: string[]) => {
      setEditIds(ids);
      openModal();
    },
    [openModal]
  );

  const handleCloseForm = () => {
    closeModal();
    setActiveId(null);
    setFormMode("create");
    setCopyIds(null);
    setViewIds(null);
    setEditIds(null);
  };

  const handleSaveCopies = async (payloads: LimsRolePayload[]) => {
    await bulkCopy.mutateAsync(payloads);
    handleCloseForm();
    table.clearSelection();
  };

  const handleSaveEdits = (
    updates: { id: string; payload: LimsRolePayload }[]
  ) => {
    handleCloseForm();
    compliance.requestBulkUpdate(updates);
  };

  const handleDuplicateUnreviewedCopies = async (unreviewedIds: string[]) => {
    await bulkClone.mutateAsync(idsSelection(unreviewedIds));
  };

  const handleSave = async (payload: LimsRolePayload) => {
    if (activeId) {
      compliance.requestUpdate(activeId, payload);
      closeModal();
      return;
    }
    await createRole.mutateAsync(payload);
    handleCloseForm();
  };

  const confirmUpdate = async (reason: string) => {
    const pending = compliance.pendingUpdate;
    if (!pending) return;
    await updateRole.mutateAsync({
      id: pending.id,
      payload: { ...pending.payload, changeReason: reason }
    });
    compliance.clearUpdate();
    setActiveId(null);
    setFormMode("create");
  };

  const bulkActions = useMemo<DataTableBulkAction[]>(
    () => [
      {
        key: "view",
        label: () => t("limsView"),
        icon: EyeIcon,
        variant: "outline",
        permission: LIMS_PERMISSIONS.VIEW_ROLE,
        disabled: (rows) => (rows as LimsRole[]).some(isProtectedRole),
        disabledTooltip: () => PROTECTED_ROLE_TOOLTIP,
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast(t("viewBulkFilterUnsupported"), "error");
            return;
          }
          openView(selection.ids);
        }
      },
      {
        key: "clone",
        label: () => t("limsCopy"),
        icon: CopyIcon,
        variant: "outline",
        permission: LIMS_PERMISSIONS.CREATE_ROLE,
        disabled: (rows) => (rows as LimsRole[]).some(isProtectedRole),
        disabledTooltip: () => PROTECTED_ROLE_TOOLTIP,
        onClick: async (selection) => {
          if (selection.mode === "ids") {
            openCopy(selection.ids);
            return;
          }
          await bulkClone.mutateAsync(selection);
          table.clearSelection();
        }
      },
      {
        key: "edit",
        label: () => t("edit"),
        icon: PencilIcon,
        variant: "outline",
        permission: LIMS_PERMISSIONS.UPDATE_ROLE,
        disabled: (rows) => (rows as LimsRole[]).some(isProtectedRole),
        disabledTooltip: () => PROTECTED_ROLE_TOOLTIP,
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast(t("editBulkFilterUnsupported"), "error");
            return;
          }
          openEdit(selection.ids);
        }
      },
      {
        key: "restore",
        label: () => t("limsRestore"),
        icon: CopyIcon,
        variant: "outline",
        permission: LIMS_PERMISSIONS.UPDATE_ROLE,
        // Only offered when the current selection actually has something removed —
        // an all-active selection would otherwise fire a no-op restore request.
        hidden: (rows) => !rows.some((row) => row.isRemoved),
        disabled: (rows) => (rows as LimsRole[]).some(isProtectedRole),
        disabledTooltip: () => PROTECTED_ROLE_TOOLTIP,
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast(t("editBulkFilterUnsupported"), "error");
            return;
          }
          compliance.requestBulkRestore(
            selection.ids,
            table.rows
              .filter((row) => selection.ids.includes(row.id))
              .map((row) => row.name)
          );
        }
      },
      {
        key: "delete",
        label: () => t("limsRemove"),
        icon: TrashBinIcon,
        variant: "destructive",
        permission: LIMS_PERMISSIONS.DELETE_ROLE,
        disabled: (rows) => (rows as LimsRole[]).some(isProtectedRole),
        disabledTooltip: () => PROTECTED_ROLE_TOOLTIP,
        onClick: (selection, count) =>
          compliance.requestDelete(
            selection,
            count,
            selection.mode === "ids"
              ? table.rows
                  .filter((row) => selection.ids.includes(row.id))
                  .map((row) => row.name)
              : []
          )
      }
    ],
    [bulkClone, compliance, openCopy, openEdit, openView, t, table]
  );

  const rowActions = useMemo<AppDataTableRowAction<LimsRole>[]>(
    () => [
      {
        key: "view",
        label: t("limsView"),
        icon: EyeIcon,
        placement: "inline",
        permission: LIMS_PERMISSIONS.VIEW_ROLE,
        disabled: isProtectedRole,
        tooltip: (role) =>
          isProtectedRole(role) ? PROTECTED_ROLE_TOOLTIP : "",
        onClick: (role) => openForm("view", role)
      },
      {
        key: "edit",
        label: t("edit"),
        icon: PencilIcon,
        placement: "inline",
        permission: LIMS_PERMISSIONS.UPDATE_ROLE,
        disabled: isProtectedRole,
        tooltip: (role) =>
          isProtectedRole(role) ? PROTECTED_ROLE_TOOLTIP : "",
        onClick: (role) => openForm("edit", role)
      },
      {
        key: "audit",
        label: t("limsAudit"),
        icon: TimeIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.VIEW_ROLE,
        onClick: (role) => compliance.openAudit(role)
      },
      {
        key: "clone",
        label: t("limsCopy"),
        icon: CopyIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.CREATE_ROLE,
        disabled: isProtectedRole,
        tooltip: (role) =>
          isProtectedRole(role) ? PROTECTED_ROLE_TOOLTIP : "",
        onClick: (role) => openCopy([role.id])
      },
      {
        key: "restore",
        label: t("limsRestore"),
        icon: CopyIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.UPDATE_ROLE,
        hidden: (role: LimsRole) => !role.isRemoved,
        disabled: isProtectedRole,
        tooltip: (role) =>
          isProtectedRole(role) ? PROTECTED_ROLE_TOOLTIP : "",
        onClick: (role) => compliance.requestRestore(role)
      },
      {
        key: "delete",
        label: t("limsRemove"),
        icon: TrashBinIcon,
        placement: "menu",
        tone: "danger",
        permission: LIMS_PERMISSIONS.DELETE_ROLE,
        hidden: (role: LimsRole) => Boolean(role.isRemoved),
        disabled: isProtectedRole,
        tooltip: (role) =>
          isProtectedRole(role) ? PROTECTED_ROLE_TOOLTIP : "",
        onClick: (role) =>
          compliance.requestDelete({ mode: "ids", ids: [role.id] }, 1, [
            role.name
          ])
      }
    ],
    [compliance, openCopy, openForm, t]
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-var(--app-chrome-h))] min-h-0">
      <DataTable<LimsRole>
        table={table}
        columnDefs={columnDefs}
        tableName={t("limsRoles")}
        searchPlaceholder="Search roles…"
        enableSelection
        fillAvailableHeight
        busy={busy}
        rowActions={rowActions}
        bulkActions={bulkActions}
        titleExtra={
          <Switch
            checked={includeRemoved}
            onChange={setIncludeRemoved}
            label={t("limsShowRemoved")}
          />
        }
        toolbarActions={[
          {
            key: "create",
            label: t("create", { entity: t("limsRole") }),
            icon: PlusIcon,
            variant: "primary",
            permission: LIMS_PERMISSIONS.CREATE_ROLE,
            onClick: () => openForm("create", null)
          }
        ]}
        emptyState={{ title: t("limsNoRoles") }}
      />

      <Modal
        isOpen={isOpen}
        onClose={handleCloseForm}
        className="m-4 max-w-[1000px] overflow-x-hidden dark:bg-gray-900"
        disableOuterScroll
      >
        {copyIds ? (
          <CopyStepper<LimsRole, LimsRolePayload>
            ids={copyIds}
            fetchById={fetchLimsRoleById}
            FormComponent={LimsRoleForm}
            onSaveAll={handleSaveCopies}
            onDuplicateUnreviewed={handleDuplicateUnreviewedCopies}
            onClose={handleCloseForm}
            saving={bulkCopy.isPending || bulkClone.isPending}
            entityLabel={t("limsRole")}
          />
        ) : viewIds ? (
          <ViewStepper<LimsRole>
            ids={viewIds}
            fetchById={fetchLimsRoleById}
            FormComponent={LimsRoleForm}
            onClose={handleCloseForm}
            entityLabel={t("limsRole")}
          />
        ) : editIds ? (
          <EditStepper<LimsRole, LimsRolePayload>
            ids={editIds}
            fetchById={fetchLimsRoleById}
            FormComponent={LimsRoleForm}
            onSaveAll={handleSaveEdits}
            onClose={handleCloseForm}
            saving={bulkUpdate.isPending}
            entityLabel={t("limsRole")}
          />
        ) : formMode !== "create" && detailQuery.isLoading ? (
          // isLoading only — isFetching would unmount this form (and any modal
          // inside it, e.g. Manage) on every background refetch from invalidateAllLims.
          <div className="flex min-h-[300px] items-center justify-center p-10">
            <LoadingSpinner fullScreen={false} />
          </div>
        ) : (
          <LimsRoleForm
            mode={formMode}
            initialData={
              formMode === "create" ? null : (detailQuery.data ?? null)
            }
            onClose={handleCloseForm}
            onSubmit={handleSave}
            submitting={createRole.isPending || updateRole.isPending}
          />
        )}
      </Modal>

      <LimsComplianceDialogs
        compliance={compliance}
        entityLabel="role"
        entityLabelPlural="roles"
        getRecordLabel={(row) => row.roleId || row.name}
        updating={updateRole.isPending}
        deleting={bulkDelete.isPending}
        restoring={restoreRole.isPending}
        bulkRestoring={bulkRestoreRole.isPending}
        bulkUpdating={bulkUpdate.isPending}
        auditEntries={auditQuery.entries}

        auditLoading={auditQuery.isLoading}

        auditHasNextPage={auditQuery.hasNextPage}

        auditFetchingNextPage={auditQuery.isFetchingNextPage}

        onAuditLoadMore={auditQuery.fetchNextPage}
        onUpdate={confirmUpdate}
        onBulkUpdate={async (reason) => {
          const pending = compliance.pendingBulkUpdate;
          if (pending) {
            await bulkUpdate.mutateAsync({
              updates: pending.updates,
              changeReason: reason
            });
            table.clearSelection();
          }
          compliance.clearBulkUpdate();
        }}
        onDelete={async (reason) => {
          const pending = compliance.pendingDelete;
          if (pending) {
            await bulkDelete.mutateAsync({
              selection: pending.selection,
              changeReason: reason
            });
            table.clearSelection();
          }
          compliance.clearDelete();
        }}
        onRestore={async (reason) => {
          const pending = compliance.pendingRestore;
          if (pending) {
            await restoreRole.mutateAsync({
              id: pending.id,
              changeReason: reason
            });
          }
          compliance.clearRestore();
        }}
        onBulkRestore={async (reason) => {
          const pending = compliance.pendingBulkRestore;
          if (pending) {
            await bulkRestoreRole.mutateAsync({
              selection: { mode: "ids", ids: pending.ids },
              changeReason: reason
            });
            table.clearSelection();
          }
          compliance.clearBulkRestore();
        }}
      />
    </div>
  );
};

export default LimsRoleList;
