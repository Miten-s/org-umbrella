import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { NavItem } from "./navConfig";
import { pathOf } from "./navPath";

/** The path of the page being viewed, just under the header. */
const ModulePath = ({ item }: { item: NavItem | undefined }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const crumbs = pathOf(item, pathname, t("dashboard"));
  if (!crumbs.length) return null;

  return (
    <nav
      aria-label={t("navPath")}
      className="border-t border-gray-100 px-4 py-1.5 dark:border-gray-800 md:px-6"
    >
      <ol className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500 dark:text-gray-400">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={`${index}-${crumb.label}`}>
              {index ? (
                <li aria-hidden className="text-gray-400">
                  →
                </li>
              ) : null}
              <li>
                {crumb.to && crumb.to !== pathname ? (
                  <Link
                    to={crumb.to}
                    className={`hover:text-brand-600 hover:underline dark:hover:text-brand-400 ${
                      last ? "font-medium text-gray-800 dark:text-gray-200" : ""
                    }`}
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? "page" : undefined}
                    className={
                      last ? "font-medium text-gray-800 dark:text-gray-200" : ""
                    }
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

export default ModulePath;
