import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageUrl } from "@/types/utils.types";
import { useAuth } from "@/context/AuthContext";
import { ADMIN_PERMISSIONS, hasPermission } from "@/utils/permissions";
import { HeaderNav, MobileNav } from "./HeaderNav";
import { serviceOf, useNavItems } from "./navConfig";
import ModulePath from "./ModulePath";
import { serviceHomeOf } from "./navPath";
import { usePublishedHeight } from "@/hooks/usePublishedHeight";

/** The app bar: logo, the current service's name, that service's menus spread across, and the
 * path of the page below them. Other services' menus stay out of the way. */
const AppHeader: React.FC = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const navItems = useNavItems();
  const service = serviceOf(pathname);
  const current = service
    ? navItems.find((item) => item.service === service)
    : undefined;
  const serviceHome = serviceHomeOf(service);
  const canSeeDashboard = hasPermission(user, ADMIN_PERMISSIONS.VIEW_DASHBOARD);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => setMobileOpen(false), [pathname]);

  // Workspace pages pin their own header just below this bar, whatever height it has.
  const headerRef = usePublishedHeight<HTMLElement>("--app-header-h");

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-[9] w-full print:hidden border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex items-center gap-3 px-4 py-2 md:px-6">
        <Link
          to={canSeeDashboard ? PageUrl.Dashboard.path : "/"}
          className="flex shrink-0 items-center gap-2.5"
          aria-label={t("dashboard")}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden
            >
              <path d="M3 13a9 9 0 0 1 18 0H3Zm9 0v5a2.5 2.5 0 1 1-5 0M12 3v1" />
            </svg>
          </span>
          <span className="hidden text-sm font-bold tracking-[0.12em] text-gray-900 dark:text-white sm:inline">
            UMBRELLA
          </span>
        </Link>

        {current ? (
          serviceHome ? (
            <Link
              to={serviceHome}
              className="shrink-0 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
            >
              {current.name}
            </Link>
          ) : (
            <span className="shrink-0 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
              {current.name}
            </span>
          )
        ) : null}

        <div className="min-w-0 flex-1">
          <HeaderNav item={current} />
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          {current ? (
            <button
              type="button"
              aria-label={t("navOpenMenu")}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 text-gray-600 dark:border-gray-800 dark:text-gray-300"
            >
              <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden>
                <path
                  d="M1 1h16M1 7h16M1 13h16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
      <ModulePath item={current} />
      {mobileOpen ? (
        <div className="border-t border-gray-200 dark:border-gray-800 lg:hidden">
          <MobileNav item={current} onNavigate={() => setMobileOpen(false)} />
        </div>
      ) : null}
    </header>
  );
};

export default AppHeader;
