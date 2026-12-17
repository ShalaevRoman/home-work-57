import 'dotenv/config'
import mongoose from 'mongoose'

export async function connectDb() {
  const options = process.env.MONGODB_DB_NAME ? { dbName: process.env.MONGODB_DB_NAME } : {}
  await mongoose.connect(process.env.MONGODB_URI, options)
  console.log('Connected to MongoDB via Mongoose')
}

export function getDb() {
  return mongoose.connection.db
}

export async function closeDb() {
  await mongoose.connection.close()
}
