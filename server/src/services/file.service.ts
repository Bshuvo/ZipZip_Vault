import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { notFound } from "../utils/errors.js";
import { cleanName } from "../utils/names.js";
import { validateUpload } from "../utils/fileTypes.js";
import { audit } from "./audit.service.js";
import { getOwnedFolder } from "./folder.service.js";
import { storage } from "./storage.service.js";

export type Role = "OWNER" | "VIEWER";

/**
 * Central authorization check for a single file.
 * Returns the file and the caller's role, or throws 404 (never reveals that a file exists).
 */
export async function getFileWithAccess(fileId: string, userId: string) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file) throw notFound("File");
  if (file.ownerId === userId) return { file, role: "OWNER" as Role };
  const share = await prisma.fileShare.findUnique({ where: { fileId_granteeId: { fileId, granteeId: userId } } });
  if (share) return { file, role: "VIEWER" as Role };
  throw notFound("File");
}

export async function getOwnedFile(fileId: string, userId: string) {
  const file = await prisma.file.findFirst({ where: { id: fileId, ownerId: userId } });
  if (!file) throw notFound("File");
  return file;
}

export async function uploadFile(userId: string, originalName: string, data: Buffer, folderId?: string | null) {
  if (folderId) await getOwnedFolder(folderId, userId);
  const name = cleanName(originalName);
  const mimeType = await validateUpload(name, data);
  const storageKey = await storage.save(data);
  try {
    const file = await prisma.file.create({
      data: { ownerId: userId, folderId: folderId ?? null, originalName: name, storageKey, mimeType, size: data.length },
    });
    await audit(userId, "file.upload", "file", file.id, { name, size: data.length });
    return file;
  } catch (e) {
    await storage.remove(storageKey).catch(() => {});
    throw e;
  }
}

export async function listFiles(
  userId: string,
  q: { folderId?: string; search?: string; type?: string; recent?: boolean; limit?: number },
) {
  const where: Prisma.FileWhereInput = { ownerId: userId };
  if (q.folderId === "root") where.folderId = null;
  else if (q.folderId) where.folderId = q.folderId;
  if (q.search) where.originalName = { contains: q.search, mode: "insensitive" };
  if (q.type) where.mimeType = typeFilter(q.type);
  return prisma.file.findMany({
    where,
    orderBy: q.recent ? { createdAt: "desc" } : { originalName: "asc" },
    take: q.limit ?? 500,
  });
}

function typeFilter(type: string): Prisma.StringFilter {
  switch (type) {
    case "image": return { startsWith: "image/" };
    case "pdf": return { equals: "application/pdf" };
    case "text": return { startsWith: "text/" };
    case "office": return { startsWith: "application/vnd.openxmlformats" };
    default: return { equals: type };
  }
}

export async function updateFile(userId: string, id: string, patch: { name?: string; folderId?: string | null }) {
  await getOwnedFile(id, userId);
  const data: { originalName?: string; folderId?: string | null } = {};
  if (patch.name !== undefined) data.originalName = cleanName(patch.name);
  if (patch.folderId !== undefined) {
    if (patch.folderId) await getOwnedFolder(patch.folderId, userId);
    data.folderId = patch.folderId;
  }
  const file = await prisma.file.update({ where: { id }, data });
  await audit(userId, "file.update", "file", id, { name: file.originalName });
  return file;
}

export async function deleteFile(userId: string, id: string) {
  const file = await getOwnedFile(id, userId);
  await prisma.file.delete({ where: { id } }); // cascades shares + links
  await audit(userId, "file.delete", "file", id, { name: file.originalName });
  try {
    await storage.remove(file.storageKey);
  } catch (e) {
    // metadata is gone; the physical file is an orphan that can be reconciled later
    console.error(`orphaned storage key ${file.storageKey}`, e);
  }
}

export async function usageFor(userId: string) {
  const r = await prisma.file.aggregate({ where: { ownerId: userId }, _sum: { size: true }, _count: true });
  return { bytes: r._sum.size ?? 0, files: r._count };
}

export function publicFile<T extends { storageKey: string }>(f: T): Omit<T, "storageKey"> {
  const { storageKey: _omit, ...rest } = f;
  return rest;
}
