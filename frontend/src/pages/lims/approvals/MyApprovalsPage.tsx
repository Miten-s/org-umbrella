import ApprovalsPage from "./ApprovalsPage";

/** Everything waiting for the signed-in user's signature, across modules. */
const MyApprovalsPage = () => (
  <ApprovalsPage
    scope="my"
    titleKey="approvalMyApprovals"
    hintKey="approvalMyApprovalsHint"
  />
);

export default MyApprovalsPage;
