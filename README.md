# Express Server with Passport Auth, MongoDB Atlas, PUG & EJS

Express сервер з MVC архітектурою, авторизацією через **Passport.js** (сесії), інтеграцією **MongoDB Atlas** та шаблонізаторами **PUG** і **EJS** для рендерингу HTML сторінок.

## Встановлення

```bash
npm install
```

## Змінні середовища

Створи файл `.env` в корені проекту:

```
SESSION_SECRET=your_secret_here
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>
```

| Змінна | Опис |
|--------|------|
| `SESSION_SECRET` | Секрет для підпису сесійних cookie |
| `MONGODB_URI` | Рядок підключення до MongoDB Atlas |

## Запуск

```bash
node src/server.mjs
```

Сервер запускається на `http://localhost:3000`. При старті автоматично встановлює з'єднання з MongoDB Atlas.

## Тести

```bash
# Запустити всі тести
npm test

# Запустити тести у watch режимі
npm run test:watch

# Згенерувати звіт про покриття
npm run test:coverage
```

## MongoDB Atlas

Сервер підключається до хмарної бази даних **MongoDB Atlas** через офіційний Node.js Driver (`mongodb`).

- Підключення відбувається один раз при старті сервера (`connectDb()`)
- `getDb()` повертає об'єкт бази для виконання запитів у маршрутах
- Маршрут `GET /data` читає всі документи з колекції `items`

## Зберігання даних

| Дані | Сховище |
|------|---------|
| Облікові записи (auth) | `Map` в пам'яті (`authUsers`) |
| Користувачі CRUD | `Map` в пам'яті |
| Статті | `Map` в пам'яті |
| Колекція `items` | MongoDB Atlas |

## Шаблонізатори

- **PUG** — використовується для маршрутів `/users` та `/users/:userId`
- **EJS** — використовується для маршрутів `/articles` та `/articles/:articleId`

## Маршрути

### Root

| Метод | URL | Опис |
|-------|-----|------|
| GET | `/` | Повертає текст `Get root route` |
| POST | `/theme` | Зберегти тему оформлення в cookie `{ theme: string }` |
| GET | `/theme` | Отримати поточну тему з cookie |

### Auth (Passport авторизація)

| Метод | URL | Опис |
|-------|-----|------|
| POST | `/auth/register` | Реєстрація `{ email: string, password: string }` → `{ id, email }` |
| POST | `/auth/login` | Вхід `{ email: string, password: string }` → сесія в httpOnly cookie |
| POST | `/auth/logout` | Вихід — знищує сесію |

### Protected

| Метод | URL | Опис |
|-------|-----|------|
| GET | `/protected` | Захищений маршрут — потребує активної сесії → `{ message, user }` |

### Data (MongoDB Atlas)

| Метод | URL | Опис |
|-------|-----|------|
| GET | `/data` | Повертає всі документи з колекції `items` у форматі JSON |

### Users (PUG шаблони, потребують сесії)

| Метод | URL | Опис |
|-------|-----|------|
| GET | `/users` | HTML сторінка зі списком всіх користувачів |
| POST | `/users` | Створити нового користувача `{ name: string }` |
| GET | `/users/:userId` | HTML сторінка з деталями користувача |
| PUT | `/users/:userId` | Оновити користувача `{ name: string }` |
| DELETE | `/users/:userId` | Видалити користувача |

### Articles (EJS шаблони)

| Метод | URL | Опис |
|-------|-----|------|
| GET | `/articles` | HTML сторінка зі списком всіх статей |
| POST | `/articles` | Створити нову статтю `{ title: string }` |
| GET | `/articles/:articleId` | HTML сторінка з деталями статті |
| PUT | `/articles/:articleId` | Оновити статтю `{ title: string }` |
| DELETE | `/articles/:articleId` | Видалити статтю |

## Авторизація

Авторизація побудована на **Passport.js** з локальною стратегією (email + пароль) та сесіями через `express-session`. Паролі хешуються за допомогою **bcryptjs**.

Маршрути `/users` та `/protected` захищені — потребують активної сесії. Для доступу:
1. Зареєструватись: `POST /auth/register` з `{ email, password }`
2. Увійти: `POST /auth/login` з `{ email, password }`

Сесія зберігається автоматично в `httpOnly` cookie і передається при кожному запиті. Для виходу: `POST /auth/logout`.

## Коди відповідей

| Код | Опис |
|-----|------|
| `200` | Успішний GET або PUT |
| `201` | Успішний POST (ресурс створено) |
| `204` | Успішний DELETE (без тіла відповіді) |
| `400` | Bad Request — відсутнє або порожнє обов'язкове поле |
| `401` | Unauthorized — відсутня або невалідна сесія |
| `404` | Not Found — ресурс не існує |
| `409` | Conflict — користувач вже існує |
| `500` | Internal Server Error — непередбачена помилка |

## Структура проекту

```
src/
  views/
    users.pug        — HTML сторінка зі списком користувачів (PUG)
    user.pug         — HTML сторінка з деталями користувача (PUG)
    articles.ejs     — HTML сторінка зі списком статей (EJS)
    article.ejs      — HTML сторінка з деталями статті (EJS)
  public/
    style.css        — CSS стилі
    favicon.ico      — іконка сайту
  controllers/
    usersController.mjs
    articlesController.mjs
  models/
    users.mjs
    articles.mjs
  config/
    passport.mjs     — Passport стратегія + authUsers Map
  middlewares/
    auth.mjs         — перевірка Passport сесії (isAuthenticated)
    validation.mjs
    accessControl.mjs
    errorHandler.mjs
    logger.mjs
  routes/
    index.mjs        — кореневі маршрути + тема + /protected
    auth.mjs         — реєстрація, логін, логаут (Passport + bcrypt)
    users.mjs
    articles.mjs
    data.mjs         — GET /data, читає з MongoDB Atlas
  db.mjs             — підключення до MongoDB Atlas (connectDb, getDb)
  server.mjs
```
