import { PageUrl } from "@/types/utils.types";
import type { NavItem, ServiceKey, SubItem } from "./navConfig";

export const isUnder = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`);

export interface MenuGroup {
  key: string;
  name: string;
  items: SubItem[];
}

/** A service's entries as menu groups: one per group (Access, Setup…), or one for a flat list. */
export const menuGroupsOf = (item: NavItem): MenuGroup[] =>
  (item.groups?.length ? item.groups : [item])
    .map(({ name, subItems }) => ({ key: name, name, items: subItems ?? [] }))
    .filter((group) => group.items.length);

export const serviceHomeOf = (service: ServiceKey | null) =>
  service === "lims"
    ? PageUrl.LIMSDashboard.path
    : service === "gxp"
      ? PageUrl.GXPDashboard.path
      : undefined;

export interface Crumb {
  label: string;
  to?: string;
}

/** Where a page sits in the menus: LIMS → Access Control → Lab Groups. A group is not a page,
 * so it carries no link. */
export const pathOf = (
  item: NavItem | undefined,
  pathname: string,
  dashboardLabel: string
): Crumb[] => {
  if (!item) return [];
  const home = serviceHomeOf(item.service);
  const service: Crumb = { label: item.name, to: home };
  if (pathname === home) return [service, { label: dashboardLabel }];
  for (const group of menuGroupsOf(item)) {
    const page = group.items.find((entry) => isUnder(pathname, entry.path));
    if (!page) continue;
    return [
      service,
      ...(item.groups?.length ? [{ label: group.name }] : []),
      { label: page.name, to: page.path }
    ];
  }
  return [service];
};
