import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  /** Base URL of the Express backend that hosts Better Auth at /api/auth */
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:5000",
});

export const { signIn, signUp, signOut, useSession } = authClient;
