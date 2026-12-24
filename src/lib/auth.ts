import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { mongoClient } from "@/lib/mongodb";

const authUrl = process.env.BETTER_AUTH_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;
const appUrl = process.env.NEXT_PUBLIC_APP_URL;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!authUrl || !authSecret || !appUrl || !googleClientId || !googleClientSecret) {
  throw new Error(
    "BETTER_AUTH_URL, BETTER_AUTH_SECRET, NEXT_PUBLIC_APP_URL, GOOGLE_CLIENT_ID, and GOOGLE_CLIENT_SECRET must be configured.",
  );
}

const createAuth = () =>
  betterAuth({
    appName: "PixelMart",
    baseURL: authUrl,
    secret: authSecret,
    trustedOrigins: [appUrl],
    database: mongodbAdapter(mongoClient.db(), { client: mongoClient }),
    emailAndPassword: {
      enabled: true,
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
