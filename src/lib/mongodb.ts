import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI must be configured for authentication.");
}

const mongoUrl = new URL(uri);
const configuredDatabaseName = decodeURIComponent(mongoUrl.pathname.slice(1));
const databaseName = configuredDatabaseName || "test";

console.error("[mongodb] Using database:", databaseName);
if (!configuredDatabaseName) {
  console.error("[mongodb] MONGODB_URI has no database path; using the MongoDB default database.");
  mongoUrl.pathname = `/${encodeURIComponent(databaseName)}`;
}
const explicitMongoUri = mongoUrl.toString();

const globalForMongo = globalThis as typeof globalThis & {
  pixelmartMongoClient?: MongoClient;
};

export const mongoClient =
  globalForMongo.pixelmartMongoClient ?? new MongoClient(explicitMongoUri);

export const mongoDatabase = mongoClient.db(databaseName);

if (!globalForMongo.pixelmartMongoClient) {
  globalForMongo.pixelmartMongoClient = mongoClient;
}
