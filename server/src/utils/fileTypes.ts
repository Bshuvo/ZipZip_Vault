import path from "node:path";
import { fileTypeFromBuffer } from "file-type";
import { badRequest } from "./errors.js";

/** Extension allow-list -> canonical MIME type. The client-declared MIME is never trusted. */
export const ALLOWED: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".csv": "text/csv",
  ".json": "application/json",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".zip": "application/zip",
};
const TEXT_EXT = new Set([".txt", ".md", ".csv", ".json"]);

/** Returns the canonical MIME type or throws 400. Checks extension AND magic bytes. */
export async function validateUpload(originalName: string, buf: Buffer): Promise<string> {
  const ext = path.extname(originalName).toLowerCase();
  const mime = ALLOWED[ext];
  if (!mime) throw badRequest(`File type "${ext || "unknown"}" is not allowed`);
  if (buf.length === 0) throw badRequest("File is empty");

  const detected = await fileTypeFromBuffer(buf);
  if (TEXT_EXT.has(ext)) {
    if (detected || buf.subarray(0, 8000).includes(0)) throw badRequest("File content does not match its extension");
    return mime;
  }
  if (!detected) throw badRequest("File content does not match its extension");
  const ok =
    detected.mime === mime ||
    (ext === ".jpg" && detected.mime === "image/jpeg") ||
    // Office files are zip containers; some are detected generically as zip
    ([".docx", ".xlsx", ".pptx"].includes(ext) && detected.mime === "application/zip");
  if (!ok) throw badRequest("File content does not match its extension");
  return mime;
}
