import { useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { usePageForm, type PageFormProps } from "@/components/data/pageForm";

import Input from "@/components/common/form/input/InputField";
import Label from "@/components/common/form/Label";
import Button from "@/components/ui/button/Button";
import AsyncSelect from "@/components/data/AsyncSelect";
import FormHeader from "@/components/data/FormHeader";

import { useLimsStockBatchOptions } from "@/pages/lims/stock-batches/LimsStockBatch.queries";
import { seedRefOption } from "@/utils/refLabel";
import { isPayloadEqual } from "@/lib/formChangeDetection";
import { toast } from "@/lib/toast";
import AliquotRowsTable from "./AliquotRowsTable";
import {
  MAX_ALIQUOTS,
  aliquotsToSave,
  duplicateAliquotId,
  isBlankAliquot,
  resizeAliquots
} from "./aliquotRows";
import {
  limsAliquotSchema,
  limsAliquotCopySchema,
  type LimsAliquotFormValues
} from "./LimsAliquot.schema";
import type {
  LimsAliquot,
  LimsAliquotPayload,
  LimsAliquotRow
} from "./LimsAliquot.types";

/** "copy" renders like "create" except the business ID starts blank (stays EDITABLE —
 * `applyBusinessId` only mints when empty, otherwise honors what the user typed). */
export type LimsAliquotFormMode =
  "create" | "edit" | "view" | "copy" | "bulk-edit";

interface LimsAliquotFormProps extends PageFormProps {
  mode?: LimsAliquotFormMode;
  initialData?: LimsAliquot | null;
  onClose: () => void;
  onUnchanged?: () => void;
  onSubmit: (payload: LimsAliquotPayload) => Promise<void> | void;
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

const LimsAliquotForm = ({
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
}: LimsAliquotFormProps) => {
  const { t } = useTranslation();
  const isReadOnly = mode === "view";
  const initialAliquotsRef = useRef(initialData?.aliquots ?? []);
  const [aliquots, setAliquots] = useState<LimsAliquotRow[]>(
    initialAliquotsRef.current
  );

  // Captured once per record — also the no-change baseline `submit` diffs
  // against, so Save is a no-op when nothing actually differs from it.
  const initialValues = useMemo<LimsAliquotFormValues>(
    () => ({
      aliquotSetId: mode === "copy" ? "" : (initialData?.aliquotSetId ?? ""),
      stockBatch: initialData?.stockBatch?.id ?? "",
      aliquotsNumber: initialData?.aliquotsNumber ?? ""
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
  } = useForm<LimsAliquotFormValues>({
    resolver: zodResolver(
      mode === "copy" ? limsAliquotCopySchema : limsAliquotSchema
    ),
    defaultValues: initialValues
  });
  const watched = useWatch({ control });
  const page = usePageForm(
    { pageSection, onDirtyChange },
    !isPayloadEqual({ ...initialValues, ...watched }, initialValues) ||
      !isPayloadEqual(aliquots, initialAliquotsRef.current)
  );

  const busy = submitting || isSubmitting;
  const [rowsError, setRowsError] = useState<string | undefined>();
  const spareRows = useRef<LimsAliquotRow[]>([]);

  /** Opens or closes rows to match the number — once it is finished, not on every digit. */
  const applyNumber = () => {
    const raw = String(getValues("aliquotsNumber") ?? "").trim();
    const count = Number(raw);
    if (
      raw === "" ||
      !Number.isInteger(count) ||
      count < 0 ||
      count > MAX_ALIQUOTS ||
      count === aliquots.length
    )
      return;
    const next = resizeAliquots(aliquots, count, spareRows.current);
    spareRows.current = next.spare;
    const hidden = aliquots
      .slice(count)
      .filter((row) => !isBlankAliquot(row)).length;
    if (hidden) toast(t("limsAliquotsHidden", { count: hidden }), "info");
    setAliquots(next.rows);
    setRowsError(undefined);
  };

  const changeRows = (next: LimsAliquotRow[]) => {
    setAliquots(next);
    setRowsError(undefined);
    if (next.length !== aliquots.length) {
      spareRows.current = [];
      setValue("aliquotsNumber", next.length, { shouldDirty: true });
    }
  };

  const text = (
    name: keyof LimsAliquotFormValues,
    label: string,
    required = false,
    type = "text",
    forceDisabled = false
  ) => (
    <div className="min-w-0">
      <Label required={required}>{label}</Label>
      <Input
        {...register(name)}
        upperCase={name === "aliquotSetId"}
        type={type}
        disabled={isReadOnly || forceDisabled}
        error={!!errors[name]}
        hint={errors[name]?.message as string}
        className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
      />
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
              isPayloadEqual(values, initialValues) &&
              isPayloadEqual(aliquots, initialAliquotsRef.current)
            ) {
              (onUnchanged ?? onClose)();
              return;
            }
            const twice = duplicateAliquotId(aliquots);
            if (twice) {
              setRowsError(t("limsAliquotIdTwice", { id: twice }));
              onInvalid?.("limsAliquotsList");
              return;
            }
            onSubmit({
              ...values,
              aliquotsNumber: aliquots.length,
              aliquots: aliquotsToSave(aliquots, values.aliquotSetId)
            });
          },
          () => onInvalid?.("details")
        )}
        className="min-w-0 space-y-4"
      >
        {page.onPage ? null : (
          <FormHeader
            title={
              isReadOnly
                ? t("view", { entity: t("limsAliquot") })
                : mode === "copy"
                  ? `${t("copyEntity", { entity: t("limsAliquot") })}${stepLabel ?? ""}`
                  : initialData
                    ? `${t("update", { entity: t("limsAliquot") })}${stepLabel ?? ""}`
                    : t("create", { entity: t("limsAliquot") })
            }
          />
        )}

        <div
          data-section="details"
          className={`grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 ${page.hide("details")}`}
        >
          {text("aliquotSetId", t("limsAliquotSetId"), true, "text")}
          <div className="min-w-0">
            <Label required={true}>{t("limsStockBatch")}</Label>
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
                  initialSelectedOptions={seedRefOption(
                    initialData?.stockBatch
                  )}
                />
              )}
            />
          </div>
          <div className="min-w-0">
            <Label required={false}>{t("limsAliquotsNumber")}</Label>
            <Input
              {...register("aliquotsNumber", { onBlur: applyNumber })}
              type="number"
              min="0"
              max={MAX_ALIQUOTS}
              onKeyDown={(event) => {
                // Enter opens the rows; it must not save the form yet.
                if (event.key !== "Enter") return;
                event.preventDefault();
                applyNumber();
              }}
              disabled={isReadOnly}
              error={!!errors.aliquotsNumber}
              hint={
                (errors.aliquotsNumber?.message as string) ??
                (isReadOnly ? undefined : t("limsAliquotsNumberHint"))
              }
              className="dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        <div
          data-section="limsAliquotsList"
          className={`min-w-0 ${page.hide("limsAliquotsList")}`}
        >
          <AliquotRowsTable
            rows={aliquots}
            onChange={changeRows}
            setId={String(watched.aliquotSetId ?? "")}
            disabled={isReadOnly}
            canAdd={aliquots.length < MAX_ALIQUOTS}
            error={rowsError}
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

export default LimsAliquotForm;
