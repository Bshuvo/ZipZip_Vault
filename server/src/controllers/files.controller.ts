import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { badRequest } from "../utils/errors.js";
import { me } from "../middleware/auth.js";
import * as files from "../services/file.service.js";
import { audit } from "../services/audit.service.js";
import { storage } from "../services/storage.service.js";
import {
  idParam,
  listFilesQuery,
  updateFileBody,
} from "../validators/schemas.js";

export async function upload(req: Request, res: Response) {
  if (!req.file) throw badRequest("No file provided (field name: file)");

  const folderId =
    z.string().uuid().optional().or(z.literal("")).parse(req.body?.folderId) ||
    null;

  const name = Buffer.from(req.file.originalname, "latin1").toString("utf8");

  const file = await files.uploadFile(
    me(req).id,
    name,
    req.file.buffer,
    folderId,
  );

  res.status(201).json(files.publicFile(file));
}

export async function list(req: Request, res: Response) {
  const q = listFilesQuery.parse(req.query);
  const rows = await files.listFiles(me(req).id, {
    ...q,
    recent: q.recent === "true",
  });

  res.json(rows.map(files.publicFile));
}

export async function get(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const { file, role } = await files.getFileWithAccess(id, me(req).id);

  res.json({ ...files.publicFile(file), role });
}

export async function streamFile(
  res: Response,
  file: {
    storageKey: string;
    originalName: string;
    mimeType: string;
    size: number;
  },
) {
  try {
    const s = await storage.stream(file.storageKey);

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(file.size));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    const safe = encodeURIComponent(file.originalName);

    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${safe}`,
    );

    s.on("error", () => {
      if (!res.headersSent) {
        res.status(404).json({ error: "File content missing" });
      } else {
        res.destroy();
      }
    });

    s.pipe(res);
  } catch {
    if (!res.headersSent) {
      res.status(404).json({ error: "File content missing" });
    } else {
      res.destroy();
    }
  }
}

export async function download(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const { file } = await files.getFileWithAccess(id, me(req).id);

  await audit(me(req).id, "file.download", "file", file.id, {
    name: file.originalName,
  });

  await streamFile(res, file);
}

export async function update(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const body = updateFileBody.parse(req.body);

  res.json(files.publicFile(await files.updateFile(me(req).id, id, body)));
}

export async function remove(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);

  await files.deleteFile(me(req).id, id);
  res.status(204).end();
}

export async function dashboard(req: Request, res: Response) {
  const u = me(req);

  const [usage, recent, folders, shared] = await Promise.all([
    files.usageFor(u.id),
    files.listFiles(u.id, { recent: true, limit: 5 }),
    prisma.folder.findMany({
      where: { ownerId: u.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.fileShare.findMany({
      where: { granteeId: u.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        file: {
          select: { id: true, originalName: true, size: true },
        },
        owner: {
          select: { name: true, email: true },
        },
      },
    }),
  ]);

  res.json({
    usage,
    recent: recent.map(files.publicFile),
    folders,
    shared,
  });
}
