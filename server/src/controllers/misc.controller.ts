import type { Request, Response } from "express";
import { prisma } from "../db.js";
import { me } from "../middleware/auth.js";
import { usageFor } from "../services/file.service.js";
import { audit } from "../services/audit.service.js";
import { updateMeBody } from "../validators/schemas.js";

export async function getMe(req: Request, res: Response) {
  const u = me(req);
  res.json({ ...u, usage: await usageFor(u.id) });
}
export async function patchMe(req: Request, res: Response) {
  const u = me(req);
  const { name } = updateMeBody.parse(req.body);
  await prisma.user.update({ where: { id: u.id }, data: { name } });
  await audit(u.id, "user.update", "user", u.id);
  res.json({ ...u, name });
}
export async function auditLogs(req: Request, res: Response) {
  const u = me(req);
  const logs = await prisma.auditLog.findMany({
    where: u.role === "admin" ? {} : { actorId: u.id },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { email: true } } },
  });
  res.json(logs.map((l) => ({ id: l.id, action: l.action, resourceType: l.resourceType, resourceId: l.resourceId, metadata: l.metadata, createdAt: l.createdAt, actor: l.actor?.email ?? null })));
}
