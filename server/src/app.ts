import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import { env } from "./config/env.js";
import { errorHandler, originCheck } from "./middleware/security.js";
import { api } from "./routes/index.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  if (env.TRUST_PROXY) app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        // allow plain-http local/LAN demos; HTTPS hosts are unaffected
        directives: { "upgrade-insecure-requests": null },
      },
    }),
  );
  app.use(cors({ origin: [env.CLIENT_ORIGIN], credentials: true }));
  app.use(originCheck);

  // Better Auth must be mounted BEFORE express.json()
  app.all("/api/auth/*", toNodeHandler(auth));

  app.use(express.json({ limit: "100kb" }));
  app.get("/health", (_req, res) => void res.json({ status: "ok" }));
  app.use("/api", api);
  app.use("/api", (_req, res) => void res.status(404).json({ error: "Not found" }));

  // Optional: serve the built React app (single-service deployment)
  const here = path.dirname(fileURLToPath(import.meta.url));
  const clientDist = path.resolve(here, "../../client/dist");
  if (env.NODE_ENV === "production" && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get("*", (_req, res) => void res.sendFile(path.join(clientDist, "index.html")));
  }

  app.use(errorHandler);
  return app;
}
