import AuditTrailDialog from "@/components/data/AuditTrailDialog";
import { useLimsAuditTrail } from "@/hooks/useLimsAuditTrail";
import api from "@/utils/axios.interceptor";

export interface AuditedRecord {
  id: string;
  label: string;
}

interface AdminAuditDialogProps {
  /** The module's list route, e.g. "/designations". */
  route: string;
  /** The module's React Query root, so saving a record refreshes its trail too. */
  queryKey: readonly unknown[];
  record: AuditedRecord | null;
  onClose: () => void;
}

/** Who changed a System IT Administration record, when, and what. */
const AdminAuditDialog = ({
  route,
  queryKey,
  record,
  onClose
}: AdminAuditDialogProps) => {
  const audit = useLimsAuditTrail({
    queryKey: [...queryKey, "audit"],
    fetchPage: async (id, signal, params) =>
      (await api.get(`${route}/${id}/audit`, { params, signal })).data,
    id: record?.id
  });

  return (
    <AuditTrailDialog
      isOpen={record !== null}
      onClose={onClose}
      recordLabel={record?.label}
      entries={audit.entries}
      loading={audit.isLoading}
      hasNextPage={audit.hasNextPage}
      isFetchingNextPage={audit.isFetchingNextPage}
      onLoadMore={() => void audit.fetchNextPage()}
    />
  );
};

export default AdminAuditDialog;
