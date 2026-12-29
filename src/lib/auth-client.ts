import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "@/lib/auth";

// No baseURL: the browser calls the address it was served from.
export const authClient = createAuthClient({ plugins: [inferAdditionalFields<typeof auth>()] });

export const { signIn, signUp, signOut, deleteUser } = authClient;
