import '@testing-library/jest-dom'

process.env.MONGODB_DB_NAME = 'petProject_test'

// Глобальні мок-функції для fetch
beforeEach(() => {
  console.error = vi.fn()
  console.log = vi.fn()
  global.fetch = vi.fn()
})

afterEach(() => {
  vi.clearAllMocks()
}) 
