import { prisma } from "../db.js";
import { badRequest, conflict, notFound } from "../utils/errors.js";
import { cleanName } from "../utils/names.js";
import { audit } from "./audit.service.js";

/** Loads a folder only if the user owns it. 404 for both "missing" and "not yours". */
export async function getOwnedFolder(id: string, userId: string) {
  const f = await prisma.folder.findFirst({ where: { id, ownerId: userId } });
  if (!f) throw notFound("Folder");
  return f;
}

export async function createFolder(userId: string, name: string, parentId?: string | null) {
  if (parentId) await getOwnedFolder(parentId, userId);
  const clean = cleanName(name);
  await assertNameFree(userId, parentId ?? null, clean);
  const folder = await prisma.folder.create({ data: { name: clean, ownerId: userId, parentId: parentId ?? null } });
  await audit(userId, "folder.create", "folder", folder.id, { name: clean });
  return folder;
}

async function assertNameFree(userId: string, parentId: string | null, name: string, exceptId?: string) {
  const clash = await prisma.folder.findFirst({
    where: { ownerId: userId, parentId, name: { equals: name, mode: "insensitive" }, ...(exceptId ? { id: { not: exceptId } } : {}) },
  });
  if (clash) throw conflict("A folder with this name already exists here");
}

export async function listFolders(userId: string, parentId: string | null) {
  if (parentId) await getOwnedFolder(parentId, userId);
  return prisma.folder.findMany({
    where: { ownerId: userId, parentId },
    orderBy: { name: "asc" },
    include: { _count: { select: { files: true, children: true } } },
  });
}

export async function listAllFolders(userId: string) {
  return prisma.folder.findMany({ where: { ownerId: userId }, orderBy: { name: "asc" }, select: { id: true, name: true, parentId: true } });
}

export async function folderDetail(userId: string, id: string) {
  const folder = await getOwnedFolder(id, userId);
  const breadcrumbs: { id: string; name: string }[] = [];
  let cur: { id: string; name: string; parentId: string | null } | null = folder;
  let guard = 0;
  while (cur && guard++ < 100) {
    breadcrumbs.unshift({ id: cur.id, name: cur.name });
    cur = cur.parentId ? await prisma.folder.findFirst({ where: { id: cur.parentId, ownerId: userId } }) : null;
  }
  const [children, files] = await Promise.all([
    listFolders(userId, id),
    prisma.file.findMany({ where: { ownerId: userId, folderId: id }, orderBy: { originalName: "asc" } }),
  ]);
  return { folder, breadcrumbs, children, files };
}

export async function updateFolder(userId: string, id: string, patch: { name?: string; parentId?: string | null }) {
  const folder = await getOwnedFolder(id, userId);
  const data: { name?: string; parentId?: string | null } = {};
  if (patch.name !== undefined) data.name = cleanName(patch.name);
  if (patch.parentId !== undefined) {
    if (patch.parentId) {
      if (patch.parentId === id) throw badRequest("A folder cannot be moved into itself");
      await getOwnedFolder(patch.parentId, userId);
      // prevent cycles: walk up from the new parent
      let cur: string | null = patch.parentId;
      let guard = 0;
      while (cur && guard++ < 200) {
        if (cur === id) throw badRequest("A folder cannot be moved into its own subfolder");
        const p: { parentId: string | null } | null = await prisma.folder.findUnique({ where: { id: cur }, select: { parentId: true } });
        cur = p?.parentId ?? null;
      }
    }
    data.parentId = patch.parentId;
  }
  await assertNameFree(userId, data.parentId !== undefined ? data.parentId : folder.parentId, data.name ?? folder.name, id);
  const updated = await prisma.folder.update({ where: { id }, data });
  await audit(userId, "folder.update", "folder", id, { name: updated.name });
  return updated;
}

export async function deleteFolder(userId: string, id: string) {
  await getOwnedFolder(id, userId);
  const [kids, files] = await Promise.all([
    prisma.folder.count({ where: { parentId: id } }),
    prisma.file.count({ where: { folderId: id } }),
  ]);
  if (kids || files) throw conflict("Folder is not empty. Move or delete its contents first.");
  await prisma.folder.delete({ where: { id } });
  await audit(userId, "folder.delete", "folder", id);
}
