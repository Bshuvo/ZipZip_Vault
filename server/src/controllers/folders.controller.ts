import type { Request, Response } from "express";
import { z } from "zod";
import { me } from "../middleware/auth.js";
import * as svc from "../services/folder.service.js";
import { createFolderBody, idParam, updateFolderBody } from "../validators/schemas.js";
import { publicFile } from "../services/file.service.js";

export async function create(req: Request, res: Response) {
  const b = createFolderBody.parse(req.body);
  res.status(201).json(await svc.createFolder(me(req).id, b.name, b.parentId));
}
export async function list(req: Request, res: Response) {
  if (req.query.all === "true") return void res.json(await svc.listAllFolders(me(req).id));
  const parentId = z.string().uuid().optional().parse(req.query.parentId) ?? null;
  res.json(await svc.listFolders(me(req).id, parentId));
}
export async function get(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const d = await svc.folderDetail(me(req).id, id);
  res.json({ ...d, files: d.files.map(publicFile) });
}
export async function update(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  res.json(await svc.updateFolder(me(req).id, id, updateFolderBody.parse(req.body)));
}
export async function remove(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  await svc.deleteFolder(me(req).id, id);
  res.status(204).end();
}
