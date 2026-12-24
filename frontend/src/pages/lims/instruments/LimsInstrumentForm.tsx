import { useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { usePageForm, type PageFormProps } from "@/components/data/pageForm";

import Input from "@/components/common/form/input/InputField";
import DateField from "@/components/common/form/input/DateField";
import Label from "@/components/common/form/Label";
import TextArea from "@/components/common/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import AsyncSelect from "@/components/data/AsyncSelect";
import { seedRefOption } from "@/utils/refLabel";
import SubFormGrid from "@/components/data/SubFormGrid";
import FormHeader from "@/components/data/FormHeader";
import LimsAttachmentsField from "@/components/lims/LimsAttachmentsField";
import InstrumentCalibrations from "./InstrumentCalibrations";
import { useAttachments } from "@/hooks/useAttachments";
import { isPayloadEqual } from "@/lib/formChangeDetection";
import {
  useInstrumentStatusOptions,
  useInstrumentTypeOptions,
  useMeasurementTypeOptions
} from "@/pages/lims/phrases/LimsPhrase.queries";
import { useLimsGroupOptions } from "@/pages/lims/groups/LimsGroup.queries";
import { useLimsLocationOptions } from "@/pages/lims/locations/LimsLocation.queries";
import { useLimsSupplierOptions } from "@/pages/lims/suppliers/LimsSupplier.queries";
import {
  limsInstrumentSchema,
  limsInstrumentCopySchema,
  type LimsInstrumentFormValues
} from "./LimsInstrument.schema";
import type {
  LimsInstrument,
  LimsInstrumentPayload,
  LimsRef,
  LimsMaintenanceRow,
  LimsParameterValue
} from "./LimsInstrument.types";
import InspectionPlanField from "@/pages/lims/approvals/InspectionPlanField";

/** "copy" renders like "create" except the business ID starts blank (stays EDITABLE —
 * `applyBusinessId` only mints when empty). Attachments hidden: the batch save is JSON-only. */
export type LimsInstrumentFormMode =
  "create" | "edit" | "view" | "copy" | "bulk-edit";

interface LimsInstrumentFormProps extends PageFormProps {
  mode?: LimsInstrumentFormMode;
  initialData?: LimsInstrument | null;
  onClose: () => void;
  onUnchanged?: () => void;
  onSubmit: (
    payload: LimsInstrumentPayload,
    files: File[]
  ) => Promise<void> | void;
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

const LimsInstrumentForm = ({
  mode = "create",
  initialData,
  onClose,
  onUnchanged,
  onSubmit,
  submitting = false,
  submitLabel,
  disabled = false,
  formId,
  stepLabel,
  pageSection,
  onDirtyChange,
  onInvalid
}: LimsInstrumentFormProps) => {
  const { t } = useTranslation();
  const isReadOnly = mode === "view";
  const attachments = useAttachments(initialData?.attachments);
  const initialParametersRef = useRef(initialData?.parameters ?? []);
  const [parameters, setParameters] = useState<LimsParameterValue[]>(
    initialParametersRef.current
  );
  const initialMaintenanceRef = useRef(initialData?.maintenance ?? []);
  const [maintenance, setMaintenance] = useState<LimsMaintenanceRow[]>(
    initialMaintenanceRef.current
  );

  // Captured once per record — also the no-change baseline `submit` diffs
  // against, so Save is a no-op when nothing actually differs from it.
  const initialValues = useMemo<LimsInstrumentFormValues>(
    () => ({
      instrumentId: mode === "copy" ? "" : (initialData?.instrumentId ?? ""),
      name: initialData?.name ?? "",
      type: initialData?.type?.id ?? "",
      measurementType: initialData?.measurementType?.id ?? "",
      status: initialData?.status?.id ?? "",
      group: initialData?.group?.id ?? "",
      inspectionPlan: initialData?.inspectionPlan?.id ?? "",
      location: initialData?.location?.id ?? "",
      supplier: initialData?.supplier?.id ?? "",
      dateInstalled: initialData?.dateInstalled ?? "",
      lastMsaDate: initialData?.lastMsaDate ?? "",
      sopReference: initialData?.sopReference ?? "",
      manufacturer: initialData?.manufacturer ?? "",
      serialNumber: initialData?.serialNumber ?? "",
      modelNumber: initialData?.modelNumber ?? "",
      measuringInformation: initialData?.measuringInformation ?? "",
      msaInformation: initialData?.msaInformation ?? "",
      details: initialData?.details ?? ""
    }),
    [initialData, mode]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<LimsInstrumentFormValues>({
    resolver: zodResolver(
      mode === "copy" ? limsInstrumentCopySchema : limsInstrumentSchema
    ),
    defaultValues: initialValues
  });
  const watched = useWatch({ control });
  const page = usePageForm(
    { pageSection, onDirtyChange },
    !isPayloadEqual({ ...initialValues, ...watched }, initialValues) ||
      !isPayloadEqual(parameters, initialParametersRef.current) ||
      !isPayloadEqual(maintenance, initialMaintenanceRef.current) ||
      attachments.isDirty
  );

  const measuringInformation = useWatch({
    control,
    name: "measuringInformation"
  });
  const msaInformation = useWatch({ control, name: "msaInformation" });
  const details = useWatch({ control, name: "details" });
  const busy = submitting || isSubmitting;

  const text = (
    name: keyof LimsInstrumentFormValues,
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
              onChange={field.onChange}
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
          upperCase={name === "instrumentId"}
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
    <div className={page.frameClass}>
      <form
        id={formId}
        onSubmit={handleSubmit(
          (values) => {
            // Edit + nothing actually changed: skip the reason modal, update
            // call, and audit entry entirely — a no-op Save just closes.
            if (
              (mode === "edit" || mode === "bulk-edit") &&
              !attachments.isDirty &&
              isPayloadEqual(values, initialValues) &&
              isPayloadEqual(parameters, initialParametersRef.current) &&
              isPayloadEqual(maintenance, initialMaintenanceRef.current)
            ) {
              (onUnchanged ?? onClose)();
              return;
            }
            onSubmit(
              {
                ...values,
                parameters,
                maintenance,
                keptAttachmentIds: attachments.keptIds
              },
              attachments.newFiles
            );
          },
          () => onInvalid?.("details")
        )}
        className="min-w-0 space-y-4"
      >
        {page.onPage ? null : (
          <FormHeader
            title={
              isReadOnly
                ? t("view", { entity: t("limsInstrument") })
                : mode === "copy"
                  ? `${t("copyEntity", { entity: t("limsInstrument") })}${stepLabel ?? ""}`
                  : initialData
                    ? `${t("update", { entity: t("limsInstrument") })}${stepLabel ?? ""}`
                    : t("create", { entity: t("limsInstrument") })
            }
          />
        )}

        <div
          data-section="details"
          className={`grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 ${page.hide("details")}`}
        >
          {text("instrumentId", t("limsInstrumentId"), true, "text")}
          {text("name", t("name"), true, "text")}
          <div className="min-w-0">
            <Label required={false}>{t("limsType")}</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useInstrumentTypeOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsType") })}
                  initialSelectedOptions={seedOne(initialData?.type)}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("limsMeasurementType")}</Label>
            <Controller
              name="measurementType"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useMeasurementTypeOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", {
                    entity: t("limsMeasurementType")
                  })}
                  initialSelectedOptions={seedOne(initialData?.measurementType)}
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
                  useOptions={useInstrumentStatusOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("status") })}
                  initialSelectedOptions={seedOne(initialData?.status)}
                />
              )}
            />
          </div>
          <InspectionPlanField
            control={control}
            disabled={isReadOnly}
            initial={initialData?.inspectionPlan}
          />
          <div className="min-w-0">
            <Label required={false}>{t("limsGroup")}</Label>
            <Controller
              name="group"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useLimsGroupOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsGroup") })}
                  initialSelectedOptions={seedOne(initialData?.group)}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("limsLocation")}</Label>
            <Controller
              name="location"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useLimsLocationOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsLocation") })}
                  initialSelectedOptions={seedRefOption(initialData?.location)}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("limsSupplier")}</Label>
            <Controller
              name="supplier"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useLimsSupplierOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("limsSupplier") })}
                  initialSelectedOptions={seedOne(initialData?.supplier)}
                />
              )}
            />
          </div>
          {text("dateInstalled", t("limsDateInstalled"), false, "date")}
          {text("lastMsaDate", t("limsLastMsaDate"), false, "date")}
          {text("sopReference", t("limsSopReference"), false, "text")}
          {text("manufacturer", t("limsManufacturer"), false, "text")}
          {text("serialNumber", t("limsSerialNumber"), false, "text")}
          {text("modelNumber", t("limsModelNumber"), false, "text")}
          <div className="col-span-full min-w-0">
            <Label>{t("limsMeasuringInformation")}</Label>
            <TextArea
              disabled={isReadOnly}
              value={measuringInformation || ""}
              onChange={(val) =>
                setValue("measuringInformation", val, { shouldValidate: true })
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div className="col-span-full min-w-0">
            <Label>{t("limsMsaInformation")}</Label>
            <TextArea
              disabled={isReadOnly}
              value={msaInformation || ""}
              onChange={(val) =>
                setValue("msaInformation", val, { shouldValidate: true })
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div className="col-span-full min-w-0">
            <Label>{t("limsDetails")}</Label>
            <TextArea
              disabled={isReadOnly}
              value={details || ""}
              onChange={(val) =>
                setValue("details", val, { shouldValidate: true })
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          {initialData?.id && (mode === "view" || mode === "edit") && (
            <div className="col-span-full min-w-0">
              <InstrumentCalibrations instrumentId={initialData.id} />
            </div>
          )}
          {mode !== "copy" && mode !== "bulk-edit" && (
            <LimsAttachmentsField
              attachments={attachments}
              disabled={isReadOnly}
            />
          )}
        </div>

        <div
          data-section="limsParameters"
          className={`min-w-0 ${page.hide("limsParameters")}`}
        >
          <SubFormGrid<LimsParameterValue>
            label={t("limsParameters")}
            rows={parameters}
            onChange={setParameters}
            disabled={isReadOnly}
            columns={[
              { key: "identity", header: t("limsIdentity") },
              { key: "value", header: t("limsValue") },
              { key: "unit", header: t("limsUnit") }
            ]}
          />
        </div>

        <div
          data-section="limsMaintenance"
          className={`min-w-0 ${page.hide("limsMaintenance")}`}
        >
          <SubFormGrid<LimsMaintenanceRow>
            label={t("limsMaintenance")}
            rows={maintenance}
            onChange={setMaintenance}
            disabled={isReadOnly}
            columns={[
              { key: "maintenanceName", header: t("name") },
              {
                key: "performedOn",
                header: t("limsPerformedOn"),
                type: "date"
              },
              { key: "performedBy", header: t("limsPerformedBy") },
              { key: "remarks", header: t("limsRemarks") }
            ]}
          />
        </div>

        <div className={page.onPage ? "hidden" : "mt-4 flex justify-end gap-2"}>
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

export default LimsInstrumentForm;
