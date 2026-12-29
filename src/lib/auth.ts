import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  // users.id is a uuid column, so the library's own random ids would be refused.
  advanced: { database: { generateId: () => crypto.randomUUID() } },
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          // Google has no username to give, and the app needs one.
          mapProfileToUser: (profile) => ({
            username: `${profile.email.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 14)}${Math.floor(Math.random() * 9000 + 1000)}`,
          }),
        },
      }
    : {},
  user: {
    fields: { image: "avatarUrl" },
    additionalFields: { username: { type: "string", required: true, unique: true, input: true } },
    deleteUser: { enabled: true },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const username = String(user.username ?? "").toLowerCase();
          if (!/^[a-z0-9]{3,20}$/.test(username)) {
            throw new APIError("BAD_REQUEST", { message: "A username is 3 to 20 letters and numbers." });
          }
          return { data: { ...user, username } };
        },
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // extended at most once a day
  },
});
