import {
  Controller,
  type Control,
  type FieldValues,
  type Path
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import Label from "@/components/common/form/Label";
import AsyncSelect from "@/components/data/AsyncSelect";
import { useLimsInspectionPlanOptions } from "@/pages/lims/inspection-plans/LimsInspectionPlan.queries";

interface Props<T extends FieldValues> {
  control: Control<T>;
  name?: Path<T>;
  disabled?: boolean;
  initial?: { id: string; inspectionId?: string; name?: string } | null;
  /** The name a Sample Template gave this field. */
  label?: string;
}

/** Attaching a plan starts its approval on save; leaving it empty gives the no-plan status. */
function InspectionPlanField<T extends FieldValues>({
  control,
  name = "inspectionPlan" as Path<T>,
  disabled,
  initial,
  label
}: Props<T>) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <Label required={false}>{label ?? t("limsInspectionPlan")}</Label>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <AsyncSelect
            useOptions={useLimsInspectionPlanOptions}
            value={field.value ?? ""}
            onChange={field.onChange}
            disabled={disabled}
            placeholder={t("select", { entity: t("limsInspectionPlan") })}
            initialSelectedOptions={
              initial?.id
                ? [
                    {
                      value: initial.id,
                      label:
                        [initial.inspectionId, initial.name]
                          .filter(Boolean)
                          .join(" · ") || initial.id
                    }
                  ]
                : undefined
            }
          />
        )}
      />
    </div>
  );
}

export default InspectionPlanField;
