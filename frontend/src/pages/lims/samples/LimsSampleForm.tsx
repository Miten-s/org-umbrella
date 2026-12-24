import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { sectionHidden } from "@/components/data/recordPage";

import Input from "@/components/common/form/input/InputField";
import DateField from "@/components/common/form/input/DateField";
import Label from "@/components/common/form/Label";
import TextArea from "@/components/common/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import AsyncSelect from "@/components/data/AsyncSelect";
import SubFormGrid from "@/components/data/SubFormGrid";
import FormHeader from "@/components/data/FormHeader";
import SampleTestsPicker from "./SampleTestsPicker";
import type { PendingTemplate } from "./sampleTests";
import { useBulkStep, useSampleBulkTests } from "./sampleBulkStore";
import LimsAttachmentsField from "@/components/lims/LimsAttachmentsField";
import { useAttachments } from "@/hooks/useAttachments";
import { isPayloadEqual } from "@/lib/formChangeDetection";
import { useLimsProjectOptions } from "@/pages/lims/projects/LimsProject.queries";
import { useSampleTypeOptions } from "@/pages/lims/phrases/LimsPhrase.queries";
import { useReleasedLimsSpecificationOptions } from "@/pages/lims/specifications/LimsSpecification.queries";
import { useLimsLocationOptions } from "@/pages/lims/locations/LimsLocation.queries";
import { useLimsGroupOptions } from "@/pages/lims/groups/LimsGroup.queries";
import { useLimsStockBatchOptions } from "@/pages/lims/stock-batches/LimsStockBatch.queries";
import { useLimsInstrumentOptions } from "@/pages/lims/instruments/LimsInstrument.queries";
import { useLimsStockOptions } from "@/pages/lims/stocks/LimsStock.queries";
import { refId } from "@/lib/query/normalizeId";
import {
  limsSampleSchema,
  type LimsSampleFormValues
} from "./LimsSample.schema";
import type {
  LimsSample,
  LimsSamplePayload,
  LimsRef,
  LimsTestWindowRow
} from "./LimsSample.types";
import InspectionPlanField from "@/pages/lims/approvals/InspectionPlanField";

/** "copy" renders like "create" — sampleId/idNumeric are locked/server-generated either way,
 * so unlike a businessId-driven module there's no editable ID field to blank. */
export type LimsSampleFormMode =
  "create" | "edit" | "view" | "copy" | "bulk-edit" | "bulk-create";

interface LimsSampleFormProps {
  mode?: LimsSampleFormMode;
  initialData?: LimsSample | null;
  onClose: () => void;
  onUnchanged?: () => void;
  onSubmit: (payload: LimsSamplePayload, files: File[]) => Promise<void> | void;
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
  /** Position in a bulk stepper — ties this form's tests to the cross-sample compare grid. */
  stepIndex?: number;
  /** Set on the sample workspace page: no modal frame or buttons, only this section shows
   * (the other stays mounted, so one Save covers both), and tests live on the Execution tab. */
  pageSection?: string;
  onDirtyChange?: (dirty: boolean) => void;
  /** Fired when Save finds an invalid field — the page switches to the tab that holds it. */
  onInvalid?: () => void;
}

/** Seeds a dropdown label from the record's nested ref — no extra fetch. */
const seedOne = (ref: LimsRef | null | undefined) =>
  ref?.id && ref.name ? [{ value: ref.id, label: ref.name }] : undefined;

