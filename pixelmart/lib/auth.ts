import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const mongoUrl = process.env.MONGODB_URL;
if (!mongoUrl) {
  throw new Error("MONGODB_URL is not defined in environment variables");
}

const client = new MongoClient(mongoUrl);
const db = client.db('pixelmart');

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
});