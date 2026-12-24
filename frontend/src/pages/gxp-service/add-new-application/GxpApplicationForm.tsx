import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import Input from "@/components/common/form/input/InputField";
import Label from "@/components/common/form/Label";
import Button from "@/components/ui/button/Button";
import TextArea from "@/components/common/form/input/TextArea";
import FileUpload from "@/components/common/form/input/FileUpload";
import Switch from "@/components/common/form/switch/Switch";
import { SelectDropdown } from "@/components/ui/dropdown/SelectDropdown";
import AsyncSelect from "@/components/data/AsyncSelect";
import { useEnvironmentOptions } from "@/pages/gxp-service/environments/Environment.queries";
import { useAssignmentGroupOptions } from "@/pages/gxp-service/assignment-groups/AssignmentGroup.queries";
import { useWorkflowOptions } from "@/pages/gxp-service/workflows/Workflow.queries";
import { useSupplierOptions } from "@/pages/gxp-service/suppliers/Supplier.queries";
import { useModuleOptions } from "@/pages/gxp-service/application-software-module/Module.queries";
import { useGxpPortalUserOptions } from "@/pages/gxp-service/users/GxpUser.queries";
import { useLocationOptions } from "@/pages/system-it-admin/locations/Location.queries";
import { useDepartmentOptions } from "@/pages/system-it-admin/departments/Department.queries";
import { useApplicationRoleOptions } from "./ApplicationRole.options";
import { useApplicationGroupOptions } from "./ApplicationGroup.options";
import { useServiceTypeOptions } from "./ServiceType.options";
import {
  applicationSchema,
  type ApplicationFormValues
} from "./GxpApplication.schema";
import type { GxpApplication } from "./GxpApplication.types";
import type { AsyncOption } from "@/lib/query/listTypes";
import { getGxpImageUrl } from "@/services/utils.service";
import { isImageName } from "@/lib/attachments";
import { useAttachments } from "@/hooks/useAttachments";
import { isPayloadEqual } from "@/lib/formChangeDetection";

export type ApplicationFormMode =
  "create" | "edit" | "view" | "copy" | "bulk-edit";

interface Props {
  mode?: ApplicationFormMode;
  initialData?: GxpApplication | null;
  onClose: () => void;
  onUnchanged?: () => void;
  onSubmit: (
    values: ApplicationFormValues,
    newFiles?: File[]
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
  /** " (2 of 5)" appended after the title when Copy/Edit are reviewing
   * more than one record — undefined otherwise. */
  stepLabel?: string;
}

// --- ref → id / seed helpers ---
const refId = (v: any): string =>
  !v ? "" : typeof v === "string" ? v : String(v.id ?? v._id ?? "");
const refIds = (v: any): string[] =>
  Array.isArray(v) ? v.map(refId).filter(Boolean) : [];
const seedOne = (
  v: any,
  label: (x: any) => string
): AsyncOption[] | undefined => {
  if (!v || typeof v !== "object") return undefined;
  const id = v.id ?? v._id;
  const l = label(v);
  return id && l ? [{ value: String(id), label: l }] : undefined;
};
const seedMany = (
  v: any,
  label: (x: any) => string
): AsyncOption[] | undefined =>
  Array.isArray(v)
    ? v
        .map((x) => ({ value: String(x?.id ?? x?._id ?? ""), label: label(x) }))
        .filter((o) => o.value)
    : undefined;
const ownerLabel = (u: any) => String(u?.fullName ?? u?.name ?? "");

const GxpApplicationForm = ({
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
}: Props) => {
  const { t } = useTranslation();
  const isReadOnly = mode === "view";
  // Copy/bulk-edit save through the JSON-only bulk endpoints — attachments hidden,
  // same as LIMS's bulk-copy/-edit forms.
  const hideAttachments = mode === "copy" || mode === "bulk-edit";

  const attachments = useAttachments(initialData?.attachments);

  // Captured once per record — also the no-change baseline `submit` diffs
  // against, so Save is a no-op when nothing actually differs from it.
  const initialValues = useMemo<ApplicationFormValues>(
    () => ({
      applicationName:
        mode === "copy" ? "" : (initialData?.applicationName ?? ""),
      applicationType: initialData?.applicationType ?? "GxP",
      applicationEnvironment: refId(initialData?.applicationEnvironment),
      group: refId(initialData?.group),
      assignmentGroup: refId(initialData?.assignmentGroup),
      applicationRoles: refIds(initialData?.applicationRoles),
      applicationGroups: refIds(initialData?.applicationGroups),
      applicationServiceRequestTypes: refIds(
        initialData?.applicationServiceRequestTypes
      ),
      applicationModules: refIds(initialData?.applicationModules),
      applicationWorkflow: refId(initialData?.applicationWorkflow),
      applicationSystemOwner: refId(initialData?.applicationSystemOwner),
      applicationProcessOwner: refId(initialData?.applicationProcessOwner),
      supplier: refId(initialData?.supplier),
      departments: refIds(initialData?.departments),
      notes: initialData?.notes ?? "",
      attachments: attachments.keptIds,
      status: initialData?.status ?? "enabled"
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialData, mode]
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: initialValues
  });

  const busy = submitting || isSubmitting;
  // Send the KEPT existing attachment ids; the backend deletes the rest and adds newFiles.
  const submit = (values: ApplicationFormValues) => {
    const payload = { ...values, attachments: attachments.keptIds };
    if (
      (mode === "edit" || mode === "bulk-edit") &&
      !attachments.isDirty &&
      isPayloadEqual(payload, initialValues)
    ) {
      (onUnchanged ?? onClose)();
      return;
    }
    onSubmit(payload, attachments.newFiles);
  };

  const err = (name: keyof ApplicationFormValues) =>
    errors[name] ? (
      <p className="mt-1 text-xs text-red-500">
        {errors[name]?.message as string}
      </p>
    ) : null;

  return (
    <div className="modal-scrollbar max-h-[calc(100dvh-2rem)] overflow-y-auto overflow-x-hidden rounded-3xl bg-white p-6 pr-7 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <form
        id={formId}
        onSubmit={handleSubmit(submit)}
        className="min-w-0 space-y-4"
      >
        <h2 className="text-xl font-semibold">
          {isReadOnly
            ? t("view", { entity: t("application") })
            : mode === "copy"
              ? `${t("copyEntity", { entity: t("application") })}${stepLabel ?? ""}`
              : initialData
                ? `${t("update", { entity: t("application") })}${stepLabel ?? ""}`
                : t("create", { entity: t("application") })}
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label required>{t("applicationName")}</Label>
            <Input
              {...register("applicationName")}
              disabled={isReadOnly}
              error={!!errors.applicationName}
              hint={errors.applicationName?.message}
            />
          </div>

          <div>
            <Label required>{t("applicationType")}</Label>
            <Controller
              name="applicationType"
              control={control}
              render={({ field }) => (
                <SelectDropdown
                  disabled={isReadOnly}
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { label: "GxP", value: "GxP" },
                    { label: "Non-GxP", value: "Non-GxP" }
                  ]}
                  placeholder={t("select", { entity: t("applicationType") })}
                />
              )}
            />
            {err("applicationType")}
          </div>

