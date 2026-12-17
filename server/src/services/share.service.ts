import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../db.js";
import { badRequest, conflict, notFound } from "../utils/errors.js";
import { audit } from "./audit.service.js";
import { getOwnedFile } from "./file.service.js";

const publicUser = { select: { id: true, name: true, email: true } } as const;

export async function shareWithUser(ownerId: string, fileId: string, email: string) {
  const file = await getOwnedFile(fileId, ownerId);
  const grantee = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!grantee) throw notFound("User with that email");
  if (grantee.id === ownerId) throw badRequest("You already own this file");
  const existing = await prisma.fileShare.findUnique({ where: { fileId_granteeId: { fileId, granteeId: grantee.id } } });
  if (existing) throw conflict("Already shared with this user");
  const share = await prisma.fileShare.create({
    data: { fileId, ownerId, granteeId: grantee.id, role: "VIEWER" },
    include: { grantee: publicUser, file: { select: { id: true, originalName: true } } },
  });
  await audit(ownerId, "share.create", "file", file.id, { grantee: grantee.id });
  return share;
}

export async function listShares(userId: string, direction: "by-me" | "with-me", fileId?: string) {
  if (direction === "by-me") {
    return prisma.fileShare.findMany({
      where: { ownerId: userId, ...(fileId ? { fileId } : {}) },
      include: { grantee: publicUser, file: { select: { id: true, originalName: true, size: true, mimeType: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  return prisma.fileShare.findMany({
    where: { granteeId: userId },
    include: { owner: publicUser, file: { select: { id: true, originalName: true, size: true, mimeType: true, createdAt: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function revokeShare(ownerId: string, shareId: string) {
  const share = await prisma.fileShare.findFirst({ where: { id: shareId, ownerId } });
  if (!share) throw notFound("Share");
  await prisma.fileShare.delete({ where: { id: shareId } });
  await audit(ownerId, "share.revoke", "file", share.fileId, { grantee: share.granteeId });
}

// ---------------- share links ----------------
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function createLink(userId: string, fileId: string, expiresInHours: number) {
  await getOwnedFile(fileId, userId);
  const token = randomBytes(32).toString("base64url");
  const link = await prisma.shareLink.create({
    data: { fileId, createdById: userId, tokenHash: hash(token), expiresAt: new Date(Date.now() + expiresInHours * 3600_000) },
  });
  await audit(userId, "link.create", "file", fileId, { linkId: link.id, hours: expiresInHours });
  return { id: link.id, token, expiresAt: link.expiresAt, fileId };
}

export async function listLinks(userId: string, fileId: string) {
  await getOwnedFile(fileId, userId);
  const links = await prisma.shareLink.findMany({ where: { fileId }, orderBy: { createdAt: "desc" } });
  // token hash is never exposed; raw tokens exist only at creation time
  return links.map((l) => ({
    id: l.id, fileId: l.fileId, expiresAt: l.expiresAt, revokedAt: l.revokedAt, createdAt: l.createdAt,
    active: !l.revokedAt && l.expiresAt > new Date(),
  }));
}

export async function revokeLink(userId: string, linkId: string) {
  const link = await prisma.shareLink.findFirst({ where: { id: linkId, createdById: userId } });
  if (!link) throw notFound("Link");
  await prisma.shareLink.update({ where: { id: linkId }, data: { revokedAt: link.revokedAt ?? new Date() } });
  await audit(userId, "link.revoke", "file", link.fileId, { linkId });
}

/** Validates token, expiry, revocation and that the file still exists. Same error for all failures. */
export async function resolveLink(token: string) {
  const link = await prisma.shareLink.findUnique({ where: { tokenHash: hash(token) }, include: { file: true } });
  if (!link || link.revokedAt || link.expiresAt <= new Date()) throw notFound("Link");
  return link;
}
