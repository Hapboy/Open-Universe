# Hayverse (Open Universe)

Нодовая среда открытой киновселенной армянского мира — UGC-платформа «Weavy × Git».
Пользователь собирает сцену из нод-объектов (персонаж, локация, одежда, здание, мебель,
искусство, транспорт, музыка, сценарий, раскадровка), генерирует по ним картинки, видео, текст и
музыку AI-моделями и монтирует сцены на таймлайне. Версии вселенной задуманы как git-процесс
(форк → PR → модерация → merge в канон, непринятое живёт в мультивселенной) — это ещё в планах.

Что умеет приложение сейчас — [docs/features.md](docs/features.md); концепция —
[docs/DESIGN.md](docs/DESIGN.md).

## Стек

| Часть         | Технологии                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| `apps/web`    | Next.js 16 (App Router), React 19, TypeScript, React Flow (`@xyflow/react`), CSS Modules, zod + react-hook-form     |
| `apps/api`    | NestJS 11 на Bun, TypeORM + PostgreSQL 18, Redis 8 + BullMQ, S3-совместимое хранилище (Cloudflare R2), Swagger      |
| `packages/*`  | `@hayverse/shared` (общие enum'ы), `@hayverse/api-client` (типизированный клиент к `apps/api`)                      |
| AI-провайдеры | Google Gemini (текст, vision, Imagen, Veo, Nano Banana, Lyria) через `apps/api`; Higgsfield — не подключён, отложен |
| Хостинг       | Vercel (`apps/web`), Railway (`apps/api` + Postgres + Redis), Cloudflare R2 (медиа)                                 |

## Структура репозитория

```
apps/web/              — фронтенд (Next.js), npm workspace
apps/api/              — бэкенд (NestJS на Bun), отдельный Bun-проект вне npm workspaces
packages/shared/       — @hayverse/shared: enum'ы, общие для web и api
packages/api-client/   — @hayverse/api-client: единственный способ web ходить в api
docs/                  — концепция, решения, статус бэкенда, гид по фичам
.github/               — CI, CODEOWNERS, шаблон PR
```

## Быстрый старт

Нужны: **Node.js 24** + npm, **Bun 1.4+**, **Docker Desktop** (запущенный).

**1. Инфраструктура и API** — Postgres, Redis и S3Mock (локальная замена R2) поднимаются в
Docker, прод не затрагивается:

```bash
cd apps/api
docker compose up -d
cp .env.example .env.local     # значения по умолчанию уже указывают на docker compose
bun install                    # только внутри apps/api, не из корня
bun run migration:run
bun run start:dev              # http://localhost:4175, Swagger — http://localhost:4175/api
```

Проверка: `curl http://localhost:4175/health`.

**2. Фронтенд** — во втором терминале, из корня репозитория:

```bash
cp apps/web/.env.example apps/web/.env.local
npm install                    # заодно собирает packages/shared и packages/api-client
npm run dev                    # http://localhost:4174
```

Аккаунт заводится через регистрацию в самом приложении (локальная БД пустая, кроме
стартовых пресетов из миграций).

**Необязательные ключи** — без них приложение работает, соответствующие функции отвечают
ошибкой `501`:

- `GEMINI_KEY` в `apps/api/.env.local` — генерация через Gemini;
- `PINTEREST_*` в `apps/api/.env.local` — Pinterest-нода;
- `NEXT_PUBLIC_MAPBOX_TOKEN` в `apps/web/.env.local` — спутниковые тайлы на глобусе.

Остановить инфраструктуру — `docker compose down` в `apps/api` (данные сохраняются в
Docker-томах; `docker compose down -v` удаляет и их).

## Основные команды

Из корня (делегируются в `apps/web`, кроме `lint`/`format`, которые идут по всему репозиторию):

| Команда             | Что делает                            |
| ------------------- | ------------------------------------- |
| `npm run dev`       | dev-сервер фронтенда на порту 4174    |
| `npm run build`     | production-сборка `apps/web`          |
| `npm run typecheck` | `tsc` для `apps/web`                  |
| `npm run lint`      | ESLint по репозиторию                 |
| `npm run format`    | Prettier по репозиторию               |
| `npm run knip`      | поиск неиспользуемых файлов/экспортов |

Команды бэкенда (`start:dev`, миграции, тесты) — в [apps/api/README.md](apps/api/README.md).

## Деплой

- **`apps/web`** → Vercel, автоматически при push в `main` (то есть после merge PR).
- **`apps/api`** → Railway, **без автодеплоя**: после merge мейнтейнер вручную запускает
  `railway up` из `apps/api/`. Миграции БД применяются автоматически перед запуском новой версии.

Прямого push в `main` нет — только через PR, см. [CONTRIBUTING.md](CONTRIBUTING.md).

## Документация

| Файл                                                   | О чём                                                |
| ------------------------------------------------------ | ---------------------------------------------------- |
| [CONTRIBUTING.md](CONTRIBUTING.md)                     | ветки, коммиты, PR, CI, какие доки обновлять         |
| [AGENTS.md](AGENTS.md)                                 | конвенции репозитория для разработчиков и AI-агентов |
| [apps/web/AGENTS.md](apps/web/AGENTS.md)               | устройство фронтенда и карта переиспользуемого кода  |
| [apps/api/AGENTS.md](apps/api/AGENTS.md)               | устройство бэкенда, модули, как добавить эндпоинт    |
| [docs/features.md](docs/features.md)                   | пользовательский гид: что видно и что можно сделать  |
| [docs/DESIGN.md](docs/DESIGN.md)                       | концепция продукта и каталог нод                     |
| [docs/DECISIONS.md](docs/DECISIONS.md)                 | лог архитектурных решений — «почему так»             |
| [docs/backend-bootstrap.md](docs/backend-bootstrap.md) | статус переноса на бэкенд и открытые задачи          |
| [docs/frontend-todo.md](docs/frontend-todo.md)         | бэклог фронтенда, включая редизайн                   |
| [docs/api-testing-guide.md](docs/api-testing-guide.md) | как вручную проверять API                            |
