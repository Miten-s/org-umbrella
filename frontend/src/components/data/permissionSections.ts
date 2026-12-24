import type { TFunction } from "i18next";
import { buildNavItems } from "@/components/layout/navConfig";

export interface PermissionItem {
  /** Full permission name, e.g. "LIMS:CREATE:GROUP". */
  key: string;
  action: string;
}

export interface PermissionEntity {
  /** Service and entity, e.g. "LIMS:GROUP" ("USER" exists in every service). */
  key: string;
  label: string;
  items: PermissionItem[];
}

export interface PermissionSection {
  key: string;
  /** Menu group the entities sit under; null for full access. */
  title: string | null;
  entities: PermissionEntity[];
}

const ACTION_ORDER = ["VIEW", "CREATE", "UPDATE", "DELETE"];
const FULL_ACCESS = "ALL";

/** "ACTION:ENTITY" or "<PREFIX>:ACTION:ENTITY" (e.g. "LIMS:CREATE:ROLE"). */
const parsePermission = (permission: string) => {
  const parts = permission.split(":");
  const [prefix, action, entity] =
    parts.length >= 3 ? parts : ["", parts[0], parts[1]];
  if (!action || !entity) return null;
  // Full access is stored as "LIMS:OPERATE:ALL" or a bare "OPERATE:ALL".
  return {
    action,
    entity,
    entityKey: entity === FULL_ACCESS ? FULL_ACCESS : `${prefix}:${entity}`
  };
};

/** "ASSIGNMENT_GROUP" -> "Assignment Group". */
const humanize = (entity: string) =>
  entity
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const actionRank = (action: string) => {
  const rank = ACTION_ORDER.indexOf(action);
  return rank === -1 ? ACTION_ORDER.length : rank;
};

/** Permissions arranged and named the way the menus are: Access Control -> Lab Groups ->
 * Create. Anything with no menu entry of its own is listed last, under "Other". */
export const buildPermissionSections = (
  permissions: string[],
  t: TFunction,
  entityLabels: Record<string, string> = {}
): PermissionSection[] => {
  const byEntity = new Map<string, PermissionEntity>();
  for (const permission of new Set(permissions)) {
    const parsed = parsePermission(permission);
    if (!parsed) continue;
    const entity = byEntity.get(parsed.entityKey) ?? {
      key: parsed.entityKey,
      label:
        parsed.entity === FULL_ACCESS
          ? t("permissionFullAccess")
          : (entityLabels[parsed.entity] ?? humanize(parsed.entity)),
      items: []
    };
    entity.items.push({ key: permission, action: parsed.action });
    byEntity.set(parsed.entityKey, entity);
  }
  for (const entity of byEntity.values())
    entity.items.sort((a, b) => actionRank(a.action) - actionRank(b.action));

  const sections: PermissionSection[] = [];
  const take = (key: string) => {
    const entity = byEntity.get(key);
    byEntity.delete(key);
    return entity;
  };

  const fullAccess = take(FULL_ACCESS);
  if (fullAccess)
    sections.push({ key: FULL_ACCESS, title: null, entities: [fullAccess] });

  for (const service of buildNavItems(t)) {
    const groups =
      service.groups ??
      (service.subItems
        ? [{ name: service.name, subItems: service.subItems }]
        : []);
    for (const group of groups) {
      const entities = group.subItems.flatMap((page) => {
        // A page is gated by VIEW on its entity, which says whose permissions it stands for.
        const parsed = parsePermission(page.permissions?.[0] ?? "");
        const entity = parsed && take(parsed.entityKey);
        return entity ? [{ ...entity, label: page.name }] : [];
      });
      if (entities.length)
        sections.push({
          key: `${service.service}:${group.name}`,
          title: group.name,
          entities
        });
    }
  }

  if (byEntity.size)
    sections.push({
      key: "other",
      title: sections.length ? t("permissionOther") : null,
      entities: [...byEntity.values()]
    });
  return sections;
};

/** Ticks or unticks permissions, keeping them usable: a record cannot be created, changed or
 * removed by someone who cannot open its page, so any of those brings View along, and
 * dropping View drops them. */
export const togglePermissions = (
  selected: string[],
  entity: PermissionEntity,
  keys: string[],
  on: boolean
): string[] => {
  const view = entity.items.find((item) => item.action === "VIEW")?.key;
  if (on) {
    const wanted = view ? [view, ...keys] : keys;
    return [...new Set([...selected, ...wanted])];
  }
  const dropped =
    view && keys.includes(view) ? entity.items.map((item) => item.key) : keys;
  return selected.filter((key) => !dropped.includes(key));
};
