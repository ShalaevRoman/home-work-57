import '@testing-library/jest-dom'
import { connectDb, closeDb } from './src/db.mjs'

process.env.MONGODB_DB_NAME = 'petProject_test'

beforeAll(async () => {
  await connectDb()
})

afterAll(async () => {
  await closeDb()
})

beforeEach(() => {
  console.error = vi.fn()
  console.log = vi.fn()
  global.fetch = vi.fn()
})

afterEach(() => {
  vi.clearAllMocks()
})