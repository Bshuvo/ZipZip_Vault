import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { me } from "../middleware/auth.js";
import * as svc from "../services/share.service.js";
import { audit } from "../services/audit.service.js";
import { createLinkBody, createShareBody, idParam, linksQuery, listSharesQuery, tokenParam } from "../validators/schemas.js";
import { streamFile } from "./files.controller.js";
import { publicFile } from "../services/file.service.js";

export async function createShare(req: Request, res: Response) {
  const b = createShareBody.parse(req.body);
  res.status(201).json(await svc.shareWithUser(me(req).id, b.fileId, b.email));
}
export async function listShares(req: Request, res: Response) {
  const q = listSharesQuery.parse(req.query);
  res.json(await svc.listShares(me(req).id, q.direction, q.fileId));
}
export async function revokeShare(req: Request, res: Response) {
  await svc.revokeShare(me(req).id, idParam.parse(req.params).id);
  res.status(204).end();
}

export async function createLink(req: Request, res: Response) {
  const b = createLinkBody.parse(req.body);
  const link = await svc.createLink(me(req).id, b.fileId, b.expiresInHours);
  res.status(201).json({ ...link, url: `${env.CLIENT_ORIGIN}/s/${link.token}` });
}
export async function listLinks(req: Request, res: Response) {
  res.json(await svc.listLinks(me(req).id, linksQuery.parse(req.query).fileId));
}
export async function revokeLink(req: Request, res: Response) {
  await svc.revokeLink(me(req).id, idParam.parse(req.params).id);
  res.status(204).end();
}

// ---- public (token-based) ----
export async function publicLinkInfo(req: Request, res: Response) {
  const link = await svc.resolveLink(tokenParam.parse(req.params).token);
  const f = publicFile(link.file);
  res.json({ file: { name: f.originalName, size: f.size, mimeType: f.mimeType }, expiresAt: link.expiresAt });
}
export async function publicLinkDownload(req: Request, res: Response) {
  const link = await svc.resolveLink(tokenParam.parse(req.params).token);
  await audit(null, "link.download", "file", link.fileId, { linkId: link.id });
     await streamFile(res, link.file);
}
