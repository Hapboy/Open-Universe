# apps/api — AGENTS.md

Бэкенд Hayverse. Общая картина монорепо — [../../AGENTS.md](../../AGENTS.md); запуск, env,
миграции и тесты — [README.md](README.md). Решения и их обоснование — `docs/DECISIONS.md`,
статус переноса на бэкенд — `docs/backend-bootstrap.md`.

## Стек

**NestJS 11 + TypeORM + PostgreSQL + Redis, рантайм Bun**, хостинг — **Railway** (Docker,
`Dockerfile` на `oven/bun:1`; автоопределение Nixpacks на Railway ориентировано на Node и
неправильно распознаёт Bun — не полагаться на него). Медиа — в **Cloudflare R2** через
`@aws-sdk/client-s3` (локально — S3Mock через `R2_ENDPOINT`). BullMQ (+ `ioredis`) — асинхронные
AI-джобы. Swagger — `@nestjs/swagger`, UI на `/api`.

- `bcryptjs`, не `bcrypt`: `bcrypt` — нативный node-gyp аддон, на Bun не работает. То же
  касается любых нативных зависимостей — проверять совместимость с Bun.
- `apps/api` — отдельный Bun-проект вне npm workspaces. `@hayverse/shared` ставится из
  npm-реестра (см. корневой [AGENTS.md](../../AGENTS.md)); `@hayverse/api-client` бэкенд не
  использует — это клиент для фронтенда.
- Код форматируется prettier-конфигом `apps/api` (одинарные кавычки, 2 пробела) — не корневым.

## Модули — `src/*`

| Модуль                | Что делает                                                                                                                    | Экспортирует для других модулей                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `users`               | сущность `User` (в т.ч. бывший `TeamMember`)                                                                                  | `UsersService` (`findById`, `findByUsername`, `create`)                                  |
| `auth`                | JWT bearer: `POST /auth/signup`, `/auth/login`, `/auth/logout`, `GET /auth/me`; хеш паролей — `bcryptjs`                      | `JwtModule` (→ `JwtService`); плюс `JwtAuthGuard` и `@CurrentUser()` из `auth/`          |
| `scenes`              | CRUD сцен, граф хранится как `graph jsonb`                                                                                    | —                                                                                        |
| `presets`             | CRUD пресетов всех 11 типов сущностей; `POST /presets` с `id` от клиента — upsert (id пресета генерирует фронтенд)            | —                                                                                        |
| `media`               | relay-загрузка (клиент → бэкенд → R2, presigned URL пока нет), метаданные в `media_assets`; `kind: 'uploaded' \| 'generated'` | —                                                                                        |
| `pinterest`           | OAuth + прокси досок/пинов                                                                                                    | —                                                                                        |
| `ai-gateway/gemini`   | Gemini: синхронные `text`, `vision`, `imagen`, `nano-banana`, `lyria`; асинхронный `veo` (`202 {jobId}`)                      | `GeminiService`                                                                          |
| `ai-gateway/jobs`     | таблица `ai_jobs`, очередь BullMQ `ai`, `GET /ai/jobs/:id`                                                                    | `JobsService` (`enqueue`, `markInProgress`, `markCompleted`, `markFailed`), `BullModule` |
| `ai-gateway` (корень) | `AiGatewayProcessor` — BullMQ-воркер, выполняет джобы из очереди `ai`                                                         | —                                                                                        |
| `health`              | `GET /health`                                                                                                                 | —                                                                                        |
| `config`              | `env.validation.ts` — проверка env при старте, падение при отсутствии обязательных                                            | —                                                                                        |
| `database`            | `data-source.ts` (для TypeORM CLI) + `migrations/`                                                                            | —                                                                                        |

- Higgsfield в `apps/api` **не** перенесён — отложен, возможно будет удалён, а не перенесён.
- `NarrativeSettings` (`scenes/narrative-settings.entity.ts`) существует, но ещё не
  зарегистрирован в TypeORM — таблицы подключаются по одной.
- **Не сделано:** `CollaborationModule` (Yjs + Socket.IO, совместное редактирование графа).
  Зависимости (`yjs`, `y-protocols`, `socket.io`, `@nestjs/websockets`,
  `@socket.io/redis-adapter`) уже установлены, но не используются — модуль намеренно отложен до
  появления модулей проектов/команд.

