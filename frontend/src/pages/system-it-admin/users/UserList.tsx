import DataTable, {
  type DataTableBulkAction,
  type DataTableTab
} from "@/components/data/DataTable";
import ConfirmDialog from "@/components/data/ConfirmDialog";
import CopyStepper from "@/components/data/CopyStepper";
import ViewStepper from "@/components/data/ViewStepper";
import EditStepper from "@/components/data/EditStepper";
import { type AppDataTableRowAction } from "@/components/common/table/AppDataTable";
import { Modal } from "@/components/ui/modal";
import { useServerTable } from "@/hooks/useServerTable";
import { useModal } from "@/hooks/useModal";
import { toast } from "@/lib/toast";
import {
  CopyIcon,
  EyeIcon,
  LockIcon,
  PencilIcon,
  PlusIcon,
  TimeIcon,
  TrashBinIcon
} from "@/public/icons";
import { useCallback, useMemo, useState } from "react";
import AdminAuditDialog, {
  type AuditedRecord
} from "@/pages/system-it-admin/AdminAuditDialog";
import { useTranslation } from "react-i18next";
import {
  userKeys,
  useBulkCopyUser,
  useBulkRemoveUser,
  useBulkRestoreUser,
  useBulkUpdateUser,
  useCreateUser,
  useUpdateUser
} from "./User.queries";
import { fetchUserById, fetchUserList } from "./User.api";
import { getUserColumns, getUserDisplayName } from "./User.columns";
import UserForm, { type UserFormMode } from "./UserForm";
import type { User } from "./User.types";
import type { BulkSelection } from "@/lib/query/listTypes";

/**
 * Users module (STANDARDS.md §12 step 3c). Users are removed, never deleted: a removed user
 * moves to the Removed tab, cannot sign in, and can be restored at any time.
 */
