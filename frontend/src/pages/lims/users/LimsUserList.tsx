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
import { useCurrentUser } from "@/hooks/use-current-user";
import { toast } from "@/lib/toast";
import { LIMS_PERMISSIONS } from "@/utils/permissions";
import {
  CopyIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  TimeIcon,
  TrashBinIcon
} from "@/public/icons";
import { fetchLimsUserById, fetchLimsUserList } from "./LimsUser.api";
import { getLimsUserColumns } from "./LimsUser.columns";
import {
  limsUserKeys,
  useBulkCloneLimsUser,
  useBulkCopyLimsUser,
  useBulkDeleteLimsUser,
  useBulkUpdateLimsUser,
  useCreateLimsUser,
  useLimsUserAudit,
  useRestoreLimsUser,
  useBulkRestoreLimsUser,
  useUpdateLimsUser,
  useLimsUserById
} from "./LimsUser.queries";
import LimsUserForm, { type LimsUserFormMode } from "./LimsUserForm";
import type { LimsUser, LimsUserPayload } from "./LimsUser.types";

/** LimsUser list — built to STANDARDS.md and the MIGRATION.md §5 definition of done. */
const LimsUserList = () => {
  const { t } = useTranslation();
  const { isOpen, openModal, closeModal } = useModal();
  // Removing your own row is a total lockout; API rejects it anyway, this just hides the option.
  const currentUser = useCurrentUser();
  const isSelf = useCallback(
    (row: LimsUser | undefined) =>
      Boolean(currentUser?.id) && row?.userId === currentUser?.id,
    [currentUser?.id]
  );

  // Full record (incl. attachments) is fetched fresh from this id, not the list row.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<LimsUserFormMode>("create");
  const [includeRemoved, setIncludeRemoved] = useState(false);
  // Set instead of activeId/formMode while the Copy review flow is open.
  const [copyIds, setCopyIds] = useState<string[] | null>(null);
  const [viewIds, setViewIds] = useState<string[] | null>(null);
  const [editIds, setEditIds] = useState<string[] | null>(null);

  const compliance = useLimsCompliance<LimsUser, LimsUserPayload>();
  const auditQuery = useLimsUserAudit(compliance.auditRow?.id);
  const detailQuery = useLimsUserById(
    activeId ?? undefined,
    isOpen && formMode !== "create"
  );

  const fetchList = useCallback(
    (params: Parameters<typeof fetchLimsUserList>[1], signal?: AbortSignal) =>
      fetchLimsUserList(includeRemoved, params, signal),
    [includeRemoved]
  );

  const table = useServerTable<LimsUser>({
    entity: "limsUser",
    queryKey: [...limsUserKeys.all, { includeRemoved }],
    fetchList
  });
  console.log("table", table);

  const create = useCreateLimsUser();
  const update = useUpdateLimsUser();
  const bulkClone = useBulkCloneLimsUser();
  const bulkCopy = useBulkCopyLimsUser();
  const bulkDelete = useBulkDeleteLimsUser();
  const bulkUpdate = useBulkUpdateLimsUser();
  const restore = useRestoreLimsUser();
  const bulkRestoreUser = useBulkRestoreLimsUser();

  const busy =
    create.isPending ||
    update.isPending ||
    bulkClone.isPending ||
    bulkCopy.isPending ||
    bulkDelete.isPending ||
    bulkUpdate.isPending ||
    restore.isPending ||
    bulkRestoreUser.isPending;

  const columnDefs = useMemo(
    () => getLimsUserColumns({ t, includeRemoved }),
    [t, includeRemoved]
  );

  const openForm = useCallback(
    (mode: LimsUserFormMode, row: LimsUser | null) => {
      setFormMode(mode);
      setActiveId(row?.id ?? null);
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

  const handleSaveCopies = async (payloads: LimsUserPayload[]) => {
    await bulkCopy.mutateAsync(payloads);
    handleCloseForm();
    table.clearSelection();
  };

  const handleSaveEdits = (
    updates: { id: string; payload: LimsUserPayload }[]
  ) => {
    handleCloseForm();
    compliance.requestBulkUpdate(updates);
  };

  const handleSave = async (payload: LimsUserPayload) => {
    if (activeId) {
      compliance.requestUpdate(activeId, payload);
      closeModal();
      return;
    }
    await create.mutateAsync(payload);
    handleCloseForm();
  };

  const confirmUpdate = async (reason: string) => {
    const pending = compliance.pendingUpdate;
    if (!pending) return;
    await update.mutateAsync({
      id: pending.id,
      payload: { ...pending.payload, changeReason: reason }
    });
    compliance.clearUpdate();
    setActiveId(null);
    setFormMode("create");
  };

  const label = (row: LimsUser) => String(row.userName ?? row.id);

  const bulkActions = useMemo<DataTableBulkAction[]>(
    () => [
      {
        key: "view",
        label: () => t("limsView"),
        icon: EyeIcon,
        variant: "outline",
        permission: LIMS_PERMISSIONS.VIEW_USER,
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
        permission: LIMS_PERMISSIONS.CREATE_USER,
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
        permission: LIMS_PERMISSIONS.UPDATE_USER,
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
        permission: LIMS_PERMISSIONS.UPDATE_USER,
        // Only offered when the current selection actually has something removed —
        // an all-active selection would otherwise fire a no-op restore request.
        hidden: (rows) => !rows.some((row) => row.isRemoved),
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast(t("editBulkFilterUnsupported"), "error");
            return;
          }
          const rowsById = new Map(table.rows.map((row) => [row.id, row]));
          compliance.requestBulkRestore(
            selection.ids,
            selection.ids
              .map((id) => rowsById.get(id))
              .filter(Boolean)
              .map((row) => label(row as LimsUser))
          );
        }
      },
      {
        key: "delete",
        label: () => t("limsRemove"),
        icon: TrashBinIcon,
        variant: "destructive",
        permission: LIMS_PERMISSIONS.DELETE_USER,
        onClick: (selection, count) => {
          // "all" mode can't be filtered client-side; the API's own guard rejects the whole batch instead.
          let filtered = selection;
          let excludedSelf = false;
          if (selection.mode === "ids") {
            const rowsById = new Map(table.rows.map((row) => [row.id, row]));
            const ids = selection.ids.filter((id) => !isSelf(rowsById.get(id)));
            excludedSelf = ids.length !== selection.ids.length;
            filtered = { ...selection, ids };
          }
          // Selection was ONLY your own row — nothing left to confirm.
          if (
            filtered.mode === "ids" &&
            filtered.ids.length === 0 &&
            excludedSelf
          ) {
            toast(
              "You cannot remove your own Lab User record. Ask another administrator to do it.",
              "error"
            );
            return;
          }
          compliance.requestDelete(
            filtered,
            excludedSelf ? count - 1 : count,
            filtered.mode === "ids"
              ? table.rows
                  .filter((row) => filtered.ids.includes(row.id))
                  .map(label)
              : []
          );
        }
      }
    ],
    [bulkClone, compliance, isSelf, openCopy, openEdit, openView, t, table]
  );

  const rowActions = useMemo<AppDataTableRowAction<LimsUser>[]>(
    () => [
      {
        key: "view",
        label: t("limsView"),
        icon: EyeIcon,
        placement: "inline",
        permission: LIMS_PERMISSIONS.VIEW_USER,
        onClick: (row) => openForm("view", row)
      },
      {
        key: "edit",
        label: t("edit"),
        icon: PencilIcon,
        placement: "inline",
        permission: LIMS_PERMISSIONS.UPDATE_USER,
        onClick: (row) => openForm("edit", row)
      },
      {
        key: "audit",
        label: t("limsAudit"),
        icon: TimeIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.VIEW_USER,
        onClick: (row) => compliance.openAudit(row)
      },
      {
        key: "clone",
        label: t("limsCopy"),
        icon: CopyIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.CREATE_USER,
        onClick: (row) => openCopy([row.id])
      },
      {
        key: "restore",
        label: t("limsRestore"),
        icon: CopyIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.UPDATE_USER,
        hidden: (row: LimsUser) => !row.isRemoved,
        onClick: (row) => compliance.requestRestore(row)
      },
      {
        key: "delete",
        label: t("limsRemove"),
        icon: TrashBinIcon,
        placement: "menu",
        tone: "danger",
        permission: LIMS_PERMISSIONS.DELETE_USER,
        hidden: (row: LimsUser) => Boolean(row.isRemoved) || isSelf(row),
        onClick: (row) =>
          compliance.requestDelete({ mode: "ids", ids: [row.id] }, 1, [
            label(row)
          ])
      }
    ],
    [compliance, isSelf, openCopy, openForm, t]
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-var(--app-chrome-h))] min-h-0">
      <DataTable<LimsUser>
        table={table}
        columnDefs={columnDefs}
        tableName={t("limsUsers")}
        searchPlaceholder={t("search", { entity: t("limsUsers") })}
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
            label: t("create", { entity: t("limsUser") }),
            icon: PlusIcon,
            variant: "primary",
            permission: LIMS_PERMISSIONS.CREATE_USER,
            onClick: () => openForm("create", null)
          }
        ]}
        emptyState={{ title: t("limsNoUsers") }}
      />

      <Modal
        isOpen={isOpen}
        onClose={handleCloseForm}
        className="m-4 max-w-[1100px] overflow-x-hidden dark:bg-gray-900"
        disableOuterScroll
      >
        {copyIds ? (
          <CopyStepper<LimsUser, LimsUserPayload>
            ids={copyIds}
            fetchById={fetchLimsUserById}
            FormComponent={LimsUserForm}
            onSaveAll={handleSaveCopies}
            // `userId` names a specific platform user — there is no safe "clone it anyway"
            // fast path for a record you never opened, unlike every other module's Copy.
            dropNeverOpened
            onClose={handleCloseForm}
            saving={bulkCopy.isPending}
            entityLabel={t("limsUser")}
          />
        ) : viewIds ? (
          <ViewStepper<LimsUser>
            ids={viewIds}
            fetchById={fetchLimsUserById}
            FormComponent={LimsUserForm}
            onClose={handleCloseForm}
            entityLabel={t("limsUser")}
          />
        ) : editIds ? (
          <EditStepper<LimsUser, LimsUserPayload>
            ids={editIds}
            fetchById={fetchLimsUserById}
            FormComponent={LimsUserForm}
            onSaveAll={handleSaveEdits}
            onClose={handleCloseForm}
            saving={bulkUpdate.isPending}
            entityLabel={t("limsUser")}
          />
        ) : formMode !== "create" && detailQuery.isLoading ? (
          // isLoading only — isFetching would unmount this form (and any modal
          // inside it, e.g. Manage) on every background refetch from invalidateAllLims.
          <div className="flex min-h-[300px] items-center justify-center p-10">
            <LoadingSpinner fullScreen={false} />
          </div>
        ) : (
          <LimsUserForm
            mode={formMode}
            initialData={
              formMode === "create" ? null : (detailQuery.data ?? null)
            }
            onClose={handleCloseForm}
            onSubmit={handleSave}
            submitting={create.isPending || update.isPending}
          />
        )}
      </Modal>

      <LimsComplianceDialogs
        compliance={compliance}
        entityLabel={t("limsUser")}
        entityLabelPlural={t("limsUsers")}
        getRecordLabel={label}
        updating={update.isPending}
        deleting={bulkDelete.isPending}
        restoring={restore.isPending}
        bulkRestoring={bulkRestoreUser.isPending}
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
            await restore.mutateAsync({ id: pending.id, changeReason: reason });
          }
          compliance.clearRestore();
        }}
        onBulkRestore={async (reason) => {
          const pending = compliance.pendingBulkRestore;
          if (pending) {
            await bulkRestoreUser.mutateAsync({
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

export default LimsUserList;
