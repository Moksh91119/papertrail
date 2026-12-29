import { z } from "zod";

export const documentTitleSchema = z
  .string()
  .trim()
  .min(1, "Document title is required")
  .max(120, "Title cannot exceed 120 characters");

export const documentContentSchema = z
  .object({
    type: z.literal("doc"),
    content: z.array(z.unknown()).max(10000).optional(),
  })
  .passthrough();

export const createDocumentSchema = z
  .object({
    title: documentTitleSchema.optional(),
    content: documentContentSchema.optional(),
  })
  .strict();

export const updateDocumentSchema = z
  .object({
    title: documentTitleSchema.optional(),
    content: documentContentSchema.optional(),
    expectedVersion: z.number().int().min(0),
  })
  .strict()
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "At least one field must be provided",
  });

export const shareDocumentSchema = z
  .object({
    email: z.string().trim().email("Invalid email address"),
    permission: z.enum(["VIEWER", "EDITOR"]),
  })
  .strict();

export const revokeShareSchema = z
  .object({
    email: z.string().trim().email("Invalid email address"),
  })
  .strict();

export type DocumentContent = z.infer<typeof documentContentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
