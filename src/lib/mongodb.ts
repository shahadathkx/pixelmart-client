import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI must be configured for authentication.");
}

const globalForMongo = globalThis as typeof globalThis & {
  pixelmartMongoClient?: MongoClient;
};

export const mongoClient =
  globalForMongo.pixelmartMongoClient ?? new MongoClient(uri);

if (!globalForMongo.pixelmartMongoClient) {
  globalForMongo.pixelmartMongoClient = mongoClient;
}
