import { useTranslation } from "react-i18next";
import { getImageUrl } from "@/services/utils.service";
import { usePlatformUserDetails } from "./LimsUser.options";

/** The person behind a Lab User as the main application records them. Read-only: contact
 * details and signature are changed there, and always shown here as they are now. */
const PlatformUserPanel = ({ userId }: { userId?: string }) => {
  const { t } = useTranslation();
  const { data: user, isLoading, isError } = usePlatformUserDetails(userId);

  if (!userId) return null;

  const details = user
    ? [
        [t("fullName"), user.fullName || user.name],
        [t("email"), user.email],
        [t("phone"), user.phone],
        [t("userType"), user.userType],
        [t("department"), user.department],
        [t("designation"), user.designation],
        [t("location"), user.location],
        [t("status"), user.status === "active" ? t("active") : t("inactive")]
      ]
    : [];
  const signatureUrl = getImageUrl(user?.signature);

  return (
    <section
      aria-label={t("limsUserMainAppDetails")}
      className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50"
    >
      <h3 className="text-sm font-semibold">{t("limsUserMainAppDetails")}</h3>
      {isLoading ? (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {t("loading")}
        </p>
      ) : isError || !user ? (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {t("limsUserMainAppUnavailable")}
        </p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-gray-500 dark:text-gray-400">
                  {label}
                </dt>
                <dd className="break-words text-sm">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t("limsSignature")}
            </p>
            {signatureUrl ? (
              <img
                src={signatureUrl}
                alt={t("limsSignature")}
                className="mt-1 h-20 max-w-full rounded-lg border border-gray-200 bg-white object-contain p-1 dark:border-gray-700"
              />
            ) : (
              <p className="text-sm">{t("limsUserNoSignature")}</p>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default PlatformUserPanel;
