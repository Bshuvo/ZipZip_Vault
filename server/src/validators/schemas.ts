import { z } from "zod";

const id = z.string().uuid();
const nullableId = id.nullable();

export const createFolderBody = z.object({ name: z.string().min(1).max(255), parentId: nullableId.optional() });
export const updateFolderBody = z.object({ name: z.string().min(1).max(255).optional(), parentId: nullableId.optional() })
  .refine((v) => v.name !== undefined || v.parentId !== undefined, "Nothing to update");
export const updateFileBody = z.object({ name: z.string().min(1).max(255).optional(), folderId: nullableId.optional() })
  .refine((v) => v.name !== undefined || v.folderId !== undefined, "Nothing to update");
export const listFilesQuery = z.object({
  folderId: z.union([id, z.literal("root")]).optional(),
  search: z.string().max(100).optional(),
  type: z.string().max(100).optional(),
  recent: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
});
export const idParam = z.object({ id });
export const createShareBody = z.object({ fileId: id, email: z.string().email().max(254) });
export const listSharesQuery = z.object({ direction: z.enum(["by-me", "with-me"]).default("by-me"), fileId: id.optional() });
export const createLinkBody = z.object({ fileId: id, expiresInHours: z.number().int().min(1).max(24 * 30).default(24) });
export const linksQuery = z.object({ fileId: id });
export const updateMeBody = z.object({ name: z.string().trim().min(1).max(100) });
export const tokenParam = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/) });
