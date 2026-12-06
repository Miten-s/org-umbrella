import ApprovalsPage from "./ApprovalsPage";

/** Steps naming one of this user's lab roles; any holder may sign. */
const GroupApprovalsPage = () => (
  <ApprovalsPage
    scope="group"
    titleKey="approvalGroupApprovals"
    hintKey="approvalGroupApprovalsHint"
  />
);

export default GroupApprovalsPage;
