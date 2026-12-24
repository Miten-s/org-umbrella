import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDownIcon } from "@/public/icons";
import type { NavItem } from "./navConfig";
import { isUnder, menuGroupsOf, type MenuGroup } from "./navPath";

const topLevelClass = (current: boolean) =>
  `flex h-9 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium transition-colors ${
    current
      ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
  }`;

/** One menu group in the header; its pages drop down below it, each a direct link. */
const GroupMenu = ({ group }: { group: MenuGroup }) => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = group.items.some((entry) => isUnder(pathname, entry.path));

  // Closes on navigation, Escape, or a click elsewhere.
  useEffect(() => setOpen(false), [pathname]);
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
      // Mouse only: a tap also reports an "enter", which the click would then undo.
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          // A mouse has already opened it by hovering, so its click keeps it open.
          const byMouse =
            (event.nativeEvent as PointerEvent).pointerType === "mouse";
          setOpen((prev) => byMouse || !prev);
        }}
        className={topLevelClass(current)}
      >
        {group.name}
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="absolute left-0 top-full z-[60] pt-1">
          <div
            role="menu"
            aria-label={group.name}
            className="min-w-56 rounded-xl border border-gray-200 bg-white p-2 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900"
          >
            {group.items.map((entry) => (
              <Link
                key={entry.path}
                to={entry.path}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`block whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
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
      ) : null}
    </div>
  );
};

/** The current service's menus, spread across the header on wide screens. A service without
 * groups (System IT Administration) shows its pages there directly. */
export const HeaderNav = ({ item }: { item: NavItem | undefined }) => {
  const { pathname } = useLocation();
  const groups = item ? menuGroupsOf(item) : [];
  if (!item || !groups.length) return null;
  return (
    <nav
      aria-label={item.name}
      className="hidden flex-wrap items-center gap-x-1 gap-y-1 lg:flex"
    >
      {item.groups?.length
        ? groups.map((group) => <GroupMenu key={group.key} group={group} />)
        : groups[0].items.map((entry) => {
            const current = isUnder(pathname, entry.path);
            return (
              <Link
                key={entry.path}
                to={entry.path}
                aria-current={current ? "page" : undefined}
                className={topLevelClass(current)}
              >
                {entry.name}
              </Link>
            );
          })}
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
