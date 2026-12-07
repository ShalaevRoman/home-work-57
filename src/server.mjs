import { connectDb } from './db.mjs'
import app from './app.mjs'

await connectDb()
const server = app.listen(3000)

export { app, server }