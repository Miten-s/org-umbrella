import ApprovalsPage from "./ApprovalsPage";

/** Every approval still in flight across the lab, whoever it waits on. */
const InProgressApprovalsPage = () => (
  <ApprovalsPage
    scope="in-progress"
    titleKey="approvalInProgressApprovals"
    hintKey="approvalInProgressApprovalsHint"
  />
);

export default InProgressApprovalsPage;