          <div>
            <Label required>{t("applicationEnvironment")}</Label>
            <Controller
              name="applicationEnvironment"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useEnvironmentOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.applicationEnvironment}
                  placeholder={t("select", { entity: t("environment") })}
                  initialSelectedOptions={seedOne(
                    initialData?.applicationEnvironment,
                    (e) => String(e.environmentName ?? "")
                  )}
                />
              )}
            />
            {err("applicationEnvironment")}
          </div>

          <div>
            <Label required>
              {t("groupLocation", { defaultValue: "Group/Location" })}
            </Label>
            <Controller
              name="group"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useLocationOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.group}
                  placeholder={t("select", { entity: t("location") })}
                  initialSelectedOptions={seedOne(initialData?.group, (g) =>
                    String(g.locationName ?? g.name ?? "")
                  )}
                />
              )}
            />
            {err("group")}
          </div>

          <div>
            <Label required>{t("gxpAssignmentGroups")}</Label>
            <Controller
              name="assignmentGroup"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useAssignmentGroupOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.assignmentGroup}
                  placeholder={t("select", { entity: t("assignmentGroup") })}
                  initialSelectedOptions={seedOne(
                    initialData?.assignmentGroup,
                    (a) => String(a.groupName ?? "")
                  )}
                />
              )}
            />
            {err("assignmentGroup")}
          </div>

          <div>
            <Label required>{t("applicationWorkflow")}</Label>
            <Controller
              name="applicationWorkflow"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useWorkflowOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.applicationWorkflow}
                  placeholder={t("select", { entity: t("workflow") })}
                  initialSelectedOptions={seedOne(
                    initialData?.applicationWorkflow,
                    (w) => String(w.workflowName ?? "")
                  )}
                />
              )}
            />
            {err("applicationWorkflow")}
          </div>

          <div>
            <Label required>{t("gxpSystemOwner")}</Label>
            <Controller
              name="applicationSystemOwner"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useGxpPortalUserOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.applicationSystemOwner}
                  placeholder={t("select", { entity: t("user") })}
                  initialSelectedOptions={seedOne(
                    initialData?.applicationSystemOwner,
                    ownerLabel
                  )}
                />
              )}
            />
            {err("applicationSystemOwner")}
          </div>

          <div>
            <Label required>{t("gxpProcessOwner")}</Label>
            <Controller
              name="applicationProcessOwner"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useGxpPortalUserOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.applicationProcessOwner}
                  placeholder={t("select", { entity: t("user") })}
                  initialSelectedOptions={seedOne(
                    initialData?.applicationProcessOwner,
                    ownerLabel
                  )}
                />
              )}
            />
            {err("applicationProcessOwner")}
          </div>

          <div>
            <Label required>{t("supplier")}</Label>
            <Controller
              name="supplier"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  useOptions={useSupplierOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  error={!!errors.supplier}
                  placeholder={t("select", { entity: t("supplier") })}
                  initialSelectedOptions={seedOne(initialData?.supplier, (s) =>
                    String(s.supplierName ?? "")
                  )}
                />
              )}
            />
            {err("supplier")}
          </div>

          <div>
            <Label>{t("gxpAppRoles")}</Label>
            <Controller
              name="applicationRoles"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  multi
                  allowCreate
                  useOptions={useApplicationRoleOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("gxpAppRoles") })}
                  initialSelectedOptions={seedMany(
                    initialData?.applicationRoles,
                    (r) => String(r.role ?? r.name ?? r.roleName ?? "")
                  )}
                />
              )}
            />
          </div>

          <div>
            <Label>{t("gxpAppGroups")}</Label>
            <Controller
              name="applicationGroups"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  multi
                  allowCreate
                  useOptions={useApplicationGroupOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("gxpAppGroups") })}
                  initialSelectedOptions={seedMany(
                    initialData?.applicationGroups,
                    (g) => String(g.appGroup ?? "")
                  )}
                />
              )}
            />
          </div>

          <div>
            <Label required>{t("gxpAppServiceRequestTypes")}</Label>
            <Controller
              name="applicationServiceRequestTypes"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  multi
                  allowCreate
                  useOptions={useServiceTypeOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", {
                    entity: t("gxpAppServiceRequestTypes")
                  })}
                  initialSelectedOptions={seedMany(
                    initialData?.applicationServiceRequestTypes,
                    (s) => String(s.service ?? "")
                  )}
                />
              )}
            />
            {err("applicationServiceRequestTypes")}
          </div>

          <div>
            <Label>{t("gxpAppModules")}</Label>
            <Controller
              name="applicationModules"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  multi
                  allowCreate
                  useOptions={useModuleOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("gxpAppModules") })}
                  initialSelectedOptions={seedMany(
                    initialData?.applicationModules,
                    (m) => String(m.moduleName ?? "")
                  )}
                />
              )}
            />
          </div>

          <div>
            <Label required>{t("gxpDepartments")}</Label>
            <Controller
              name="departments"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  multi
                  useOptions={useDepartmentOptions}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isReadOnly}
                  placeholder={t("select", { entity: t("department") })}
                  initialSelectedOptions={seedMany(
                    initialData?.departments,
                    (d) => String(d.departmentName ?? "")
                  )}
                />
              )}
            />
            {err("departments")}
          </div>

          <div className="md:col-span-2">
            <Label required>{t("notes")}</Label>
            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <TextArea
                  disabled={isReadOnly}
                  value={field.value}
                  onChange={field.onChange}
                  error={!!errors.notes}
                  hint={errors.notes?.message}
                />
              )}
            />
          </div>

          {/* Attachments — hidden on Copy/bulk-edit: those save through the JSON-only bulk endpoint. */}
          {!hideAttachments && (
            <div className="md:col-span-2">
              <Label>{t("attachments")}</Label>
              {attachments.existing.length ? (
                <div className="mb-3 space-y-2">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {t("previousUploads", {
                      defaultValue: "Previously uploaded"
                    })}{" "}
                    ({attachments.existing.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {attachments.existing.map((a) => {
                      const name = a.name;
                      return (
                        <div
                          key={a.id || a.path}
                          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800"
                          title={name}
                        >
                          {isImageName(a.path) ? (
                            <a
                              href={getGxpImageUrl(a.path)}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0"
                            >
                              <img
                                src={getGxpImageUrl(a.path)}
                                alt={name}
                                className="h-10 w-10 rounded border border-gray-200 object-cover dark:border-gray-700"
                              />
                            </a>
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded bg-gray-200 text-[10px] font-semibold text-gray-800 dark:bg-gray-700 dark:text-gray-100">
                              {(a.path.split(".").pop() || "file")
                                .toUpperCase()
                                .slice(0, 4)}
                            </div>
                          )}
                          <span className="max-w-[160px] truncate text-xs text-gray-800 dark:text-gray-100">
                            {name}
                          </span>
                          {!isReadOnly && (
                            <button
                              type="button"
                              className="text-[11px] font-semibold text-red-600 hover:text-red-700 dark:text-red-400"
                              onClick={() => attachments.removeExisting(a.id)}
                            >
                              {t("remove", { defaultValue: "Remove" })}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              {!isReadOnly && (
                <FileUpload
                  value={attachments.newFiles}
                  onChange={attachments.setNewFiles}
                  multiple={true}
                  maxFiles={10}
                  maxSizeMB={10}
                  blockAudioVideo={true}
                  title={t("attachments", { defaultValue: "Attachments" })}
                  description={t("uploadDescription", {
                    defaultValue:
                      "Upload documents/images. Audio/video not allowed."
                  })}
                />
              )}
            </div>
          )}

          <div className="md:col-span-2">
            <Label>{t("status")}</Label>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Switch
                  checked={field.value === "enabled"}
                  disabled={isReadOnly}
                  onChange={(v: boolean) =>
                    field.onChange(v ? "enabled" : "disabled")
                  }
                  label={
                    field.value === "enabled" ? t("enabled") : t("disabled")
                  }
                />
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

export default GxpApplicationForm;