const UserList = () => {
  const { t } = useTranslation();
  const { isOpen, openModal, closeModal } = useModal();

  const [active, setActive] = useState<User | null>(null);
  const [formMode, setFormMode] = useState<UserFormMode>("create");
  const [pendingRemove, setPendingRemove] = useState<{
    selection: BulkSelection;
    count: number;
    names: string[];
  } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    ids: string[];
    names: string[];
  } | null>(null);
  const [audited, setAudited] = useState<AuditedRecord | null>(null);
  // Set instead of active/formMode while the multi-record Copy/View/Edit steppers are open.
  const [copyIds, setCopyIds] = useState<string[] | null>(null);
  const [viewIds, setViewIds] = useState<string[] | null>(null);
  const [editIds, setEditIds] = useState<string[] | null>(null);

  const table = useServerTable<User>({
    entity: "user",
    queryKey: userKeys.all,
    fetchList: fetchUserList
  });

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const bulkCopy = useBulkCopyUser();
  const bulkRemove = useBulkRemoveUser();
  const bulkRestore = useBulkRestoreUser();
  const bulkUpdate = useBulkUpdateUser();
  const busy =
    createUser.isPending ||
    updateUser.isPending ||
    bulkCopy.isPending ||
    bulkRemove.isPending ||
    bulkRestore.isPending ||
    bulkUpdate.isPending;

  const columnDefs = useMemo(() => getUserColumns({ t }), [t]);

  const openForm = (mode: UserFormMode, user: User | null) => {
    setFormMode(mode);
    setActive(user);
    openModal();
  };

  const openCopy = (ids: string[]) => {
    setCopyIds(ids);
    openModal();
  };

  const openView = (ids: string[]) => {
    setViewIds(ids);
    openModal();
  };

  const openEdit = (ids: string[]) => {
    setEditIds(ids);
    openModal();
  };

  const handleCloseForm = () => {
    closeModal();
    setActive(null);
    setFormMode("create");
    setCopyIds(null);
    setViewIds(null);
    setEditIds(null);
  };

  const handleSave = async (payload: Record<string, unknown>) => {
    if (active) {
      await updateUser.mutateAsync({ id: active.id, payload });
    } else {
      await createUser.mutateAsync(payload);
    }
    handleCloseForm();
  };

  const handleSaveCopies = async (records: Record<string, unknown>[]) => {
    await bulkCopy.mutateAsync(records);
    handleCloseForm();
    table.clearSelection();
  };

  const handleSaveEdits = async (
    updates: { id: string; payload: Record<string, unknown> }[]
  ) => {
    await bulkUpdate.mutateAsync(updates);
    handleCloseForm();
    table.clearSelection();
  };

  // Each tab is a server-side status filter.
  const tabs = useMemo<DataTableTab[]>(
    () => [
      { key: "all", label: "All", filter: { status: undefined } },
      { key: "active", label: t("active"), filter: { status: "active" } },
      { key: "inactive", label: t("inactive"), filter: { status: "disabled" } },
      { key: "removed", label: t("removed"), filter: { status: "removed" } }
    ],
    [t]
  );

  const namesOf = useCallback(
    (ids: string[]) =>
      table.rows
        .filter((row) => ids.includes(row.id))
        .map((row) => getUserDisplayName(row)),
    [table.rows]
  );

  const bulkActions = useMemo<DataTableBulkAction[]>(
    () => [
      {
        key: "view",
        label: (count) => (count > 1 ? "View users" : "View user"),
        icon: EyeIcon,
        variant: "outline",
        permission: "VIEW:USER",
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast("Select checkboxes to view multiple records.", "error");
            return;
          }
          openView(selection.ids);
        }
      },
      {
        key: "copy",
        label: (count) => (count > 1 ? "Copy users" : "Copy user"),
        icon: CopyIcon,
        variant: "outline",
        permission: "CREATE:USER",
        hidden: (rows) => rows.some((row) => row.isRemoved),
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast("Select checkboxes to copy multiple records.", "error");
            return;
          }
          openCopy(selection.ids);
        }
      },
      {
        key: "edit",
        label: (count) => (count > 1 ? "Edit users" : "Edit user"),
        icon: PencilIcon,
        variant: "outline",
        permission: "UPDATE:USER",
        hidden: (rows) => rows.some((row) => row.isRemoved),
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast("Select checkboxes to edit multiple records.", "error");
            return;
          }
          openEdit(selection.ids);
        }
      },
      {
        key: "restore",
        label: (count) => (count > 1 ? "Restore users" : "Restore user"),
        icon: CopyIcon,
        variant: "outline",
        permission: "UPDATE:USER",
        hidden: (rows) => !rows.some((row) => row.isRemoved),
        onClick: (selection) => {
          if (selection.mode !== "ids") {
            toast("Select checkboxes to restore multiple records.", "error");
            return;
          }
          setPendingRestore({
            ids: selection.ids,
            names: namesOf(selection.ids)
          });
        }
      },
      {
        key: "remove",
        label: (count) => (count > 1 ? "Remove users" : "Remove user"),
        icon: TrashBinIcon,
        variant: "destructive",
        permission: "DELETE:USER",
        hidden: (rows) => rows.some((row) => row.isRemoved),
        onClick: (selection, count) =>
          setPendingRemove({
            selection,
            count,
            names: selection.mode === "ids" ? namesOf(selection.ids) : []
          })
      }
    ],
    [namesOf]
  );

  const rowActions = useMemo<AppDataTableRowAction<User>[]>(
    () => [
      {
        key: "view",
        label: "View user",
        icon: EyeIcon,
        placement: "inline",
        permission: "VIEW:USER",
        onClick: (user) => openForm("view", user)
      },
      {
        key: "edit",
        label: "Edit user",
        icon: PencilIcon,
        placement: "inline",
        permission: "UPDATE:USER",
        hidden: (user) => Boolean(user.isRemoved),
        onClick: (user) => openForm("edit", user)
      },
      {
        key: "copy",
        label: "Copy user",
        icon: CopyIcon,
        placement: "menu",
        permission: "CREATE:USER",
        hidden: (user) => Boolean(user.isRemoved),
        onClick: (user) => openCopy([user.id])
      },
      {
        key: "audit",
        label: "Audit trail",
        icon: TimeIcon,
        placement: "menu",
        permission: "VIEW:USER",
        onClick: (user) =>
          setAudited({ id: user.id, label: getUserDisplayName(user) })
      },
      {
        key: "restore",
        label: "Restore user",
        icon: CopyIcon,
        placement: "menu",
        permission: "UPDATE:USER",
        hidden: (user) => !user.isRemoved,
        onClick: (user) =>
          setPendingRestore({
            ids: [user.id],
            names: [getUserDisplayName(user)]
          })
      },
      {
        key: "remove",
        label: "Remove user",
        icon: TrashBinIcon,
        placement: "menu",
        tone: "danger",
        permission: "DELETE:USER",
        hidden: (user) => Boolean(user.isRemoved),
        onClick: (user) =>
          setPendingRemove({
            selection: { mode: "ids", ids: [user.id] },
            count: 1,
            names: [getUserDisplayName(user)]
          })
      },
      {
        key: "reset-password",
        label: "Reset password",
        icon: LockIcon,
        placement: "menu",
        permission: "UPDATE:USER",
        hidden: (user) => Boolean(user.isRemoved),
        onClick: () => {
          toast(
            "Reset password will be connected when the API is ready.",
            "success"
          );
        }
      }
    ],
    [openForm]
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-var(--app-chrome-h))] min-h-0">
      <DataTable<User>
        table={table}
        columnDefs={columnDefs}
        tableName={t("users")}
        searchPlaceholder="Search users…"
        enableSelection
        fillAvailableHeight
        busy={busy}
        tabs={tabs}
        defaultTabKey="all"
        rowActions={rowActions}
        bulkActions={bulkActions}
        toolbarActions={[
          {
            key: "create",
            label: "New user",
            icon: PlusIcon,
            variant: "primary",
            permission: [
              "CREATE:USER",
              "VIEW:DEPARTMENT",
              "VIEW:DESIGNATION",
              "VIEW:LOCATION"
            ],
            permissionLogic: "all",
            onClick: () => openForm("create", null)
          }
        ]}
        emptyState={{ title: t("noAdminsFound") }}
      />

      <Modal
        isOpen={isOpen}
        onClose={handleCloseForm}
        className="m-4 max-h-[calc(100dvh-2rem)] max-w-[1000px] overflow-hidden bg-white text-gray-900 dark:bg-gray-900 dark:text-white"
      >
        {copyIds ? (
          <CopyStepper<User, Record<string, unknown>>
            ids={copyIds}
            fetchById={fetchUserById}
            FormComponent={UserForm}
            onSaveAll={handleSaveCopies}
            // An email and password can't be made up for a copy nobody opened.
            dropNeverOpened
            onClose={handleCloseForm}
            saving={bulkCopy.isPending}
            entityLabel={t("user")}
          />
        ) : viewIds ? (
          <ViewStepper<User>
            ids={viewIds}
            fetchById={fetchUserById}
            FormComponent={UserForm}
            onClose={handleCloseForm}
            entityLabel={t("user")}
          />
        ) : editIds ? (
          <EditStepper<User, Record<string, unknown>>
            ids={editIds}
            fetchById={fetchUserById}
            FormComponent={UserForm}
            onSaveAll={handleSaveEdits}
            onClose={handleCloseForm}
            saving={bulkUpdate.isPending}
            entityLabel={t("user")}
          />
        ) : (
          <UserForm
            mode={formMode}
            initialData={active}
            onClose={handleCloseForm}
            onSubmit={handleSave}
            submitting={createUser.isPending || updateUser.isPending}
          />
        )}
      </Modal>

      <AdminAuditDialog
        route="/auth/users"
        queryKey={userKeys.all}
        record={audited}
        onClose={() => setAudited(null)}
      />

      <ConfirmDialog
        isOpen={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        loading={bulkRemove.isPending}
        items={pendingRemove?.names}
        requireReason
        confirmLabel={t("limsRemove")}
        description={`Remove ${
          (pendingRemove?.count ?? 0) > 1
            ? `these ${pendingRemove?.count} users`
            : "this user"
        }? They will not be able to sign in. You can restore them at any time from the Removed tab.`}
        onConfirm={async (changeReason) => {
          if (pendingRemove) {
            await bulkRemove.mutateAsync({
              selection: pendingRemove.selection,
              changeReason
            });
            table.clearSelection();
          }
          setPendingRemove(null);
        }}
      />

      <ConfirmDialog
        isOpen={pendingRestore !== null}
        onClose={() => setPendingRestore(null)}
        loading={bulkRestore.isPending}
        items={pendingRestore?.names}
        requireReason
        tone="default"
        confirmLabel={t("limsRestore")}
        description={
          (pendingRestore?.ids.length ?? 0) > 1
            ? `Restore these ${pendingRestore?.ids.length} users?`
            : "Restore this user?"
        }
        onConfirm={async (changeReason) => {
          if (pendingRestore) {
            await bulkRestore.mutateAsync({
              ids: pendingRestore.ids,
              changeReason
            });
            table.clearSelection();
          }
          setPendingRestore(null);
        }}
      />
    </div>
  );
};

export default UserList;
