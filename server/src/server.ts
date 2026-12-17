import fs from "node:fs";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

fs.mkdirSync(env.STORAGE_DIR, { recursive: true, mode: 0o700 });
createApp().listen(env.PORT, () => {
  console.log(`Secure Document Vault API listening on :${env.PORT} (${env.NODE_ENV})`);
});
