import { AvatarCell } from "@/components/data/cells/AvatarCell";
import { StatusPill, statusTone } from "@/components/data/cells/StatusPill";
import { TruncateCell } from "@/components/data/cells/TruncateCell";
import type { ColDef, ICellRendererParams } from "ag-grid-community";
import type { TFunction } from "i18next";
import type { User } from "./User.types";

export const getUserDisplayName = (user?: User | null) =>
  user?.fullName || user?.name || user?.email || "User";

const getUserStatusLabel = (t: TFunction, user?: User | null) => {
  if (user?.isRemoved) return t("removed");
  return user?.status === "active" ? t("active") : t("inactive");
};

/**
 * User column factory (STANDARDS.md §8) — shared cell renderers + the roles
 * "+N more" treatment. No inline cell JSX in the List.
 */
export const getUserColumns = ({ t }: { t: TFunction }): ColDef<User>[] => [
  {
    field: "fullName",
    headerName: t("fullName"),
    flex: 1.2,
    minWidth: 250,
    valueGetter: ({ data }) => getUserDisplayName(data),
    cellRenderer: (params: ICellRendererParams<User>) =>
      params.data ? (
        <AvatarCell
          label={getUserDisplayName(params.data)}
          fallbackInitial="U"
          size="sm"
          showAvatar
        />
      ) : null
  },
  {
    field: "email",
    headerName: t("email"),
    flex: 1.2,
    minWidth: 240,
    cellRenderer: (params: ICellRendererParams<User>) => (
      <TruncateCell value={params.value} />
    )
  },
  {
    field: "status",
    headerName: t("status"),
    minWidth: 128,
    maxWidth: 128,
    width: 128,
    valueGetter: ({ data }) => getUserStatusLabel(t, data),
    cellRenderer: (params: ICellRendererParams<User>) => (
      <StatusPill
        label={getUserStatusLabel(t, params.data)}
        tone={statusTone(
          params.data?.status === "active" && !params.data.isRemoved
        )}
      />
    )
  }
];
