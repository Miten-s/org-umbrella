import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDownIcon, ChevronLeftIcon } from "@/public/icons";
import type { NavItem, SubItem } from "./navConfig";

const isUnder = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`);

interface MenuGroup {
  key: string;
  name: string;
  icon?: ReactNode;
  items: SubItem[];
}

/** A service's entries as menu groups: one per group (Access, Setup…), or one for a flat list. */
const menuGroupsOf = (item: NavItem): MenuGroup[] =>
  item.groups?.length
    ? item.groups
        .filter((group) => group.subItems.length)
        .map((group) => ({
          key: group.name,
          name: group.name,
          icon: group.icon,
          items: group.subItems
        }))
    : item.subItems?.length
      ? [
          {
            key: item.name,
            name: item.name,
            icon: item.icon,
            items: item.subItems
          }
        ]
      : [];

/**
 * A service's whole menu behind one header button.
 *
 * Seven groups laid out across the header crowded it, so they live in a
 * single dropdown instead: the groups in a column on the left, and the
 * hovered group's pages cascading out to its right. The grouping itself,
 * the routes and the permission filtering are untouched — the nav is handed
 * groups that `useNavItems` has already filtered, so nothing here can widen
 * what a user may see.
 */
const ServiceMenu = ({
  item,
  groups
}: {
  item: NavItem;
  groups: MenuGroup[];
}) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  /** The group holding the page being viewed, so the menu opens where the user is. */
  const currentKey = useMemo(
    () =>
      groups.find((group) =>
        group.items.some((entry) => isUnder(pathname, entry.path))
      )?.key,
    [groups, pathname]
  );

  const [hovered, setHovered] = useState<string | undefined>(undefined);
  const [hoveredPage, setHoveredPage] = useState<string | undefined>(undefined);
  const active =
    groups.find((group) => group.key === (hovered ?? currentKey)) ?? groups[0];
  const page = active?.items.find((entry) => entry.path === hoveredPage);

  // Closes on navigation, Escape, or a click elsewhere.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) {
      setHovered(undefined);
      setHoveredPage(undefined);
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
          currentKey
            ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
            : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
        }`}
      >
        {item.icon ? (
          <span className="flex h-5 w-5 items-center [&>svg]:h-5 [&>svg]:w-5">
            {item.icon}
          </span>
        ) : null}
        {t("navMenu")}
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="absolute left-0 top-full z-[60] pt-1">
          <div className="flex overflow-hidden rounded-xl border border-gray-200 bg-white shadow-theme-lg dark:border-gray-800 dark:bg-gray-900">
            {/* The seven groups, one per row. */}
            <div
              role="menu"
              aria-label={item.name}
              className="w-60 shrink-0 border-r border-gray-200 p-2 dark:border-gray-800"
            >
              {groups.map((group) => {
                const isActive = group.key === active?.key;
                return (
                  <button
                    key={group.key}
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={isActive}
                    // Focus opens the submenu too, so the keyboard reaches it.
                    onMouseEnter={() => {
                      setHovered(group.key);
                      setHoveredPage(undefined);
                    }}
                    onFocus={() => {
                      setHovered(group.key);
                      setHoveredPage(undefined);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                      isActive
                        ? "bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-white"
                        : group.key === currentKey
                          ? "font-medium text-brand-600 dark:text-brand-400"
                          : "text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {group.icon ? (
                      <span className="flex h-5 w-5 shrink-0 items-center [&>svg]:h-5 [&>svg]:w-5">
                        {group.icon}
                      </span>
                    ) : null}
                    <span className="flex-1 whitespace-nowrap">
                      {group.name}
                    </span>
                    <ChevronLeftIcon className="h-4 w-4 shrink-0 rotate-180 opacity-60" />
                  </button>
                );
              })}
            </div>

            {/* The hovered group's pages. */}
            <div role="menu" aria-label={active?.name} className="min-w-56 p-2">
              {active?.items.map((entry) => {
                const current = isUnder(pathname, entry.path);
                const showing = entry.path === hoveredPage;
                return (
                  <button
                    key={entry.path}
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={showing}
                    onMouseEnter={() => setHoveredPage(entry.path)}
                    onFocus={() => setHoveredPage(entry.path)}
                    className={`flex w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${
                      showing
                        ? "bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-white"
                        : current
                          ? "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                          : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="flex-1">{entry.name}</span>
                    <ChevronLeftIcon className="h-4 w-4 shrink-0 rotate-180 opacity-60" />
                  </button>
                );
              })}
            </div>

            {/* What you can do with the hovered page. "Add" appears only
                where the module has a record page and the user holds
                CREATE — `filterSubItems` has already stripped the rest. */}
            {page ? (
              <div
                role="menu"
                aria-label={page.name}
                className="min-w-40 border-l border-gray-200 p-2 dark:border-gray-800"
              >
                <Link
                  to={page.path}
                  role="menuitem"
                  className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                >
                  {t("navOpen")}
                </Link>
                {page.addPath ? (
                  <Link
                    to={page.addPath}
                    role="menuitem"
                    className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                  >
                    {t("navAdd")}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** The current service's menu, as one dropdown on wide screens. */
export const HeaderNav = ({ item }: { item: NavItem | undefined }) => {
  const groups = item ? menuGroupsOf(item) : [];
  if (!item || !groups.length) return null;
  return (
    <nav aria-label={item.name} className="hidden items-center lg:flex">
      <ServiceMenu item={item} groups={groups} />
    </nav>
  );
};

/** The same menus stacked, for narrow screens; toggled from the header. */
export const MobileNav = ({
  item,
  onNavigate
}: {
  item: NavItem | undefined;
  onNavigate: () => void;
}) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const groups = item ? menuGroupsOf(item) : [];
  if (!groups.length)
    return (
      <p className="px-4 py-3 text-sm text-gray-500">{t("navPickService")}</p>
    );
  return (
    <nav
      aria-label={item?.name}
      className="max-h-[70vh] space-y-3 overflow-y-auto px-4 py-3 lg:hidden"
    >
      {groups.map((group) => (
        <div key={group.key}>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
            {group.name}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {group.items.map((entry) => (
              <Link
                key={entry.path}
                to={entry.path}
                onClick={onNavigate}
                className={`rounded-lg px-3 py-2 text-sm ${
                  isUnder(pathname, entry.path)
                    ? "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                    : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                }`}
              >
                {entry.name}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
};
