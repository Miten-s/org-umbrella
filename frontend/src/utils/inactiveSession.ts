import { AUTH_TOKEN_KEY, SYSTEM_ROUTES } from "./common.constants";

/** What backend answers, with a 401, once an account is made inactive or removed. */
export const ACCOUNT_INACTIVE_MESSAGE =
  "Your account is inactive. Please contact your administrator.";

const NOTICE_KEY = "signedOutNotice";

export const hasStoredToken = () =>
  Boolean(
    sessionStorage.getItem(AUTH_TOKEN_KEY) ??
    localStorage.getItem(AUTH_TOKEN_KEY)
  );

/** Signs out someone whose account was made inactive while they were working. */
export const endInactiveSession = () => {
  sessionStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_TOKEN_KEY);
  sessionStorage.setItem(NOTICE_KEY, ACCOUNT_INACTIVE_MESSAGE);
  window.location.href = SYSTEM_ROUTES.LOGIN;
};

/** The reason for a forced sign-out, shown once on the sign-in page. */
export const takeSignedOutNotice = () => {
  const notice = sessionStorage.getItem(NOTICE_KEY);
  sessionStorage.removeItem(NOTICE_KEY);
  return notice;
};
