import { prisma } from "../db.js";

export async function audit(
  actorId: string | null,
  action: string,
  resourceType: string,
  resourceId?: string | null,
  metadata?: Record<string, string | number | boolean | null>,
) {
  try {
    await prisma.auditLog.create({ data: { actorId, action, resourceType, resourceId: resourceId ?? null, metadata: metadata ?? undefined } });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
