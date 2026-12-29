
import express from 'express';
import dns from 'node:dns';
import { MongoClient } from 'mongodb';
import 'dotenv/config'

dns.setServers(['8.8.8.8', '1.1.1.1']);


const app = express();
const port = 5000;

const client = new MongoClient(`mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASSWORD}@cluster0.khhcdmh.mongodb.net/`);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}


app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

connectToMongoDB();