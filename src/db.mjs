import 'dotenv/config'
import { MongoClient } from 'mongodb'

const client = new MongoClient(process.env.MONGODB_URI)

export async function connectDb() {
  await client.connect()
  console.log('Connected to MongoDB Atlas')
}

export function getDb() {
  return client.db(process.env.MONGODB_DB_NAME)
}

export async function closeDb() {
  await client.close()
}
