import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { mongoClient, mongoDatabase } from "@/lib/mongodb";

const authUrl = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");
const authSecret = process.env.BETTER_AUTH_SECRET;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");

if (!authSecret) {
  throw new Error("Missing required environment variable: BETTER_AUTH_SECRET.");
}

const missingEnvironmentVariables = [
  ["GOOGLE_CLIENT_ID", googleClientId],
  ["GOOGLE_CLIENT_SECRET", googleClientSecret],
  ["BETTER_AUTH_URL", authUrl],
].flatMap(([name, value]) => (value ? [] : [name]));

if (missingEnvironmentVariables.length > 0) {
  console.error("[auth] Missing environment variables:", missingEnvironmentVariables);
}

if (!authUrl || !googleClientId || !googleClientSecret) {
  throw new Error(
    "BETTER_AUTH_URL, GOOGLE_CLIENT_ID, and GOOGLE_CLIENT_SECRET must be configured.",
  );
}

const createAuth = () =>
  betterAuth({
    appName: "PixelMart",
    baseURL: authUrl,
    secret: authSecret,
    trustedOrigins: [appUrl, authUrl].filter((origin): origin is string => Boolean(origin)),
    database: mongodbAdapter(mongoDatabase, { client: mongoClient }),
    session: {
      cookieCache: {
        enabled: false,
      },
    },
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
          returned: true,
        },
        status: {
          type: "string",
          defaultValue: "active",
          input: false,
          returned: true,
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
