import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth.js";
import { HttpError } from "../utils/errors.js";

export interface AuthedUser { id: string; email: string; name: string; role: string }
declare module "express-serve-static-core" {
  interface Request { user?: AuthedUser }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) throw new HttpError(401, "Authentication required");
    const u = session.user as any;
    req.user = { id: u.id, email: u.email, name: u.name, role: u.role ?? "user" };
    next();
  } catch (e) {
    next(e);
  }
}

export const me = (req: Request): AuthedUser => req.user!;
