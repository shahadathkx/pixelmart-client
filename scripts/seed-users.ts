import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const requiredVariables = ["BETTER_AUTH_SECRET", "MONGODB_URI"] as const;
const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length > 0) {
  throw new Error(`Missing required environment variables: ${missingVariables.join(", ")}.`);
}

console.warn(
  "[seed-users] Warning: using a different BETTER_AUTH_SECRET than production will break existing jwks keys.",
);
console.info("[seed-users] Environment validated. No users were created.");
