import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { HttpError } from "../utils/errors.js";

const allowedOrigins = new Set([env.CLIENT_ORIGIN, env.BETTER_AUTH_URL]);

/** CSRF defence in depth: reject state-changing requests from foreign origins. */
export const originCheck: RequestHandler = (req, _res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.has(origin)) return next(new HttpError(403, "Origin not allowed"));
  next();
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) return void res.status(err.status).json({ error: err.message });
  if (err instanceof ZodError) {
    return void res.status(400).json({ error: err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ") });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? `File too large (max ${env.MAX_UPLOAD_MB} MB)` : "Invalid upload";
    return void res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: msg });
  }
  if (err?.type === "entity.parse.failed") return void res.status(400).json({ error: "Malformed JSON" });
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
