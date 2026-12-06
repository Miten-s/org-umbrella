import ApprovalsPage from "./ApprovalsPage";

/** Steps naming this user personally — nobody else can sign them. */
const PersonalApprovalsPage = () => (
  <ApprovalsPage
    scope="personal"
    titleKey="approvalPersonalApprovals"
    hintKey="approvalPersonalApprovalsHint"
  />
);

export default PersonalApprovalsPage;
