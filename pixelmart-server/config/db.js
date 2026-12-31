import dns from 'node:dns';
import { MongoClient } from 'mongodb';
import 'dotenv/config';

dns.setServers(['8.8.8.8', '1.1.1.1']);

const uri = `mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASSWORD}@cluster0.khhcdmh.mongodb.net/`;
export const client = new MongoClient(uri);

let dbPromise = null;

export async function getDb() {
  if (!dbPromise) {
    dbPromise = client.connect().then(() => {
      console.log('Successfully connected to MongoDB (pixelmart)!');
      return client.db('pixelmart');
    });
  }
  return dbPromise;
}
