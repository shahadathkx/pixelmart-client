import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { mongoClient } from "@/lib/mongodb";

const authUrl = process.env.BETTER_AUTH_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!authUrl || !authSecret || !googleClientId || !googleClientSecret) {
  throw new Error(
    "BETTER_AUTH_URL, BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, and GOOGLE_CLIENT_SECRET must be configured.",
  );
}

const createAuth = () =>
  betterAuth({
    appName: "PixelMart",
    baseURL: authUrl,
    secret: authSecret,
    trustedOrigins: [process.env.NEXT_PUBLIC_APP_URL].filter(
      (origin): origin is string => Boolean(origin),
    ),
    database: mongodbAdapter(mongoClient.db(), { client: mongoClient }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 6,
    },
    socialProviders: {
      google: {
        clientId: googleClientId,
        clientSecret: googleClientSecret,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "buyer",
          input: false,
        },
        status: {
          type: "string",
          defaultValue: "active",
          input: false,
        },
        phone: {
          type: "string",
          required: false,
        },
        bio: {
          type: "string",
          required: false,
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer: authUrl,
        },
      }),
    ],
  });

let authInstance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  if (!authInstance) {
    authInstance = createAuth();
  }
  return authInstance;
}