## Архитектурное правило — границы модулей

Любой модуль должен оставаться выносимым в отдельный микросервис. Поэтому:

- никогда не лезть в репозиторий/сущности чужого модуля (`@InjectRepository(ЧужаяСущность)`,
  импорт чужой entity ради запроса) — только через его **экспортированный сервис**;
- если нужного метода нет — добавить его в сервис модуля-владельца и экспортировать сервис из его
  `*.module.ts`, а потребитель импортирует модуль целиком.

## Как добавить модуль / эндпоинт

На примере `scenes` (самый простой CRUD-модуль):

1. **Сущность** — `src/<module>/<name>.entity.ts`. Зарегистрировать её в **двух** местах:
   массив `entities` в `src/database/data-source.ts` (для CLI миграций) и в
   `TypeOrmModule.forRootAsync` в `src/app.module.ts`.
2. **DTO** — `src/<module>/dto/create-<name>.dto.ts` / `update-<name>.dto.ts`: валидация
   `class-validator`, описание для Swagger — `@ApiProperty` / `@ApiPropertyOptional` на каждом
   поле. Глобальный `ValidationPipe({ whitelist: true, transform: true })` отбрасывает поля без
   декораторов.
3. **Сервис** — `<module>.service.ts`, `@Injectable()`, репозиторий через
   `@InjectRepository(Entity)`. Вся логика — здесь, контроллер тонкий.
4. **Контроллер** — `<module>.controller.ts`: `@ApiTags`, `@ApiOperation` на каждом роуте;
   защищённый роут — `@UseGuards(JwtAuthGuard)` + `@ApiBearerAuth()`, пользователь —
   `@CurrentUser()` (пример — `media.controller.ts`; модулю нужен `AuthModule` в `imports`).
5. **Модуль** — `<module>.module.ts` с `TypeOrmModule.forFeature([Entity])`; экспортировать
   сервис, только если он нужен другим модулям. Подключить модуль в `imports` `AppModule`.
6. **Env** — новая обязательная переменная → в `src/config/env.validation.ts` и
   `.env.example`. Опциональная интеграция (ключ провайдера) — не обязательна: роуты отвечают
   `501`, если ключа нет (как `GEMINI_KEY`).
7. **Миграция** — при поднятом docker compose:
   `bun run migration:generate src/database/migrations/<ИмяМиграции>`, прочитать сгенерированный
   файл, `bun run migration:run`. Никогда не `synchronize`. Миграция должна быть обратно
   совместимой — правила в [README.md](README.md#миграции).
8. **Тесты** — e2e в `test/<module>.e2e-spec.ts` (по образцу `scenes.e2e-spec.ts`), unit —
   `*.spec.ts` рядом с кодом.
9. **Клиент** — в том же PR обновить `packages/api-client`: метод в `src/client.ts`, типы в
   `src/types.ts`, экспорт в `src/index.ts`, тест в `src/client.test.ts`. Фронтенд вызывает
   эндпоинт только через него.
10. **Доки** — `docs/backend-bootstrap.md`, если закрывает задачу; `docs/DECISIONS.md`, если
    принято архитектурное решение.

Асинхронная AI-операция (долгая генерация): контроллер ставит джобу через `JobsService.enqueue()` и
отвечает `202 {jobId}`, обработка — в `AiGatewayProcessor`, клиент опрашивает
`GET /ai/jobs/:id` (на фронтенде — `pollJob`). Образец — `veo` в `ai-gateway/gemini/`.

## Проверки

Pre-commit hook `apps/api` не покрывает — перед PR запустить из `apps/api/`:

```bash
bun run typecheck
bunx eslint "{src,apps,libs,test}/**/*.ts"
bun run build
bun run test
bun run test:e2e   # нужен docker compose
```

## Деплой

**Автодеплоя нет.** После merge изменений, которые должны попасть на прод, мейнтейнер вручную
запускает `railway up` из `apps/api/`; миграции применяются автоматически Pre-deploy Command'ом
Railway (`bun run migration:run`). В отличие от `apps/web`, который деплоится на Vercel
автоматически при push в `main`.

В `.env.local` — только локальные значения: миграции, запущенные отсюда, идут в БД из
`.env.local`.
