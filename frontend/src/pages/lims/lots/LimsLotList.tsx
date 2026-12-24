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
import BulkCountDialog from "@/components/lims/BulkCountDialog";
import { useBulkCreateFlow } from "@/hooks/useBulkCreateFlow";
import { MAX_BULK_CREATE } from "@/lib/limsBulk";
import {
  CopyIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  TimeIcon,
  TrashBinIcon
} from "@/public/icons";
import { fetchLimsLotById, fetchLimsLotList } from "./LimsLot.api";
import { getLimsLotColumns } from "./LimsLot.columns";
import {
  limsLotKeys,
  useBulkCloneLimsLot,
  useBulkCopyLimsLot,
  useBulkCreateLimsLot,
  useBulkDeleteLimsLot,
  useBulkUpdateLimsLot,
  useCreateLimsLot,
  useLimsLotAudit,
  useRestoreLimsLot,
  useBulkRestoreLimsLot,
  useUpdateLimsLot,
  useLimsLotById
} from "./LimsLot.queries";
import LimsLotForm, { type LimsLotFormMode } from "./LimsLotForm";
import type { LimsLot, LimsLotPayload } from "./LimsLot.types";

/** LimsLot list — built to STANDARDS.md and the MIGRATION.md §5 definition of done. */
const LimsLotList = () => {
  const { t } = useTranslation();
  const { isOpen, openModal, closeModal } = useModal();

  // Full record (incl. attachments) is fetched fresh from this id, not the list row.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<LimsLotFormMode>("create");
  const [includeRemoved, setIncludeRemoved] = useState(false);
  // Set instead of activeId/formMode while the Copy review flow is open.
  const [copyIds, setCopyIds] = useState<string[] | null>(null);
  const [viewIds, setViewIds] = useState<string[] | null>(null);
  const [editIds, setEditIds] = useState<string[] | null>(null);

  const compliance = useLimsCompliance<LimsLot, LimsLotPayload>();
  const auditQuery = useLimsLotAudit(compliance.auditRow?.id);
  const detailQuery = useLimsLotById(
    activeId ?? undefined,
    isOpen && formMode !== "create"
  );

  const fetchList = useCallback(
    (params: Parameters<typeof fetchLimsLotList>[1], signal?: AbortSignal) =>
      fetchLimsLotList(includeRemoved, params, signal),
    [includeRemoved]
  );

  const table = useServerTable<LimsLot>({
    entity: "limsLot",
    queryKey: [...limsLotKeys.all, { includeRemoved }],
    fetchList
  });

  const create = useCreateLimsLot();
  const update = useUpdateLimsLot();
  const bulkClone = useBulkCloneLimsLot();
  const bulkCopy = useBulkCopyLimsLot();
  const bulkCreate = useBulkCreateLimsLot();
  const bulkFlow = useBulkCreateFlow<LimsLot>(fetchLimsLotById);
  const { askCopy } = bulkFlow;
  const bulkDelete = useBulkDeleteLimsLot();
  const bulkUpdate = useBulkUpdateLimsLot();
  const restore = useRestoreLimsLot();
  const bulkRestoreLot = useBulkRestoreLimsLot();

  const busy =
    create.isPending ||
    update.isPending ||
    bulkClone.isPending ||
    bulkCopy.isPending ||
    bulkCreate.isPending ||
    bulkDelete.isPending ||
    bulkUpdate.isPending ||
    restore.isPending ||
    bulkRestoreLot.isPending;

  const columnDefs = useMemo(
    () => getLimsLotColumns({ t, includeRemoved }),
    [t, includeRemoved]
  );

  const openForm = useCallback(
    (mode: LimsLotFormMode, row: LimsLot | null) => {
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
    bulkFlow.reset();
  };

  // "How many?" → 1 is the ordinary single form (keeps attachments); more opens the stepper.
  const confirmCreateCount = (count: number) => {
    if (count === 1) {
      bulkFlow.reset();
      openForm("create", null);
      return;
    }
    bulkFlow.startCreate(count, {} as LimsLot);
  };

  const handleSaveCreated = async (payloads: LimsLotPayload[]) => {
    await bulkCreate.mutateAsync(payloads);
    handleCloseForm();
  };

  const handleSaveCopies = async (payloads: LimsLotPayload[]) => {
    await bulkCopy.mutateAsync(payloads);
    handleCloseForm();
    table.clearSelection();
  };

  const handleSaveEdits = (
    updates: { id: string; payload: LimsLotPayload }[]
  ) => {
    handleCloseForm();
    compliance.requestBulkUpdate(updates);
  };

  const handleDuplicateUnreviewedCopies = async (unreviewedIds: string[]) => {
    await bulkClone.mutateAsync(idsSelection(unreviewedIds));
  };

  const handleSave = async (payload: LimsLotPayload, files: File[]) => {
    if (activeId) {
      compliance.requestUpdate(activeId, payload, files);
      closeModal();
      return;
    }
    await create.mutateAsync({ payload, files });
    handleCloseForm();
  };

  const confirmUpdate = async (reason: string) => {
    const pending = compliance.pendingUpdate;
    if (!pending) return;
    await update.mutateAsync({
      id: pending.id,
      payload: { ...pending.payload, changeReason: reason },
      files: pending.files
    });
    compliance.clearUpdate();
    setActiveId(null);
    setFormMode("create");
  };

  const label = (row: LimsLot) => String(row.lotId ?? row.lotName ?? "");

  const bulkActions = useMemo<DataTableBulkAction[]>(
    () => [
      {
        key: "view",
        label: () => t("limsView"),
        icon: EyeIcon,
        variant: "outline",
        permission: LIMS_PERMISSIONS.VIEW_LOT,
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
        permission: LIMS_PERMISSIONS.CREATE_LOT,
        onClick: async (selection) => {
          if (selection.mode === "ids") {
            // One record selected → "How many copies?"; several → one copy each, as before.
            if (selection.ids.length === 1) {
              askCopy(selection.ids[0], t("limsLot"));
              openModal();
              return;
            }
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
        permission: LIMS_PERMISSIONS.UPDATE_LOT,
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
        permission: LIMS_PERMISSIONS.UPDATE_LOT,
        // Only offered when the current selection actually has something removed —
        // an all-active selection would otherwise fire a no-op restore request.
        hidden: (rows) => !rows.some((row) => row.isRemoved),
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast(t("editBulkFilterUnsupported"), "error");
            return;
          }
          compliance.requestBulkRestore(
            selection.ids,
            table.rows
              .filter((row) => selection.ids.includes(row.id))
              .map(label)
          );
        }
      },
      {
        key: "delete",
        label: () => t("limsRemove"),
        icon: TrashBinIcon,
        variant: "destructive",
        permission: LIMS_PERMISSIONS.DELETE_LOT,
        onClick: (selection, count) =>
          compliance.requestDelete(
            selection,
            count,
            selection.mode === "ids"
              ? table.rows
                  .filter((row) => selection.ids.includes(row.id))
                  .map(label)
              : []
          )
      }
    ],
    [
      askCopy,
      bulkClone,
      compliance,
      openCopy,
      openEdit,
      openModal,
      openView,
      t,
      table
    ]
  );

  const rowActions = useMemo<AppDataTableRowAction<LimsLot>[]>(
    () => [
      {
        key: "view",
        label: t("limsView"),
        icon: EyeIcon,
        placement: "inline",
        permission: LIMS_PERMISSIONS.VIEW_LOT,
        onClick: (row) => openForm("view", row)
      },
      {
        key: "edit",
        label: t("edit"),
        icon: PencilIcon,
        placement: "inline",
        permission: LIMS_PERMISSIONS.UPDATE_LOT,
        onClick: (row) => openForm("edit", row)
      },
      {
        key: "audit",
        label: t("limsAudit"),
        icon: TimeIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.VIEW_LOT,
        onClick: (row) => compliance.openAudit(row)
      },
      {
        key: "clone",
        label: t("limsCopy"),
        icon: CopyIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.CREATE_LOT,
        onClick: (row) => {
          askCopy(row.id, label(row));
          openModal();
        }
      },
      {
        key: "restore",
        label: t("limsRestore"),
        icon: CopyIcon,
        placement: "menu",
        permission: LIMS_PERMISSIONS.UPDATE_LOT,
        hidden: (row: LimsLot) => !row.isRemoved,
        onClick: (row) => compliance.requestRestore(row)
      },
      {
        key: "delete",
        label: t("limsRemove"),
        icon: TrashBinIcon,
        placement: "menu",
        tone: "danger",
        permission: LIMS_PERMISSIONS.DELETE_LOT,
        hidden: (row: LimsLot) => Boolean(row.isRemoved),
        onClick: (row) =>
          compliance.requestDelete({ mode: "ids", ids: [row.id] }, 1, [
            label(row)
          ])
      }
    ],
    [askCopy, compliance, openForm, openModal, t]
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-var(--app-chrome-h))] min-h-0">
      <DataTable<LimsLot>
        table={table}
        columnDefs={columnDefs}
        tableName={t("limsLots")}
        searchPlaceholder={t("search", { entity: t("limsLots") })}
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
            label: t("create", { entity: t("limsLot") }),
            icon: PlusIcon,
            variant: "primary",
            permission: LIMS_PERMISSIONS.CREATE_LOT,
            onClick: () => {
              bulkFlow.askCreate();
              openModal();
            }
          }
        ]}
        emptyState={{ title: t("limsNoLots") }}
      />

      <Modal
        isOpen={isOpen}
        onClose={handleCloseForm}
        className="m-4 max-w-[1100px] overflow-x-hidden dark:bg-gray-900"
        disableOuterScroll
      >
        {bulkFlow.prompt?.kind === "create" ? (
          <BulkCountDialog
            title={t("limsHowManyCreate", { entity: t("limsLots") })}
            countLabel={t("limsNumberOf", { entity: t("limsLots") })}
            hint={t("limsHowManyHint", { max: MAX_BULK_CREATE })}
            onCancel={handleCloseForm}
            onConfirm={confirmCreateCount}
          />
        ) : bulkFlow.prompt?.kind === "copy" ? (
          <BulkCountDialog
            title={t("limsHowManyCopy", { name: bulkFlow.prompt.name })}
            countLabel={t("limsNumberOfCopies")}
            hint={t("limsHowManyCopyHint", { max: MAX_BULK_CREATE })}
            onCancel={handleCloseForm}
            onConfirm={(count) => {
              if (bulkFlow.prompt?.kind === "copy")
                bulkFlow.startCopy(bulkFlow.prompt.id, count);
            }}
          />
        ) : bulkFlow.createIds ? (
          <CopyStepper<LimsLot, LimsLotPayload, LimsLotFormMode>
            ids={bulkFlow.createIds}
            fetchById={bulkFlow.fetchNew}
            FormComponent={LimsLotForm}
            formMode="bulk-create"
            onSaveAll={handleSaveCreated}
            onClose={handleCloseForm}
            saving={bulkCreate.isPending}
            entityLabel={t("limsLot")}
          />
        ) : bulkFlow.copyIds ? (
          <CopyStepper<LimsLot, LimsLotPayload>
            ids={bulkFlow.copyIds}
            fetchById={bulkFlow.fetchSource}
            FormComponent={LimsLotForm}
            onSaveAll={handleSaveCopies}
            onClose={handleCloseForm}
            saving={bulkCopy.isPending}
            entityLabel={t("limsLot")}
          />
        ) : copyIds ? (
          <CopyStepper<LimsLot, LimsLotPayload>
            ids={copyIds}
            fetchById={fetchLimsLotById}
            FormComponent={LimsLotForm}
            onSaveAll={handleSaveCopies}
            onDuplicateUnreviewed={handleDuplicateUnreviewedCopies}
            onClose={handleCloseForm}
            saving={bulkCopy.isPending || bulkClone.isPending}
            entityLabel={t("limsLot")}
          />
        ) : viewIds ? (
          <ViewStepper<LimsLot>
            ids={viewIds}
            fetchById={fetchLimsLotById}
            FormComponent={LimsLotForm}
            onClose={handleCloseForm}
            entityLabel={t("limsLot")}
          />
        ) : editIds ? (
          <EditStepper<LimsLot, LimsLotPayload>
            ids={editIds}
            fetchById={fetchLimsLotById}
            FormComponent={LimsLotForm}
            onSaveAll={handleSaveEdits}
            onClose={handleCloseForm}
            saving={bulkUpdate.isPending}
            entityLabel={t("limsLot")}
          />
        ) : formMode !== "create" && detailQuery.isLoading ? (
          // isLoading only — isFetching would unmount this form (and any modal
          // inside it, e.g. Manage) on every background refetch from invalidateAllLims.
          <div className="flex min-h-[300px] items-center justify-center p-10">
            <LoadingSpinner fullScreen={false} />
          </div>
        ) : (
          <LimsLotForm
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
        entityLabel={t("limsLot")}
        entityLabelPlural={t("limsLots")}
        getRecordLabel={label}
        updating={update.isPending}
        deleting={bulkDelete.isPending}
        restoring={restore.isPending}
        bulkRestoring={bulkRestoreLot.isPending}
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
            await bulkRestoreLot.mutateAsync({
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

export default LimsLotList;
