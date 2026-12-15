import app from '../app.mjs'
import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest'
import request from 'supertest'
import { getDb } from '../db.mjs'

let testUserId
let testArticleId
let testUserName
let testArticleTitle
const NON_EXISTENT_ID = 'non-existent-id'
let agent

describe('Express REST API', () => {
  beforeAll(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})

    // Створюємо agent щоб cookie з JWT токеном зберігалась між запитами
    agent = request.agent(app)
    await agent.post('/auth/register').send({ email: 'testuser@test.com', password: 'testpass' })
    await agent.post('/auth/login').send({ email: 'testuser@test.com', password: 'testpass' })

    // GET /users повертає HTML, тому тестові ID отримуємо через POST
    const newUserResp = await agent.post('/users').send({ name: 'Test User For ID' })
    testUserId = newUserResp.body.id
    testUserName = newUserResp.body.name

    const newArticleResp = await request(app).post('/articles').send({ title: 'Test Article For ID' })
    testArticleId = newArticleResp.body.id
    testArticleTitle = newArticleResp.body.title
  })

  afterAll(() => {
    vi.restoreAllMocks()
  })

  // Тестування маршруту "/"
  describe('Root Route', () => {
    test('GET / повинен повертати статус 200 та правильне повідомлення', async () => {
      const response = await request(app).get('/')

      expect(response.status).toBe(200)
      expect(response.text).toMatch(/Get root route/i)
    })
  })

  // Тестування маршрутів "/users"
  describe('Users Routes', () => {
    test('GET /users повинен повертати статус 200 та HTML-сторінку зі списком користувачів', async () => {
      const response = await agent.get('/users')

      expect(response.status).toBe(200)
      expect(response.type).toMatch(/html/)
      expect(response.text).toContain(testUserName)
    })

    test('POST /users повинен повертати статус 201 та правильне повідомлення, і створювати користувача', async () => {
      const testName = 'New Test User ' + Date.now()
      const response = await agent.post('/users').send({ name: testName })

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('id')
      expect(response.body).toHaveProperty('name', testName)

      // Перевіряємо через GET /users/:id, що HTML містить дані нового користувача
      const getResp = await agent.get(`/users/${response.body.id}`)
      expect(getResp.status).toBe(200)
      expect(getResp.type).toMatch(/html/)
      expect(getResp.text).toContain(response.body.id)
      expect(getResp.text).toContain(testName)
    })

    test('POST /users повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await agent.post('/users').send({ name: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await agent.post('/users').send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('GET /users/:userId повинен повертати статус 200 та HTML-сторінку з даними користувача', async () => {
      const response = await agent.get(`/users/${testUserId}`)

      expect(response.status).toBe(200)
      expect(response.type).toMatch(/html/)
      expect(response.text).toContain(testUserId)
      expect(response.text).toContain(testUserName)
    })

    test('GET /users/:userId повинен повертати статус 404 для неіснуючого користувача', async () => {
      const response = await agent.get(`/users/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('PUT /users/:userId повинен повертати статус 200, правильне повідомлення та оновлювати користувача', async () => {
      const newName = 'Updated User ' + Date.now()
      const response = await agent.put(`/users/${testUserId}`).send({ name: newName })

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        id: testUserId,
        name: newName
      })

      // Перевіряємо через GET /users/:userId, що HTML містить оновлені дані
      const getResp = await agent.get(`/users/${testUserId}`)
      expect(getResp.status).toBe(200)
      expect(getResp.type).toMatch(/html/)
      expect(getResp.text).toContain(newName)

      testUserName = newName
    })

    test('PUT /users/:userId повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await agent.put(`/users/${testUserId}`).send({ name: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await agent.put(`/users/${testUserId}`).send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('PUT /users/:userId повинен повертати статус 404 для неіснуючого користувача', async () => {
      const response = await agent.put(`/users/${NON_EXISTENT_ID}`).send({ name: 'Updated User' })

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('DELETE /users/:userId повинен повертати статус 204 без вмісту та видаляти користувача', async () => {
      // Створюємо тимчасового користувача для видалення через API
      const createResp = await agent.post('/users').send({ name: 'Temporary User' })
      const tempUserId = createResp.body.id

      const deleteResp = await agent.delete(`/users/${tempUserId}`)
      expect(deleteResp.status).toBe(204)
      expect(deleteResp.text).toBe('')

      // Перевіряємо через GET /users/:id, що користувача видалено
      const getAfter = await agent.get(`/users/${tempUserId}`)
      expect(getAfter.status).toBe(404)
      expect(getAfter.text).toMatch(/Not Found/i)
    })

    test('DELETE /users/:userId повинен повертати статус 404 для неіснуючого користувача', async () => {
      const response = await agent.delete(`/users/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })
  })

  // Тестування маршрутів "/articles"
  describe('Articles Routes', () => {
    test('GET /articles повинен повертати статус 200 та HTML-сторінку зі списком статей', async () => {
      const response = await request(app).get('/articles')

      expect(response.status).toBe(200)
      expect(response.type).toMatch(/html/)
      expect(response.text).toContain(testArticleTitle)
    })

    test('POST /articles повинен повертати статус 201 та правильне повідомлення, і створювати статтю', async () => {
      const testTitle = 'New Test Article ' + Date.now()
      const response = await request(app).post('/articles').send({ title: testTitle })

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('id')
      expect(response.body).toHaveProperty('title', testTitle)

      // Перевіряємо через GET /articles/:id, що HTML містить дані нової статті
      const getResp = await request(app).get(`/articles/${response.body.id}`)
      expect(getResp.status).toBe(200)
      expect(getResp.type).toMatch(/html/)
      expect(getResp.text).toContain(response.body.id)
      expect(getResp.text).toContain(testTitle)
    })

    test('POST /articles повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await request(app).post('/articles').send({ title: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await request(app).post('/articles').send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('GET /articles/:articleId повинен повертати статус 200 та HTML-сторінку з даними статті', async () => {
      const response = await request(app).get(`/articles/${testArticleId}`)

      expect(response.status).toBe(200)
      expect(response.type).toMatch(/html/)
      expect(response.text).toContain(testArticleId)
      expect(response.text).toContain(testArticleTitle)
    })

    test('GET /articles/:articleId повинен повертати статус 404 для неіснуючої статті', async () => {
      const response = await request(app).get(`/articles/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('PUT /articles/:articleId повинен повертати статус 200, правильне повідомлення та оновлювати статтю', async () => {
      const newTitle = 'Updated Article ' + Date.now()
      const response = await request(app).put(`/articles/${testArticleId}`).send({ title: newTitle })

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        id: testArticleId,
        title: newTitle
      })

      // Перевіряємо через GET /articles/:id, що HTML містить оновлені дані
      const getResp = await request(app).get(`/articles/${testArticleId}`)
      expect(getResp.status).toBe(200)
      expect(getResp.type).toMatch(/html/)
      expect(getResp.text).toContain(newTitle)

      testArticleTitle = newTitle
    })

    test('PUT /articles/:articleId повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await request(app).put(`/articles/${testArticleId}`).send({ title: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await request(app).put(`/articles/${testArticleId}`).send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('PUT /articles/:articleId повинен повертати статус 404 для неіснуючої статті', async () => {
      const response = await request(app).put(`/articles/${NON_EXISTENT_ID}`).send({ title: 'Updated Article' })

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('DELETE /articles/:articleId повинен повертати статус 204 без вмісту та видаляти статтю', async () => {
      // Створюємо тимчасову статтю для видалення через API
      const createResp = await request(app).post('/articles').send({ title: 'Temporary Article' })
      const tempArticleId = createResp.body.id

      const deleteResp = await request(app).delete(`/articles/${tempArticleId}`)
      expect(deleteResp.status).toBe(204)
      expect(deleteResp.text).toBe('')

      // Перевіряємо через GET /articles/:id, що статтю видалено
      const getAfter = await request(app).get(`/articles/${tempArticleId}`)
      expect(getAfter.status).toBe(404)
      expect(getAfter.text).toMatch(/Not Found/i)
    })

    test('DELETE /articles/:articleId повинен повертати статус 404 для неіснуючої статті', async () => {
      const response = await request(app).delete(`/articles/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })
  })

  // Тестування обробки помилок
  describe('Error Handling', () => {
    test('Запит до неіснуючого маршруту повинен повертати статус 404', async () => {
      const response = await request(app).get('/nonexistent-route')

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('Глобальна обробка помилок повинна повертати статус 500', async () => {
      const usersModel = await import('../models/users.mjs')
      vi.spyOn(usersModel.users, 'set').mockImplementationOnce(() => {
        throw new Error('Test internal error')
      })

      const response = await agent.post('/users').send({ name: 'Error User' })

      expect(response.status).toBe(500)
      expect(response.text).toMatch(/Internal Server Error/i)

      vi.restoreAllMocks()
    })
  })

  // Тестування Passport авторизації
  describe('Passport Auth', () => {
    test('GET /users без сесії повинен повертати статус 401', async () => {
      const response = await request(app).get('/users')

      expect(response.status).toBe(401)
      expect(response.text).toMatch(/Unauthorized/i)
    })

    test('POST /users без сесії повинен повертати статус 401', async () => {
      const response = await request(app).post('/users').send({ name: 'Test' })

      expect(response.status).toBe(401)
      expect(response.text).toMatch(/Unauthorized/i)
    })

    test('GET /users/:id без сесії повинен повертати статус 401', async () => {
      const response = await request(app).get('/users/some-id')

      expect(response.status).toBe(401)
      expect(response.text).toMatch(/Unauthorized/i)
    })

    test('PUT /users/:id без сесії повинен повертати статус 401', async () => {
      const response = await request(app).put('/users/some-id').send({ name: 'Test' })

      expect(response.status).toBe(401)
      expect(response.text).toMatch(/Unauthorized/i)
    })

    test('DELETE /users/:id без сесії повинен повертати статус 401', async () => {
      const response = await request(app).delete('/users/some-id')

      expect(response.status).toBe(401)
      expect(response.text).toMatch(/Unauthorized/i)
    })

    test('POST /auth/register повинен повертати статус 201 та дані користувача без пароля', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({ email: 'newuser@test.com', password: 'newpass' })

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('id')
      expect(response.body).toHaveProperty('email', 'newuser@test.com')
      expect(response.body).not.toHaveProperty('password')
    })

    test('POST /auth/register з тим самим email повинен повертати статус 409', async () => {
      await request(app).post('/auth/register').send({ email: 'dup@test.com', password: 'pass' })
      const response = await request(app)
        .post('/auth/register')
        .send({ email: 'dup@test.com', password: 'pass' })

      expect(response.status).toBe(409)
      expect(response.text).toMatch(/already exists/i)
    })

    test('POST /auth/register без обовязкових полів повинен повертати статус 400', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({ email: '', password: '' })

      expect(response.status).toBe(400)
    })

    test('POST /auth/login з неправильним паролем повинен повертати статус 401', async () => {
      await request(app).post('/auth/register').send({ email: 'login@test.com', password: 'correctpass' })
      const response = await request(app)
        .post('/auth/login')
        .send({ email: 'login@test.com', password: 'wrongpass' })

      expect(response.status).toBe(401)
    })

    test('POST /auth/login з неіснуючим email повинен повертати статус 401', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({ email: 'nobody@test.com', password: 'pass' })

      expect(response.status).toBe(401)
    })
  })

  // Тестування захищеного маршруту та logout
  describe('Protected Route & Logout', () => {
    test('GET /protected без сесії повинен повертати статус 401', async () => {
      const response = await request(app).get('/protected')

      expect(response.status).toBe(401)
      expect(response.text).toMatch(/Unauthorized/i)
    })

    test('GET /protected з активною сесією повинен повертати статус 200 та дані без пароля', async () => {
      const authAgent = request.agent(app)
      await authAgent.post('/auth/register').send({ email: 'protected@test.com', password: 'pass123' })
      await authAgent.post('/auth/login').send({ email: 'protected@test.com', password: 'pass123' })

      const response = await authAgent.get('/protected')

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('message', 'Protected data')
      expect(response.body.user).toHaveProperty('email', 'protected@test.com')
      expect(response.body.user).not.toHaveProperty('password')
    })

    test('POST /auth/logout повинен повертати статус 200', async () => {
      const authAgent = request.agent(app)
      await authAgent.post('/auth/register').send({ email: 'logout@test.com', password: 'pass123' })
      await authAgent.post('/auth/login').send({ email: 'logout@test.com', password: 'pass123' })

      const response = await authAgent.post('/auth/logout')

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('message', 'Logged out')
    })

    test('GET /protected після logout повинен повертати статус 401', async () => {
      const authAgent = request.agent(app)
      await authAgent.post('/auth/register').send({ email: 'afterlogout@test.com', password: 'pass123' })
      await authAgent.post('/auth/login').send({ email: 'afterlogout@test.com', password: 'pass123' })
      await authAgent.post('/auth/logout')

      const response = await authAgent.get('/protected')

      expect(response.status).toBe(401)
    })
  })

  // Тестування cookie теми
  describe('Theme Cookie', () => {
    test('POST /theme повинен зберегти тему і повернути статус 200', async () => {
      const response = await request(app)
        .post('/theme')
        .send({ theme: 'dark' })

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ theme: 'dark' })
    })

    test('GET /theme повинен повернути збережену тему', async () => {
      const themeAgent = request.agent(app)
      await themeAgent.post('/theme').send({ theme: 'dark' })
      const response = await themeAgent.get('/theme')

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ theme: 'dark' })
    })

    test('GET /theme без cookie повинен повернути тему за замовчуванням', async () => {
      const response = await request(app).get('/theme')

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ theme: 'light' })
    })
  })

  // Тестування маршрутів "/data" (MongoDB Atlas)
  describe('Data Route', () => {
    let insertedId

    test('GET /data повинен повертати статус 200 та масив', async () => {
      const response = await request(app).get('/data')

      expect(response.status).toBe(200)
      expect(response.type).toMatch(/json/)
      expect(Array.isArray(response.body)).toBe(true)
    })

    test('POST /data повинен створити документ і повернути 201', async () => {
      const response = await request(app)
        .post('/data')
        .send({ name: 'Test Item', price: 42 })

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('_id')
      expect(response.body).toHaveProperty('name', 'Test Item')
      expect(response.body).toHaveProperty('price', 42)

      insertedId = response.body._id
    })

    test('POST /data повинен повертати 400 при порожньому тілі', async () => {
      const response = await request(app).post('/data').send({})
      expect(response.status).toBe(400)
    })

    test('POST /data/many повинен створити кілька документів і повернути 201', async () => {
      const response = await request(app)
        .post('/data/many')
        .send([{ name: 'Item A' }, { name: 'Item B' }])

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('insertedCount', 2)
    })

    test('POST /data/many повинен повертати 400 якщо тіло не масив', async () => {
      const response = await request(app).post('/data/many').send({ name: 'x' })
      expect(response.status).toBe(400)
    })

    test('PUT /data/:id повинен оновити документ і повернути 200', async () => {
      const response = await request(app)
        .put(`/data/${insertedId}`)
        .send({ price: 99 })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('price', 99)
    })

    test('PUT /data/:id повинен повертати 404 для неіснуючого документа', async () => {
      const fakeId = '000000000000000000000000'
      const response = await request(app).put(`/data/${fakeId}`).send({ price: 1 })
      expect(response.status).toBe(404)
    })

    test('PUT /data/:id повинен повертати 400 для невалідного ID', async () => {
      const response = await request(app).put('/data/invalid-id').send({ price: 1 })
      expect(response.status).toBe(400)
    })

    test('PUT /data/many повинен оновити кілька документів і повернути 200', async () => {
      const response = await request(app)
        .put('/data/many')
        .send({ filter: { name: 'Item A' }, update: { name: 'Item A Updated' } })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('modifiedCount')
      expect(response.body.modifiedCount).toBeGreaterThanOrEqual(1)
    })

    test('PUT /data/many повинен повертати 400 без filter або update', async () => {
      const response = await request(app).put('/data/many').send({ filter: {} })
      expect(response.status).toBe(400)
    })

    test('PUT /data/:id/replace повинен замінити документ і повернути 200', async () => {
      const response = await request(app)
        .put(`/data/${insertedId}/replace`)
        .send({ name: 'Replaced Item', price: 0 })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('name', 'Replaced Item')
    })

    test('PUT /data/:id/replace повинен повертати 404 для неіснуючого документа', async () => {
      const fakeId = '000000000000000000000000'
      const response = await request(app)
        .put(`/data/${fakeId}/replace`)
        .send({ name: 'x' })
      expect(response.status).toBe(404)
    })

    test('DELETE /data/:id повинен видалити документ і повернути 204', async () => {
      const response = await request(app).delete(`/data/${insertedId}`)
      expect(response.status).toBe(204)
    })

    test('DELETE /data/:id повинен повертати 404 для вже видаленого документа', async () => {
      const response = await request(app).delete(`/data/${insertedId}`)
      expect(response.status).toBe(404)
    })

    test('DELETE /data/:id повинен повертати 400 для невалідного ID', async () => {
      const response = await request(app).delete('/data/invalid-id')
      expect(response.status).toBe(400)
    })

    test('DELETE /data/many повинен видалити документи і повернути кількість', async () => {
      const response = await request(app)
        .delete('/data/many')
        .send({ filter: { name: 'Item B' } })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('deletedCount')
      expect(response.body.deletedCount).toBeGreaterThanOrEqual(1)
    })

    test('DELETE /data/many повинен повертати 400 без filter', async () => {
      const response = await request(app).delete('/data/many').send({})
      expect(response.status).toBe(400)
    })

    test('GET /data/cursor повинен повертати статус 200 та масив', async () => {
      const response = await request(app).get('/data/cursor')

      expect(response.status).toBe(200)
      expect(Array.isArray(response.body)).toBe(true)
    })

    test('GET /data/cursor?limit=1 повинен повертати не більше 1 документа', async () => {
      await request(app).post('/data').send({ name: 'Cursor Test Item' })
      const response = await request(app).get('/data/cursor?limit=1')

      expect(response.status).toBe(200)
      expect(response.body.length).toBeLessThanOrEqual(1)
    })

    test('GET /data/cursor повинен повертати 400 для невалідного limit', async () => {
      const response = await request(app).get('/data/cursor?limit=abc')
      expect(response.status).toBe(400)
    })

    test('GET /data/stats повинен повертати статус 200 та поле total', async () => {
      const response = await request(app).get('/data/stats')

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('total')
    })

    test('GET /data/stats повинен повертати статистику цін після вставки документа', async () => {
      await request(app).post('/data').send({ name: 'Stats Test Item', price: 50 })
      const response = await request(app).get('/data/stats')

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('avgPrice')
      expect(response.body).toHaveProperty('minPrice')
      expect(response.body).toHaveProperty('maxPrice')
      expect(response.body.total).toBeGreaterThanOrEqual(1)
    })

    test('GET /data?fields= повинен повертати документи з проекцією', async () => {
      await request(app).post('/data').send({ name: 'Projection Test', price: 10 })
      const response = await request(app).get('/data?fields=name')

      expect(response.status).toBe(200)
      expect(Array.isArray(response.body)).toBe(true)

      const doc = response.body.find(d => d.name === 'Projection Test')
      expect(doc).toBeDefined()
      expect(doc).toHaveProperty('name')
      expect(doc).not.toHaveProperty('price')
    })

    test('GET /data/cursor повинен повертати 400 для limit з нецілим значенням', async () => {
      const response = await request(app).get('/data/cursor?limit=1.5')
      expect(response.status).toBe(400)
    })

    test('GET /data/cursor повинен повертати 400 для limit з суфіксом', async () => {
      const response = await request(app).get('/data/cursor?limit=2abc')
      expect(response.status).toBe(400)
    })

    test('GET /data/cursor повинен повертати 400 для невалідного sort direction', async () => {
      const response = await request(app).get('/data/cursor?sort=name:invalid')
      expect(response.status).toBe(400)
    })

    test('POST /data не повинен зберігати власний _id з тіла запиту', async () => {
      const response = await request(app)
        .post('/data')
        .send({ _id: 'my-custom-id', name: 'Custom ID Test' })

      expect(response.status).toBe(201)
      expect(response.body._id).not.toBe('my-custom-id')
    })

    test('GET /data/stats повинен повертати конкретні розраховані значення', async () => {
      const col = getDb().collection('items')
      await col.deleteMany({})
      await col.insertMany([
        { name: 'StatsCheck A', price: 10 },
        { name: 'StatsCheck B', price: 20 },
        { name: 'StatsCheck C', price: 30 },
      ])

      const response = await request(app).get('/data/stats')

      expect(response.status).toBe(200)
      expect(response.body.total).toBe(3)
      expect(response.body.avgPrice).toBe(20)
      expect(response.body.minPrice).toBe(10)
      expect(response.body.maxPrice).toBe(30)
    })

    afterAll(async () => {
      await getDb().collection('items').deleteMany({})
    })
  })

  // Тестування унікальності ID
  describe('Unique IDs', () => {
    test('Кілька створених користувачів повинні мати унікальні ID', async () => {
      const responses = await Promise.all([
        agent.post('/users').send({ name: 'User A' }),
        agent.post('/users').send({ name: 'User B' }),
        agent.post('/users').send({ name: 'User C' }),
      ])

      const ids = responses.map(r => r.body.id)
      const uniqueIds = new Set(ids)

      expect(uniqueIds.size).toBe(3)
    })

    test('Кілька створених статей повинні мати унікальні ID', async () => {
      const responses = await Promise.all([
        request(app).post('/articles').send({ title: 'Article A' }),
        request(app).post('/articles').send({ title: 'Article B' }),
        request(app).post('/articles').send({ title: 'Article C' }),
      ])

      const ids = responses.map(r => r.body.id)
      const uniqueIds = new Set(ids)

      expect(uniqueIds.size).toBe(3)
    })
  })
})
