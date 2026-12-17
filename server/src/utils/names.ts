import { badRequest } from "./errors.js";

/** Normalises user-supplied display names (file / folder). Never used as a path. */
export function cleanName(input: string): string {
  const base = input.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "").replace(/[\\/]+/g, "_").trim();
  if (!base || base === "." || base === ".." || base.replace(/\./g, "") === "") {
    throw badRequest("Invalid name");
  }
  if (base.length > 255) throw badRequest("Name is too long (max 255 characters)");
  return base;
}
