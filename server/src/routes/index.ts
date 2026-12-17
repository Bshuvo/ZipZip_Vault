import { Router } from "express";
import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { ah } from "../utils/async.js";
import { requireAuth } from "../middleware/auth.js";
import * as files from "../controllers/files.controller.js";
import * as folders from "../controllers/folders.controller.js";
import * as shares from "../controllers/shares.controller.js";
import * as misc from "../controllers/misc.controller.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1, fields: 5 } });
const publicLimiter = rateLimit({ windowMs: 60_000, limit: env.NODE_ENV === "test" ? 10_000 : 60, standardHeaders: true, legacyHeaders: false });

export const api = Router();

api.get("/health", (_req, res) => void res.json({ status: "ok" }));

// Public share-link access (token is the credential; checked on every request)
api.get("/share-links/:token", publicLimiter, ah(shares.publicLinkInfo));
api.get("/share-links/:token/download", publicLimiter, ah(shares.publicLinkDownload));

// Everything below needs a session
api.use(requireAuth);

api.get("/users/me", ah(misc.getMe));
api.patch("/users/me", ah(misc.patchMe));
api.get("/dashboard", ah(files.dashboard));

api.post("/files", upload.single("file"), ah(files.upload));
api.get("/files", ah(files.list));
api.get("/files/:id", ah(files.get));
api.get("/files/:id/download", ah(files.download));
api.patch("/files/:id", ah(files.update));
api.delete("/files/:id", ah(files.remove));

api.post("/folders", ah(folders.create));
api.get("/folders", ah(folders.list));
api.get("/folders/:id", ah(folders.get));
api.patch("/folders/:id", ah(folders.update));
api.delete("/folders/:id", ah(folders.remove));

api.post("/shares", ah(shares.createShare));
api.get("/shares", ah(shares.listShares));
api.delete("/shares/:id", ah(shares.revokeShare));

api.post("/share-links", ah(shares.createLink));
api.get("/share-links", ah(shares.listLinks));
api.delete("/share-links/:id", ah(shares.revokeLink));

api.get("/audit-logs", ah(misc.auditLogs));
