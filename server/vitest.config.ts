import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./test/globalSetup.ts"],
    fileParallelism: false,
    testTimeout: 30000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://postgres:vault@localhost:5432/vault_test",
      BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-123",
      BETTER_AUTH_URL: "http://localhost:4000",
      CLIENT_ORIGIN: "http://localhost:5173",
      STORAGE_DIR: "./test/.storage",
      MAX_UPLOAD_MB: "1",
      ADMIN_EMAILS: "admin@test.local",
    },
  },
});
