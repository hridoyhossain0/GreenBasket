import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db("GreenBasket");

/**
 * Next.js-local Better Auth instance (used by /api/auth/[...all]).
 * NOTE: The main app auth source of truth is the Express server (server/src/config/auth.ts),
 * which owns role/status/assignedStoreId and the JWT payload. This local instance is kept in
 * sync for role fields so local auth routes (if used) do not silently drop role to default.
 */
export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  database: mongodbAdapter(db, {
    client,
  }),
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "CUSTOMER",
        input: false,
      },
      status: {
        type: "string",
        required: true,
        defaultValue: "ACTIVE",
        input: false,
      },
      assignedStoreId: {
        type: "string",
        required: false,
        defaultValue: null,
        input: false,
      },
    },
  },
});