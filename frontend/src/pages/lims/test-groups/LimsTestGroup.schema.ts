import { z } from "zod";

/** Rule 3: friendly, inline validation mirroring the server's rules. */
export const limsTestGroupSchema = z.object({
  inspectionPlan: z.string().optional(),
  testGroupId: z
    .string()
    .min(1, "Test group ID is required")
    .max(50, "Test group ID must not exceed 50 characters"),
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must not exceed 100 characters"),
  description: z
    .string()
    .max(200, "Description must not exceed 200 characters")
    .optional(),
  group: z.string().optional()
});

export type LimsTestGroupFormValues = z.infer<typeof limsTestGroupSchema>;

/** Copy mode leaves the business ID blank + disabled (server always mints a fresh
 * one — see LimsTestGroupForm) — same shape, minus the required check. */
export const limsTestGroupCopySchema = limsTestGroupSchema.extend({
  testGroupId: z.string().max(50)
});
