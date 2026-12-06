import ApprovalsPage from "./ApprovalsPage";

/** Every record that has entered an approval cycle, finished or not. */
const AllApprovalsPage = () => (
  <ApprovalsPage
    scope="all"
    titleKey="approvalAllApprovals"
    hintKey="approvalAllApprovalsHint"
  />
);

export default AllApprovalsPage;
