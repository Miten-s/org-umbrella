import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";

import Input from "@/components/common/form/input/InputField";
import DateField from "@/components/common/form/input/DateField";
import Label from "@/components/common/form/Label";
import Switch from "@/components/common/form/switch/Switch";
import { SelectDropdown } from "@/components/ui/dropdown/SelectDropdown";
import Button from "@/components/ui/button/Button";
import AsyncSelect from "@/components/data/AsyncSelect";

import { useLimsApprovedAnalysisOptions } from "@/pages/lims/analyses/LimsAnalysis.queries";
import { useLimsInstrumentOptions } from "@/pages/lims/instruments/LimsInstrument.queries";
import {
  useCalibrationStatusOptions,
  useCalibrationTypeOptions
} from "@/pages/lims/phrases/LimsPhrase.queries";
import { useLimsUserOptions } from "@/pages/lims/users/LimsUser.options";
import { isPayloadEqual } from "@/lib/formChangeDetection";
import { CALIBRATION_PLANS, nextDueDate } from "./calibrationPlan";
import {
  limsCalibrationSchema,
  limsCalibrationCopySchema,
  type LimsCalibrationFormValues
} from "./LimsCalibration.schema";
import type {
  LimsCalibration,
  LimsCalibrationPayload,
  LimsRef
} from "./LimsCalibration.types";

/** "copy" renders like "create" except the business ID starts blank (stays EDITABLE —
 * `applyBusinessId` only mints when empty, otherwise honors what the user typed). */
export type LimsCalibrationFormMode =
  "create" | "edit" | "view" | "copy" | "bulk-edit";

interface LimsCalibrationFormProps {
  mode?: LimsCalibrationFormMode;
  initialData?: LimsCalibration | null;
  onClose: () => void;
  onUnchanged?: () => void;
  onSubmit: (payload: LimsCalibrationPayload) => Promise<void> | void;
  submitting?: boolean;
  /** Overrides the submit button's label — CopyStepper uses this to say
   * "Next" on every step but the last, where the batch actually saves. */
  submitLabel?: string;
  /** Grays out the submit button without a spinner — EditStepper uses
   * this on the last step now that its own Save button lives outside it. */
  disabled?: boolean;
  /** Set on the `<form>` element so an outside button (CopyStepper's
   * header Next/Save) can submit it via `<Button form={formId}>`. */
  formId?: string;
  /** " (2 of 5)" appended after the title when Copy is reviewing more
   * than one record — undefined otherwise. */
  stepLabel?: string;
}

/** Seeds a dropdown label from the record's nested ref — no extra fetch. */
const seedOne = (ref: LimsRef | null | undefined) =>
  ref?.id && ref.name ? [{ value: ref.id, label: ref.name }] : undefined;

