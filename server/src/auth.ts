import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db.js";
import { env } from "./config/env.js";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.CLIENT_ORIGIN, env.BETTER_AUTH_URL],
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128, autoSignIn: true },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "user", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: { ...user, role: env.ADMIN_EMAIL_LIST.includes(user.email.toLowerCase()) ? "admin" : "user" },
        }),
      },
    },
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    // behind a proxy (Render, nginx...) take the client IP from X-Forwarded-For for auth rate limiting
    ...(env.TRUST_PROXY ? { ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } } : {}),
  },
});
