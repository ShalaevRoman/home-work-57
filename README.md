# home-work-57

Express сервер з MVC архітектурою, сесійною авторизацією через Passport.js та інтеграцією MongoDB Atlas.

## Технології

- Node.js + Express.js (ESM)
- Passport.js + express-session — авторизація через сесію в httpOnly cookie
- bcryptjs — хешування паролів
- Mongoose@8 + MongoDB Atlas — ODM для структурованої роботи з базою даних
- Pug — шаблони для `/users`
- EJS — шаблони для `/articles`
- Vitest + Supertest — 70 тестів

## Моделі Mongoose

### User (`src/models/users.mjs`)

| Поле | Тип | Валідація | Індекс |
|------|-----|-----------|--------|
| `name` | String | required | — |
| `email` | String | — | unique, sparse |
| `password` | String | — | — |

Колекція: `users`. `_id` генерується автоматично (ObjectId).

### Article (`src/models/articles.mjs`)

| Поле | Тип | Валідація | Індекс |
|------|-----|-----------|--------|
| `title` | String | required | — |

Колекція: `articles`. `_id` генерується автоматично (ObjectId).

---

## Налаштування з'єднання з MongoDB Atlas

Підключення налаштовується через змінну оточення `MONGODB_URI` у файлі `.env`:

```
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/petProject
SESSION_SECRET=your_secret
```

Mongoose підключається через `mongoose.connect(MONGODB_URI)` у файлі `src/db.mjs`. Назву бази можна перевизначити через змінну `MONGODB_DB_NAME` (використовується у тестах для ізоляції).

---

## Запуск локально

```bash
npm install
# створити .env з SESSION_SECRET та MONGODB_URI
node src/server.mjs
```

## Запуск через Docker

### Вимоги
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### Розгортання

```bash
docker-compose up --build
```

Додаток буде доступний на http://localhost:3000

MongoDB запуститься автоматично як окремий контейнер. Дані зберігаються у Docker volume `mongo_data` і не втрачаються при перезапуску.

Зупинка:
```bash
docker-compose down
```

### Як влаштовано

| Файл | Призначення |
|------|-------------|
| `Dockerfile` | Збирає образ додатка на базі `node:lts` |
| `docker-compose.yml` | Запускає два сервіси: `app` (Express) і `mongo` (MongoDB) |
| `.dockerignore` | Виключає `node_modules`, `.env`, `.git` з образу |

Сервіс `app` запускається через `nodemon` — зміни у файлах `src/` підхоплюються автоматично без перезапуску контейнера (завдяки volume-монтуванню локальної директорії).

---

## Маршрути

### Загальні

| Метод | Шлях | Опис |
|-------|------|------|
| GET | `/` | Головна сторінка |
| POST | `/theme` | Зберегти тему оформлення в cookie |
| GET | `/theme` | Отримати поточну тему |

### Авторизація `/auth`

| Метод | Шлях | Опис |
|-------|------|------|
| POST | `/auth/register` | Реєстрація нового користувача |
| POST | `/auth/login` | Вхід (Passport Local Strategy → сесія) |
| POST | `/auth/logout` | Вихід, знищення сесії |

**POST /auth/register**
```json
// Запит
{ "email": "user@example.com", "password": "secret" }

// Відповідь 201
{ "id": "uuid", "email": "user@example.com" }

// Відповідь 409 — email вже існує
```

**POST /auth/login**
```json
// Запит
{ "email": "user@example.com", "password": "secret" }

// Відповідь 200
{ "id": "uuid", "email": "user@example.com" }

// Відповідь 401 — невірні дані
```

### Захищені маршрути (потребують активної сесії)

| Метод | Шлях | Опис |
|-------|------|------|
| GET | `/protected` | Дані авторизованого користувача |
| GET | `/users` | Список користувачів (HTML) |
| POST | `/users` | Створити користувача |
| GET | `/users/:id` | Сторінка користувача (HTML) |
| PUT | `/users/:id` | Оновити користувача |
| DELETE | `/users/:id` | Видалити користувача |

### Статті `/articles` (публічні)

| Метод | Шлях | Опис |
|-------|------|------|
| GET | `/articles` | Список статей (HTML) |
| POST | `/articles` | Створити статтю |
| GET | `/articles/:id` | Стаття (HTML) |
| PUT | `/articles/:id` | Оновити статтю |
| DELETE | `/articles/:id` | Видалити статтю |