const LimsCalibrationForm = ({
  mode = "create",
  initialData,
  onClose,
  onUnchanged,
  onSubmit,
  submitting = false,
  submitLabel,
  disabled = false,
  formId,
  stepLabel
}: LimsCalibrationFormProps) => {
  const { t } = useTranslation();
  const isReadOnly = mode === "view";

  // Captured once per record — also the no-change baseline `submit` diffs
  // against, so Save is a no-op when nothing actually differs from it.
  const initialValues = useMemo<LimsCalibrationFormValues>(
    () => ({
      calibrationId: mode === "copy" ? "" : (initialData?.calibrationId ?? ""),
      calibrationName: initialData?.calibrationName ?? "",
      instrument: initialData?.instrument?.id ?? "",
      calibrationType: initialData?.calibrationType?.id ?? "",
      status: initialData?.status?.id ?? "",
      plan: initialData?.plan ?? "",
      planInterval: initialData?.planInterval
        ? String(initialData.planInterval)
        : "",
      tests: [...(initialData?.tests ?? [])]
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((row) => row.analysisId),
      planTime: initialData?.planTime ?? "",
      leadTimeValue: initialData?.leadTimeValue ?? "",
      leadTimeUnit: initialData?.leadTimeUnit ?? "",
      owner: initialData?.owner?.id ?? "",
      contractor: initialData?.contractor ?? "",
      lastMaintenanceDate: initialData?.lastMaintenanceDate ?? "",
      nextMaintenanceDate: initialData?.nextMaintenanceDate ?? "",
      autoLogin: initialData?.autoLogin ?? false
    }),
    [initialData, mode]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting }
  } = useForm<LimsCalibrationFormValues>({
    resolver: zodResolver(
      mode === "copy" ? limsCalibrationCopySchema : limsCalibrationSchema
    ),
    defaultValues: initialValues
  });

  const busy = submitting || isSubmitting;
  const plan = useWatch({ control, name: "plan" });
  const planUnit = CALIBRATION_PLANS.find((p) => p.value === plan)?.unitKey;

  /** The next date follows the frequency and the last date; it can still be typed over. */
  const updateNextDate = () => {
    const values = getValues();
    const next = nextDueDate(
      values.lastMaintenanceDate,
      values.plan,
      values.planInterval
    );
    if (next)
      setValue("nextMaintenanceDate", next, {
        shouldDirty: true,
        shouldValidate: true
      });
  };

  const text = (
    name: keyof LimsCalibrationFormValues,
    label: string,
    required = false,
    type = "text",
    forceDisabled = false
  ) => (
    <div className="min-w-0">
      <Label required={required}>{label}</Label>
      {type === "date" || type === "time" ? (
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <DateField
              mode={type}
              value={field.value as string}
              onChange={(value) => {
                field.onChange(value);
                if (name === "lastMaintenanceDate") updateNextDate();
              }}
              onBlur={field.onBlur}
              disabled={isReadOnly}
              error={!!errors[name]}
              hint={errors[name]?.message as string}
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          )}
        />
      ) : (
        <Input
          {...register(name)}
          upperCase={name === "calibrationId"}
          type={type}
          disabled={isReadOnly || forceDisabled}
          error={!!errors[name]}
          hint={errors[name]?.message as string}
          className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
      )}
    </div>
  );

  return (
    <div className="modal-scrollbar max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-3xl bg-white p-6 pr-7 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <form
        id={formId}
        onSubmit={handleSubmit((values) => {
          // Edit + nothing actually changed: skip the reason modal, update
          // call, and audit entry entirely — a no-op Save just closes.
          if (
            (mode === "edit" || mode === "bulk-edit") &&
            isPayloadEqual(values, initialValues)
          ) {
            (onUnchanged ?? onClose)();
            return;
          }
          onSubmit({
            ...values,
            planInterval:
              values.plan && values.planInterval
                ? Number(values.planInterval)
                : null,
            tests: (values.tests ?? []).map((analysisId, sortOrder) => ({
              analysisId,
              sortOrder
            }))
          });
        })}
        className="min-w-0 space-y-4"
      >
        <h2 className="text-xl font-semibold">
          {isReadOnly
            ? t("view", { entity: t("limsCalibration") })
            : mode === "copy"
              ? `${t("copyEntity", { entity: t("limsCalibration") })}${stepLabel ?? ""}`
              : initialData
                ? `${t("update", { entity: t("limsCalibration") })}${stepLabel ?? ""}`
                : t("create", { entity: t("limsCalibration") })}
        </h2>

        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          {text("calibrationId", t("limsCalibrationId"), true, "text")}
          {text("calibrationName", t("limsCalibrationName"), true, "text")}
          <div className="min-w-0">
            <Label required>{t("limsInstrument")}</Label>
            <Controller
              name="instrument"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useLimsInstrumentOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.instrument}
                  placeholder={t("select", { entity: t("limsInstrument") })}
                  initialSelectedOptions={seedOne(initialData?.instrument)}
                />
              )}
            />
            {errors.instrument ? (
              <p className="mt-1 text-xs text-red-500">
                {errors.instrument.message}
              </p>
            ) : null}
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("limsCalibrationType")}</Label>
            <Controller
              name="calibrationType"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useCalibrationTypeOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", {
                    entity: t("limsCalibrationType")
                  })}
                  initialSelectedOptions={seedOne(initialData?.calibrationType)}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("status")}</Label>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useCalibrationStatusOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("status") })}
                  initialSelectedOptions={seedOne(initialData?.status)}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label>{t("limsPlan")}</Label>
            <Controller
              name="plan"
              control={control}
              render={({ field }) => (
                <SelectDropdown
                  value={field.value ?? ""}
                  onChange={(value) => {
                    field.onChange(value);
                    updateNextDate();
                  }}
                  options={CALIBRATION_PLANS.map((p) => ({
                    label: t(p.labelKey),
                    value: p.value
                  }))}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsPlan") })}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label>{t("limsFrequency")}</Label>
            <Controller
              name="planInterval"
              control={control}
              render={({ field }) => (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {t("limsFrequencyEvery")}
                  </span>
                  <div className="w-28">
                    <Input
                      type="number"
                      min="1"
                      aria-label={t("limsFrequency")}
                      placeholder="1"
                      value={field.value ?? ""}
                      onChange={(event) => {
                        field.onChange(event.target.value);
                        updateNextDate();
                      }}
                      onBlur={field.onBlur}
                      disabled={isReadOnly || !planUnit}
                      error={!!errors.planInterval}
                      className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {planUnit ? t(planUnit) : t("limsPickPlanFirst")}
                  </span>
                </div>
              )}
            />
            {errors.planInterval ? (
              <p className="mt-1 text-xs text-red-500">
                {errors.planInterval.message}
              </p>
            ) : null}
          </div>
          <div className="col-span-full min-w-0">
            <Label required={false}>{t("limsRelatedTests")}</Label>
            <Controller
              name="tests"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  multi
                  useOptions={useLimsApprovedAnalysisOptions}
                  value={field.value ?? []}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsRelatedTests") })}
                  initialSelectedOptions={initialData?.tests?.flatMap((row) =>
                    row.analysis?.name
                      ? [{ value: row.analysisId, label: row.analysis.name }]
                      : []
                  )}
                />
              )}
            />
          </div>
          {text("planTime", t("limsPlanTime"), false, "time")}
          {text("leadTimeValue", t("limsLeadTime"), false, "number")}
          <div className="min-w-0">
            <Label>{t("limsLeadTimeUnit")}</Label>
            <Controller
              name="leadTimeUnit"
              control={control}
              render={({ field }) => (
                <SelectDropdown
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  options={[
                    { label: "Day", value: "Day" },
                    { label: "Hours", value: "Hours" },
                    { label: "Min", value: "Min" },
                    { label: "Second", value: "Second" }
                  ]}
                  placeholder={t("select", { entity: t("limsLeadTimeUnit") })}
                  disabled={isReadOnly}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("limsOwner")}</Label>
            <Controller
              name="owner"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useLimsUserOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsOwner") })}
                  initialSelectedOptions={seedOne(initialData?.owner)}
                />
              )}
            />
          </div>
          {text("contractor", t("limsContractor"), false, "text")}
          {text(
            "lastMaintenanceDate",
            t("limsLastMaintenanceDate"),
            false,
            "date"
          )}
          {text(
            "nextMaintenanceDate",
            t("limsNextMaintenanceDate"),
            false,
            "date"
          )}
          <div className="min-w-0">
            <Label>{t("limsAutoLogin")}</Label>
            <Controller
              name="autoLogin"
              control={control}
              render={({ field }) => (
                <div className="flex items-center gap-3 py-2">
                  <Switch
                    checked={Boolean(field.value)}
                    disabled={isReadOnly}
                    onChange={field.onChange}
                    label={field.value ? t("yes") : t("no")}
                  />
                </div>
              )}
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="outline"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            {t("cancel")}
          </Button>
          {!isReadOnly ? (
            <Button
              type="submit"
              variant="primary"
              loading={busy}
              disabled={busy || disabled}
            >
              {submitLabel ?? t("save")}
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
};

export default LimsCalibrationForm;
