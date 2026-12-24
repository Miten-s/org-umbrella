import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Checkbox from "@/components/common/form/input/Checkbox";
import Label from "@/components/common/form/Label";
import {
  buildPermissionSections,
  togglePermissions,
  type PermissionItem
} from "./permissionSections";

/** Shared "pick from the seeded catalog" permission checklist, laid out like the menus —
 * assigns a subset of the backend-seeded catalog to a role, never creates permissions itself. */

interface PermissionPickerProps {
  /** Full seeded catalog (permission strings), e.g. from LIMS_PERMISSIONS / GXP_PERMISSIONS. */
  allPermissions: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  label?: string;
  error?: string;
  /** Entity code → display name from the backend catalogue, for entities without a menu entry.
   * Without it, the code itself is humanized. */
  entityLabels?: Record<string, string>;
  /** Permission code → display name, used for non-CRUD actions (e.g. OPERATE:ALL). */
  permissionLabels?: Record<string, string>;
}

const CRUD_ACTIONS = ["VIEW", "CREATE", "UPDATE", "DELETE"];

const PermissionPicker = ({
  allPermissions,
  selected,
  onChange,
  disabled = false,
  label = "Permissions",
  error,
  entityLabels,
  permissionLabels
}: PermissionPickerProps) => {
  const { t } = useTranslation();
  const sections = useMemo(
    () => buildPermissionSections(allPermissions, t, entityLabels),
    [allPermissions, t, entityLabels]
  );
  const isOn = (key: string) => selected.includes(key);

  const itemLabel = (item: PermissionItem) =>
    !CRUD_ACTIONS.includes(item.action) && permissionLabels?.[item.key]
      ? permissionLabels[item.key]
      : item.action.charAt(0).toUpperCase() +
        item.action.slice(1).toLowerCase();

  const allOn = allPermissions.length > 0 && allPermissions.every(isOn);

  return (
    <div>
      <Label className="block">{label}</Label>

      <Checkbox
        label="Select All Permissions"
        checked={allOn}
        disabled={disabled || allPermissions.length === 0}
        onChange={() =>
          onChange(
            allOn
              ? selected.filter((key) => !allPermissions.includes(key))
              : [...new Set([...selected, ...allPermissions])]
          )
        }
        className="flex"
      />

      {error ? (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <div className="mt-4 space-y-6">
        {sections.map((section) => (
          <section key={section.key} aria-label={section.title ?? undefined}>
            {section.title ? (
              <h3 className="mb-3 border-b border-gray-200 pb-1.5 text-sm font-semibold text-gray-900 dark:border-gray-700 dark:text-white">
                {section.title}
              </h3>
            ) : null}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
              {section.entities.map((entity) => {
                const keys = entity.items.map((item) => item.key);
                const entityOn = keys.every(isOn);
                return (
                  <div
                    key={entity.key}
                    className="min-w-0 rounded-lg border border-gray-200 bg-gray-50 p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900"
                  >
                    <Checkbox
                      label={entity.label}
                      checked={entityOn}
                      disabled={disabled}
                      onChange={() =>
                        onChange(
                          togglePermissions(selected, entity, keys, !entityOn)
                        )
                      }
                      className="mb-3 font-medium"
                      labelClassName="min-w-0 whitespace-normal break-words leading-5"
                    />
                    <div className="mt-2 space-y-2 pl-2">
                      {entity.items.map((item) => (
                        <Checkbox
                          key={item.key}
                          label={itemLabel(item)}
                          checked={isOn(item.key)}
                          disabled={disabled}
                          onChange={() =>
                            onChange(
                              togglePermissions(
                                selected,
                                entity,
                                [item.key],
                                !isOn(item.key)
                              )
                            )
                          }
                          labelClassName="whitespace-normal break-words leading-5"
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default PermissionPicker;