---

### MongoDB Atlas `/data`

Всі маршрути працюють з колекцією `items` у MongoDB Atlas.

#### GET /data — знайти всі документи

Опційна проекція через query-параметр `fields` (через кому).

```
GET /data
GET /data?fields=name,price
```

```json
// Відповідь 200
[
  { "_id": "64abc...", "name": "Item 1", "price": 10 },
  { "_id": "64def...", "name": "Item 2", "price": 20 }
]
```

#### POST /data — insertOne

```json
// Запит
{ "name": "New Item", "price": 99, "status": "active" }

// Відповідь 201
{ "_id": "64abc...", "name": "New Item", "price": 99, "status": "active" }

// Відповідь 400 — порожнє тіло
```

#### POST /data/many — insertMany

```json
// Запит (масив документів)
[
  { "name": "Item A", "price": 10 },
  { "name": "Item B", "price": 20 }
]

// Відповідь 201
{ "insertedCount": 2, "insertedIds": { "0": "64abc...", "1": "64def..." } }

// Відповідь 400 — тіло не є масивом або порожній масив
```

#### PUT /data/:id — updateOne

Оновлює **тільки вказані поля** (`$set`) документа за MongoDB `_id`.

```json
// Запит
PUT /data/64abc123def456789012
{ "price": 150 }

// Відповідь 200
{ "_id": "64abc123def456789012", "price": 150 }

// Відповідь 404 — документ не знайдено
// Відповідь 400 — невалідний ID або порожнє тіло
```

#### PUT /data/many — updateMany

Оновлює всі документи що відповідають фільтру.

```json
// Запит
{ "filter": { "status": "old" }, "update": { "status": "archived" } }

// Відповідь 200
{ "modifiedCount": 3 }

// Відповідь 400 — відсутній filter або update
```

#### PUT /data/:id/replace — replaceOne

**Повністю замінює** документ (на відміну від updateOne, який змінює тільки вказані поля).

```json
// Запит
PUT /data/64abc123def456789012
{ "name": "Replaced Item", "price": 0 }

// Відповідь 200
{ "_id": "64abc123def456789012", "name": "Replaced Item", "price": 0 }

// Відповідь 404 — документ не знайдено
```

#### DELETE /data/:id — deleteOne

```
DELETE /data/64abc123def456789012

// Відповідь 204 — видалено успішно (без тіла)
// Відповідь 404 — документ не знайдено
// Відповідь 400 — невалідний ID
```

#### DELETE /data/many — deleteMany

Видаляє всі документи що відповідають фільтру.

```json
// Запит
{ "filter": { "status": "inactive" } }

// Відповідь 200
{ "deletedCount": 5 }

// Відповідь 400 — відсутній filter
```

---

#### GET /data/cursor — ітерація через курсор

Повертає документи з колекції `items`, використовуючи курсор (`hasNext()` / `next()`) замість `.toArray()`. Це ефективніше при великих обсягах даних, бо документи обробляються по одному, а не всі одразу завантажуються в пам'ять.

Підтримує query-параметри для сортування, пагінації:

| Параметр | Тип | Опис |
|----------|-----|------|
| `sort` | `field:1` або `field:-1` | Сортування за полем (1 — зростання, -1 — спадання) |
| `limit` | ціле число ≥ 0 | Максимальна кількість документів |
| `skip` | ціле число ≥ 0 | Пропустити перші N документів |

```
GET /data/cursor
GET /data/cursor?sort=price:-1
GET /data/cursor?limit=10&skip=20
GET /data/cursor?sort=name:1&limit=5
```

```json
// Відповідь 200
[
  { "_id": "64abc...", "name": "Item 1", "price": 99 },
  { "_id": "64def...", "name": "Item 2", "price": 45 }
]

// Відповідь 400 — невалідний limit або skip (не число або від'ємне)
```

---

#### GET /data/stats — агрегаційна статистика

Використовує агрегаційний пайплайн MongoDB (`$group`) для збору статистики по всій колекції `items`. Якщо колекція порожня — повертає `{ total: 0 }`.

```
GET /data/stats
```

```json
// Відповідь 200 — колекція має документи з полем price
{
  "_id": null,
  "total": 10,
  "avgPrice": 45.5,
  "minPrice": 2,
  "maxPrice": 99
}

// Відповідь 200 — колекція порожня
{ "total": 0 }
```