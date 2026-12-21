import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  /** The base URL of your Express backend server */
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:5000",
});

export const { signIn, signUp, signOut, useSession } = authClient;
