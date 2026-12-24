import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { GridIcon } from "@/public/icons";
import { PageUrl } from "@/types/utils.types";
import { useAuth } from "@/context/AuthContext";
import { usePublishedHeight } from "@/hooks/usePublishedHeight";
import { ADMIN_PERMISSIONS, hasPermission } from "@/utils/permissions";
import NotificationDropdown from "../header/NotificationDropdown";
import UserDropdown from "../header/UserDropdown";
import LanguageDropdown from "../header/LanguageDropdown";
import { ThemeToggleButton } from "../common/ThemeToggleButton";
import CommandPalette from "./CommandPalette";

/** The bar along the bottom: the signed-in user on the left, search and tools on the right.
 * The header is left to the service's menus. */
const AppFooter: React.FC = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const ref = usePublishedHeight<HTMLElement>("--app-footer-h");

  return (
    <footer
      ref={ref}
      aria-label={t("navTools")}
      className="sticky bottom-0 z-[9] flex w-full print:hidden items-center justify-between gap-3 border-t border-gray-200 bg-white px-4 py-1.5 dark:border-gray-800 dark:bg-gray-900 md:px-6"
    >
      <UserDropdown />
      <div className="flex shrink-0 items-center gap-2">
        <CommandPalette />
        {hasPermission(user, ADMIN_PERMISSIONS.VIEW_DASHBOARD) ? (
          <Link
            to={PageUrl.Dashboard.path}
            title={t("navAllServices")}
            aria-label={t("navAllServices")}
            className={`flex h-11 items-center gap-2 rounded-lg border px-3 text-sm font-medium ${
              pathname === PageUrl.Dashboard.path
                ? "border-brand-300 bg-brand-50 text-brand-600 dark:border-brand-500/40 dark:bg-brand-500/15 dark:text-brand-400"
                : "border-gray-200 text-gray-700 hover:bg-gray-100 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
            }`}
          >
            <GridIcon className="h-5 w-5" />
            <span className="hidden xl:inline">{t("navAllServices")}</span>
          </Link>
        ) : null}
        <ThemeToggleButton />
        <NotificationDropdown />
        <LanguageDropdown />
      </div>
    </footer>
  );
};

export default AppFooter;
