# apps/api — бэкенд Hayverse

NestJS 11 на Bun: TypeORM + PostgreSQL, Redis + BullMQ для асинхронных AI-джоб, медиа в
S3-совместимом хранилище (Cloudflare R2 на проде, S3Mock локально). Устройство модулей и
конвенции — в [AGENTS.md](AGENTS.md).

`apps/api` — самостоятельный Bun-проект (свой `bun.lock`, свой `node_modules`), он **не**
входит в npm workspaces корня. Все команды ниже — из `apps/api/`.

## Запуск

```bash
docker compose up -d           # Postgres 18 (порт 5433), Redis 8 (6379), S3Mock (9090)
cp .env.example .env.local     # значения по умолчанию указывают на docker compose
bun install
bun run migration:run
bun run start:dev              # http://localhost:4175
```

- Swagger UI — `http://localhost:4175/api`, OpenAPI JSON — `/api-json`.
- Health-check — `GET /health`.
- Защищённые роуты требуют `Authorization: Bearer <JWT>`; токен выдают `POST /auth/signup` и
  `POST /auth/login` (в Swagger — кнопка **Authorize**).

## Переменные окружения

Полный список с комментариями — [`.env.example`](.env.example); проверка при старте —
`src/config/env.validation.ts` (без обязательных переменных сервер не поднимется).

| Переменная                                                                                     | Обязательна | Назначение                                                                  |
| ---------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                 | да          | PostgreSQL                                                                  |
| `REDIS_URL`                                                                                    | да          | Redis (очередь BullMQ)                                                      |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | да          | хранилище медиа                                                             |
| `R2_ENDPOINT`                                                                                  | нет         | только локально — адрес S3Mock; на проде не задаётся                        |
| `JWT_SECRET`, `JWT_EXPIRES_IN`                                                                 | да          | подпись JWT                                                                 |
| `CORS_ORIGINS`                                                                                 | нет         | через запятую; по умолчанию `localhost:4174` + прод-домен Vercel            |
| `GEMINI_KEY`                                                                                   | нет         | без ключа Gemini-роуты отвечают `501`                                       |
| `PINTEREST_CLIENT_ID`, `PINTEREST_CLIENT_SECRET`, `PINTEREST_REDIRECT_URI`                     | нет         | без них Pinterest-роуты отвечают `501`                                      |
| `APP_URL`                                                                                      | нет         | куда OAuth-колбэк Pinterest возвращает попап; по умолчанию `localhost:4174` |

В `.env.local` — только локальные значения. Прод-значения живут в переменных сервиса на
Railway; миграции, запущенные отсюда, идут в ту БД, что указана в `.env.local`.

## Миграции

TypeORM, схема никогда не синхронизируется автоматически (`synchronize: false`).

```bash
bun run migration:generate src/database/migrations/<ИмяМиграции>   # diff сущностей против БД
bun run migration:run
bun run migration:revert
```

На прод миграции применяются **автоматически**: у сервиса на Railway задан Pre-deploy Command
`bun run migration:run` — он выполняется в новом образе с прод-переменными до того, как новая
версия начнёт принимать трафик. Упала миграция — деплой отменяется, старая версия продолжает
работать. Руками к прод-БД подключаться не нужно.

Правила:

- **Только обратно совместимые изменения за один деплой** — пока новая версия выкатывается,
  старая ещё работает с той же БД. Новые колонки — nullable или с default. Переименование или
  удаление — в два PR: сначала добавить новое и перенести данные, следующим PR убрать старое.
- **Применённую миграцию не редактировать** — только новая миграция поверх.
- **Читать сгенерированный SQL** перед коммитом — генератор иногда добавляет лишнее.
- **Проверить локально** цикл `migration:run` → `migration:revert` → `migration:run`.
- **Перед разрушающей миграцией** (удаление колонок/таблиц/данных) — убедиться, что есть свежий
  бэкап прод-БД.

## Тесты и проверки

```bash
bun run test        # unit (jest, *.spec.ts в src/)
bun run test:e2e    # e2e (test/*.e2e-spec.ts) — поднимают AppModule, нужен docker compose
bun run typecheck
bun run lint        # eslint --fix
bun run build
```

CI запускает `typecheck`, eslint, `build` и `test` — см. [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Деплой

Railway, Docker-образ из [`Dockerfile`](Dockerfile) (`oven/bun:1`). **Автодеплоя нет**: после
merge изменений в `main` мейнтейнер с доступом к Railway вручную запускает из `apps/api/`:

```bash
railway up
```

Миграции из PR применятся сами на этапе pre-deploy (см. [Миграции](#миграции)). Агенты и CI прод
не трогают.