const LimsSampleForm = ({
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
  stepIndex,
  pageSection,
  onDirtyChange,
  onInvalid
}: LimsSampleFormProps) => {
  const onPage = pageSection !== undefined;
  // A sample from a Sample Template shows only that template's fields, under its names.
  const layout = useMemo(
    () =>
      initialData?.fieldLayout?.length
        ? new Map(initialData.fieldLayout.map((row) => [row.key, row.label]))
        : null,
    [initialData]
  );
  const shows = (key: string) =>
    !layout || key === "sampleName" || layout.has(key);
  const labelOf = (key: string, fallback: string) =>
    layout?.get(key) ?? fallback;
  const { t } = useTranslation();
  const isReadOnly = mode === "view";
  const attachments = useAttachments(initialData?.attachments);
  // `instrument`/`stock` are nested `{id, name}` on read, bare id on write — a select cell
  // needs the id, or the saved value renders as the placeholder.
  const initialTestWindowsRef = useRef(
    (initialData?.testWindows ?? []).map((row) => ({
      ...row,
      instrument: refId(
        row.instrument ?? (row as { instrumentId?: string }).instrumentId
      ),
      stock: refId(row.stock ?? (row as { stockId?: string }).stockId)
    }))
  );
  const [testWindows, setTestWindows] = useState<LimsTestWindowRow[]>(
    initialTestWindowsRef.current
  );
  // A copy (or a template-filled new sample) gets the source's non-cancelled tests as fresh picks.
  const isNewRecord = mode === "copy" || mode === "bulk-create";
  const [localPendingTests, setLocalPendingTests] = useState<PendingTemplate[]>(
    () =>
      isNewRecord
        ? (initialData?.tests ?? [])
            .filter((test) => test.status !== "Cancelled" && test.analysisId)
            .map((test) => ({
              id: String(test.analysisId),
              name: String(test.testName ?? ""),
              repeatNumber: test.repeatNumber,
              componentCount: test.componentCount ?? test.components?.length,
              sourceGroupId: test.sourceTestGroupId ?? undefined,
              sourceGroupName: test.sourceTestGroup?.name
            }))
        : []
  );

  // Captured once per record — also the no-change baseline `submit` diffs
  // against, so Save is a no-op when nothing actually differs from it.
  const initialValues = useMemo<LimsSampleFormValues>(
    () => ({
      idText: initialData?.idText ?? "",
      sampleName: initialData?.sampleName ?? "",
      project: initialData?.project?.id ?? "",
      sampleType: initialData?.sampleType?.id ?? "",
      specification: initialData?.specification?.id ?? "",
      inspectionPlan: initialData?.inspectionPlan?.id ?? "",
      sopNumber: initialData?.sopNumber ?? "",
      location: initialData?.location?.id ?? "",
      group: initialData?.group?.id ?? "",
      stockBatch: initialData?.stockBatch?.id ?? "",
      lotNumber: initialData?.lotNumber ?? "",
      serialNumber: initialData?.serialNumber ?? "",
      loginDate: initialData?.loginDate ?? "",
      loginBy: initialData?.loginBy ?? "",
      sampleStartDate: initialData?.sampleStartDate ?? "",
      sampleStartBy: initialData?.sampleStartBy ?? "",
      description: initialData?.description ?? "",
      comments: initialData?.comments ?? ""
    }),
    [initialData]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting }
  } = useForm<LimsSampleFormValues>({
    resolver: zodResolver(limsSampleSchema),
    defaultValues: initialValues
  });

  // In a bulk stepper the tests live in a shared store, so the compare grid can edit them too.
  const bulk = useSampleBulkTests();
  const bulkStep = useBulkStep(bulk, stepIndex);
  const existingTests = useMemo(
    () => (isNewRecord ? [] : (initialData?.tests ?? [])),
    [isNewRecord, initialData]
  );
  useEffect(() => {
    if (!bulk || stepIndex === undefined) return;
    bulk.store.register(
      stepIndex,
      { existing: existingTests, pending: localPendingTests },
      () => getValues("sampleName")
    );
    // Registers once; the store owns this step's tests from then on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulk, stepIndex]);
  const pendingTests = bulkStep?.pending ?? localPendingTests;
  const setPendingTests = (next: PendingTemplate[]) =>
    bulk && stepIndex !== undefined && bulkStep
      ? bulk.store.setPending(new Map([[stepIndex, next]]))
      : setLocalPendingTests(next);

  const watched = useWatch({ control });
  const dirty =
    attachments.isDirty ||
    !isPayloadEqual({ ...initialValues, ...watched }, initialValues) ||
    !isPayloadEqual(testWindows, initialTestWindowsRef.current) ||
    pendingTests.length > 0;
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  const description = useWatch({ control, name: "description" });
  const comments = useWatch({ control, name: "comments" });
  const busy = submitting || isSubmitting;

  const text = (
    name: keyof LimsSampleFormValues,
    label: string,
    required = false,
    type = "text"
  ) =>
    !shows(name) ? null : (
      <div className="min-w-0">
        <Label required={required}>{labelOf(name, label)}</Label>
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
            type={type}
            disabled={isReadOnly}
            error={!!errors[name]}
            hint={errors[name]?.message as string}
            className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
        )}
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
        onSubmit={handleSubmit((values) => {
          // Edit + nothing actually changed: skip the reason modal, update
          // call, and audit entry entirely — a no-op Save just closes.
          if (
            (mode === "edit" || mode === "bulk-edit") &&
            !attachments.isDirty &&
            isPayloadEqual(values, initialValues) &&
            isPayloadEqual(testWindows, initialTestWindowsRef.current) &&
            !pendingTests.length
          ) {
            (onUnchanged ?? onClose)();
            return;
          }
          onSubmit(
            {
              ...values,
              testWindows,
              testTemplates: pendingTests.map((tpl) => ({
                analysisId: tpl.id,
                repeatNumber: tpl.repeatNumber,
                sourceTestGroupId: tpl.sourceGroupId
              })),
              keptAttachmentIds: attachments.keptIds
            },
            attachments.newFiles
          );
        }, onInvalid)}
        className="min-w-0 space-y-4"
      >
        {onPage ? null : (
          <FormHeader
            title={
              isReadOnly
                ? t("view", { entity: t("limsSample") })
                : mode === "bulk-create"
                  ? `${t("create", { entity: t("limsSample") })}${stepLabel ?? ""}`
                  : mode === "copy"
                    ? `${t("copyEntity", { entity: t("limsSample") })}${stepLabel ?? ""}`
                    : initialData
                      ? `${t("update", { entity: t("limsSample") })}${stepLabel ?? ""}`
                      : t("create", { entity: t("limsSample") })
            }
          />
        )}

        <div
          data-section="details"
          className={`grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 ${sectionHidden(pageSection, "details") ? "hidden" : ""}`}
        >
          <div className="min-w-0">
            {/* Server-locked (crud-factory drops any client value), same as idNumeric — blank on Copy. */}
            <Label>{labelOf("sampleId", t("limsSampleId"))}</Label>
            <p className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {isNewRecord ? "—" : (initialData?.sampleId ?? "—")}
            </p>
          </div>
          <div className={layout ? "hidden" : "min-w-0"}>
            <Label>{t("limsIdNumeric")}</Label>
            <p className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {isNewRecord ? "—" : String(initialData?.idNumeric ?? "—")}
            </p>
          </div>
          {text("idText", t("limsIdText"), false, "text")}
          {text("sampleName", t("limsSampleName"), true, "text")}
          <InspectionPlanField
            control={control}
            disabled={isReadOnly}
            initial={initialData?.inspectionPlan}
            label={labelOf("inspectionPlan", t("limsInspectionPlan"))}
          />
          <div className="min-w-0">
            <Label required={false}>
              {labelOf("sopNumber", t("approvalSopNumber"))}
            </Label>
            <Input
              {...register("sopNumber")}
              disabled={isReadOnly}
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          {shows("project") ? (
            <div className="min-w-0">
              <Label required={false}>
                {labelOf("project", t("limsProject"))}
              </Label>
              <Controller
                name="project"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    useOptions={useLimsProjectOptions}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isReadOnly}
                    placeholder={t("select", { entity: t("limsProject") })}
                    initialSelectedOptions={seedOne(initialData?.project)}
                  />
                )}
              />
            </div>
          ) : null}
          {shows("sampleType") ? (
            <div className="min-w-0">
              <Label required={false}>
                {labelOf("sampleType", t("limsSampleType"))}
              </Label>
              <Controller
                name="sampleType"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    useOptions={useSampleTypeOptions}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isReadOnly}
                    placeholder={t("select", { entity: t("limsSampleType") })}
                    initialSelectedOptions={seedOne(initialData?.sampleType)}
                  />
                )}
              />
            </div>
          ) : null}
          {shows("specification") ? (
            <div className="min-w-0">
              <Label required={false}>
                {labelOf("specification", t("limsSpecification"))}
              </Label>
              <Controller
                name="specification"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    useOptions={useReleasedLimsSpecificationOptions}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isReadOnly}
                    placeholder={t("select", {
                      entity: t("limsSpecification")
                    })}
                    initialSelectedOptions={seedOne(initialData?.specification)}
                  />
                )}
              />
            </div>
          ) : null}
          {shows("location") ? (
            <div className="min-w-0">
              <Label required={false}>
                {labelOf("location", t("limsLocation"))}
              </Label>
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
                    initialSelectedOptions={seedOne(initialData?.location)}
                  />
                )}
              />
            </div>
          ) : null}
          {shows("group") ? (
            <div className="min-w-0">
              <Label required={false}>{labelOf("group", t("limsGroup"))}</Label>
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
          ) : null}
          {shows("stockBatch") ? (
            <div className="min-w-0">
              <Label required={false}>
                {labelOf("stockBatch", t("limsStockBatch"))}
              </Label>
              <Controller
                name="stockBatch"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    useOptions={useLimsStockBatchOptions}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isReadOnly}
                    placeholder={t("select", { entity: t("limsStockBatch") })}
                    initialSelectedOptions={seedOne(initialData?.stockBatch)}
                  />
                )}
              />
            </div>
          ) : null}
          {text("lotNumber", t("limsLotNumber"), false, "text")}
          {text("serialNumber", t("limsSerialNumber"), false, "text")}
          {text("loginDate", t("limsLoginDate"), false, "date")}
          {text("loginBy", t("limsLoginBy"), false, "text")}
          {text("sampleStartDate", t("limsSampleStartDate"), false, "date")}
          {text("sampleStartBy", t("limsSampleStartBy"), false, "text")}
          <div
            className={
              shows("description") ? "col-span-full min-w-0" : "hidden"
            }
          >
            <Label>{labelOf("description", t("description"))}</Label>
            <TextArea
              disabled={isReadOnly}
              value={description || ""}
              onChange={(val) =>
                setValue("description", val, { shouldValidate: true })
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div
            className={shows("comments") ? "col-span-full min-w-0" : "hidden"}
          >
            <Label>{labelOf("comments", t("comments"))}</Label>
            <TextArea
              disabled={isReadOnly}
              value={comments || ""}
              onChange={(val) =>
                setValue("comments", val, { shouldValidate: true })
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>
        <div className="space-y-4">
          <div className={onPage ? "hidden" : "min-w-0"}>
            <SampleTestsPicker
              existing={existingTests}
              pending={pendingTests}
              onChange={setPendingTests}
              disabled={isReadOnly}
              allowRepeats
              actions={
                bulk && bulk.total > 1 && !isReadOnly ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10.5 whitespace-nowrap"
                    onClick={bulk.openCompare}
                  >
                    {t("limsCompareTests", { count: bulk.total })}
                  </Button>
                ) : null
              }
            />
          </div>
          <div
            data-section="other"
            className={
              sectionHidden(pageSection, "other") ? "hidden" : "min-w-0"
            }
          >
            <SubFormGrid<LimsTestWindowRow>
              label={t("limsTestWindows")}
              rows={testWindows}
              onChange={setTestWindows}
              disabled={isReadOnly}
              columns={[
                { key: "analysisName", header: t("limsAnalysisName") },
                { key: "componentId", header: t("limsComponentId") },
                { key: "componentName", header: t("limsComponentName") },
                { key: "description", header: t("description") },
                { key: "value", header: t("limsValue") },
                { key: "unit", header: t("limsUnit") },
                {
                  key: "outOfRange",
                  header: t("limsOutOfRange"),
                  type: "checkbox"
                },
                { key: "enteredOn", header: t("limsEnteredOn"), type: "date" },
                { key: "enteredBy", header: t("limsEnteredBy") },
                {
                  key: "instrument",
                  header: t("limsInstrument"),
                  type: "async-select",
                  useOptions: useLimsInstrumentOptions
                },
                {
                  key: "stock",
                  header: t("limsStock"),
                  type: "async-select",
                  useOptions: useLimsStockOptions
                }
              ]}
            />
          </div>
          {/* Batch saves (Copy, Create-N) post JSON only — no file upload path. */}
          {mode !== "bulk-edit" && !isNewRecord && (
            <div
              data-section="other"
              className={sectionHidden(pageSection, "other") ? "hidden" : ""}
            >
              <LimsAttachmentsField
                attachments={attachments}
                disabled={isReadOnly}
              />
            </div>
          )}
        </div>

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

export default LimsSampleForm;
