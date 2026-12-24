import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { sectionHidden } from "@/components/data/recordPage";

import Input from "@/components/common/form/input/InputField";
import Label from "@/components/common/form/Label";
import TextArea from "@/components/common/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import AsyncSelect from "@/components/data/AsyncSelect";
import SpecLimitsEditor from "./SpecLimitsEditor";
import LimsAttachmentsField from "@/components/lims/LimsAttachmentsField";
import { useAttachments } from "@/hooks/useAttachments";
import { useLimsGroupOptions } from "@/pages/lims/groups/LimsGroup.queries";
import { isPayloadEqual } from "@/lib/formChangeDetection";
import {
  limsSpecificationSchema,
  limsSpecificationCopySchema,
  validateLimitsRows,
  type LimsSpecificationFormValues
} from "./LimsSpecification.schema";
import type {
  LimsSpecification,
  LimsSpecificationPayload,
  LimsRef,
  LimsLimitRow
} from "./LimsSpecification.types";
import InspectionPlanField from "@/pages/lims/approvals/InspectionPlanField";

/** "copy" renders like "create" except the business ID starts blank (stays EDITABLE —
 * `applyBusinessId` only mints when empty). Attachments hidden: the batch save is JSON-only. */
export type LimsSpecificationFormMode =
  "create" | "edit" | "view" | "copy" | "bulk-edit";

interface LimsSpecificationFormProps {
  mode?: LimsSpecificationFormMode;
  initialData?: LimsSpecification | null;
  onClose: () => void;
  onUnchanged?: () => void;
  onSubmit: (
    payload: LimsSpecificationPayload,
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
  /** Set on the Specification page: no modal frame or buttons, and only this tab's part shows
   * (the others stay mounted, so one Save covers all three). */
  pageSection?: string;
  onDirtyChange?: (dirty: boolean) => void;
  /** Save found a problem — the page switches to the tab that holds it. */
  onInvalid?: (section: "details" | "limits" | "other") => void;
  /** Number of limits, for the page's tab badge. */
  onLimitCount?: (count: number) => void;
}

/** Seeds a dropdown label from the record's nested ref — no extra fetch. */
const seedOne = (ref: LimsRef | null | undefined) =>
  ref?.id && ref.name ? [{ value: ref.id, label: ref.name }] : undefined;

const LimsSpecificationForm = ({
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
  onInvalid,
  onLimitCount
}: LimsSpecificationFormProps) => {
  const { t } = useTranslation();
  const isReadOnly = mode === "view";
  const onPage = pageSection !== undefined;
  // A copy starts with none of the source's attachments.
  const attachments = useAttachments(
    mode === "copy" ? undefined : initialData?.attachments
  );
  const initialLimitsRef = useRef(initialData?.limits ?? []);
  const [limits, setLimits] = useState<LimsLimitRow[]>(
    initialLimitsRef.current
  );
  // Limits live outside RHF/zod; computed live so the grid's error banner tracks edits.
  const limitsError = useMemo(() => validateLimitsRows(limits), [limits]);

  // Captured once per record — also the no-change baseline `submit` diffs
  // against, so Save is a no-op when nothing actually differs from it.
  const initialValues = useMemo<LimsSpecificationFormValues>(
    () => ({
      specId: mode === "copy" ? "" : (initialData?.specId ?? ""),
      name: initialData?.name ?? "",
      group: initialData?.group?.id ?? "",
      inspectionPlan: initialData?.inspectionPlan?.id ?? "",
      description: initialData?.description ?? ""
    }),
    [initialData, mode]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<LimsSpecificationFormValues>({
    resolver: zodResolver(
      mode === "copy" ? limsSpecificationCopySchema : limsSpecificationSchema
    ),
    defaultValues: initialValues
  });

  const watched = useWatch({ control });
  const dirty =
    !isPayloadEqual({ ...initialValues, ...watched }, initialValues) ||
    !isPayloadEqual(limits, initialLimitsRef.current) ||
    attachments.isDirty;
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);
  useEffect(() => onLimitCount?.(limits.length), [limits.length, onLimitCount]);

  const description = useWatch({ control, name: "description" });
  const hide = (section: "details" | "limits" | "other") =>
    sectionHidden(pageSection, section) ? "hidden" : "";
  const busy = submitting || isSubmitting;

  const text = (
    name: keyof LimsSpecificationFormValues,
    label: string,
    required = false,
    type = "text",
    forceDisabled = false
  ) => (
    <div className="min-w-0">
      <Label required={required}>{label}</Label>
      <Input
        {...register(name)}
        upperCase={name === "specId"}
        type={type}
        disabled={isReadOnly || forceDisabled}
        error={!!errors[name]}
        hint={errors[name]?.message as string}
        className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
      />
    </div>
  );

  return (
    <div
      className={
        onPage
          ? "text-gray-900 dark:text-gray-100"
          : "modal-scrollbar max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-3xl bg-white p-6 pr-7 text-gray-900 dark:bg-gray-900 dark:text-gray-100"
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit(
          (values) => {
            // Bad Min/Max blocks Save the same way an invalid top-level field
            // would — the grid's own error banner (below) says why.
            if (limitsError) {
              onInvalid?.("limits");
              return;
            }

            // Edit + nothing actually changed: skip the reason modal, update
            // call, and audit entry entirely — a no-op Save just closes.
            if (
              (mode === "edit" || mode === "bulk-edit") &&
              !attachments.isDirty &&
              isPayloadEqual(values, initialValues) &&
              isPayloadEqual(limits, initialLimitsRef.current)
            ) {
              (onUnchanged ?? onClose)();
              return;
            }
            onSubmit(
              {
                ...values,
                // The group's name is display-only; only its id is saved.
                limits: limits.map(
                  ({ sourceTestGroup: _group, ...row }) => row
                ),
                keptAttachmentIds: attachments.keptIds
              },
              attachments.newFiles
            );
          },
          () => onInvalid?.("details")
        )}
        className="min-w-0 space-y-4"
      >
        <h2 className={onPage ? "hidden" : "text-xl font-semibold"}>
          {isReadOnly
            ? t("view", { entity: t("limsSpecification") })
            : mode === "copy"
              ? `${t("copyEntity", { entity: t("limsSpecification") })}${stepLabel ?? ""}`
              : initialData
                ? `${t("update", { entity: t("limsSpecification") })}${stepLabel ?? ""}`
                : t("create", { entity: t("limsSpecification") })}
        </h2>

        <div
          data-section="details"
          className={`grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 ${hide("details")}`}
        >
          {text("specId", t("limsSpecId"), true, "text")}
          {text("name", t("name"), true, "text")}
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
          <div className="col-span-full min-w-0">
            <Label>{t("description")}</Label>
            <TextArea
              disabled={isReadOnly}
              value={description || ""}
              onChange={(val) =>
                setValue("description", val, { shouldValidate: true })
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>
        <div data-section="limits" className={`min-w-0 ${hide("limits")}`}>
          <SpecLimitsEditor
            rows={limits}
            onChange={setLimits}
            disabled={isReadOnly}
            error={limitsError}
          />
        </div>
        {(onPage
          ? mode !== "bulk-edit"
          : mode !== "copy" && mode !== "bulk-edit") && (
          <div data-section="other" className={`min-w-0 ${hide("other")}`}>
            <LimsAttachmentsField
              attachments={attachments}
              disabled={isReadOnly}
            />
          </div>
        )}

        <div className={onPage ? "hidden" : "mt-4 flex justify-end gap-2"}>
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

export default LimsSpecificationForm;
