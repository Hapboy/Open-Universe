# CLAUDE.md

Проектный контекст для Claude Code (монорепо). Подробности — в
[docs/DESIGN.md](docs/DESIGN.md) (концепция, каталог нод, план AI-провайдеров),
[docs/DECISIONS.md](docs/DECISIONS.md) (ADR-lite лог решений, «почему») и
[docs/backend-bootstrap.md](docs/backend-bootstrap.md) (поэтажный статус
миграции на реальный бэкенд — сверяйтесь с ним, прежде чем предполагать, что
фаза сделана или не сделана).

## Что это

**Open Universe (Hayverse)** — нодовая среда открытой киновселенной армянского
мира, UGC-платформа «Weavy × Git». Ноды = высокоуровневые объекты (персонаж,
локация, одежда, здание, мебель, искусство, транспорт, музыка, сценарий,
раскадровка); из них собирается сцена → ролик/фильм/игра. Версии канонизируются
git-подобным процессом (форк → PR → модерация → merge в `main`); непринятое
живёт в мультивселенной. Это отдельный проект, **не** связан с PROUN-игрой.

## Соглашения репозитория

- Бренд внутри UI — «Hayverse»; имя репозитория — `open-universe`.
- `apps/web/public/prototypes/` — устаревшие HTML-прототипы, игнорировать.
- Специфика приложений — в `apps/web/CLAUDE.md` и `apps/api/CLAUDE.md`.

## Запуск

Корневые скрипты делегируют в `apps/web`; исключение — `lint` / `format`,
они прогоняются по всему репозиторию. Бэкенд запускается отдельно из
`apps/api/` (`bun run start:dev`) — Bun намеренно не входит в npm workspaces,
поэтому корневые команды его не покрывают.

## Кросс-app конвенции

- `packages/shared` и `packages/api-client` собираются в `dist/` корневым
  `postinstall`-скриптом — `dist/` гитигнорится, на свежем клоне (Vercel)
  нужен реальный build, TS source сам по себе не потребляется.
- Фронтенд и бэкенд общаются только через `@hayverse/api-client`
  (типизированный клиент, растущий вместе со Swagger-поверхностью apps/api),
  не через hand-written fetch — см. «Talking to the backend» в
  `apps/web/CLAUDE.md`.
- Деплой асимметричен: `apps/web` на Vercel — автодеплой на push в `main`;
  `apps/api` на Railway — **нет** автодеплоя, нужен `railway up` из
  `apps/api/` вручную. Vercel CLI-команды (`vercel --prod`, `vercel env add`)
  всегда запускать из корня репозитория, не из `apps/web` — Root Directory в
  Vercel уже настроен на `apps/web`, `cd` туда задваивает путь.
- CI (`.github/workflows/ci.yml`) на каждый PR и push в `main`: web —
  prettier/eslint/typecheck/тесты api-client/`next build`; api —
  typecheck/eslint/build/jest. Локальный аналог — pre-commit hook
  (`lint-staged`), но он не покрывает `apps/api`.
- `.claude/hooks/guard-commands.mjs` (PreToolUse) жёстко запрещает агенту
  всё, что трогает прод: push в `main`, `railway up|deploy|run|shell` и
  изменение Railway-переменных, `vercel --prod`/`vercel env add|rm`,
  миграции против нелокальной БД, а также `--no-verify`/`HUSKY=0`. Не
  обходить — вместо этого дать пользователю точную команду, он запустит её
  сам. `.claude/settings.json` также запрещает агенту писать `.env*.local`.
- `.env.local` в обоих приложениях — только локальные значения (docker
  compose + локальный API). Прод-значения лежат в `.env.railway.local`
  (гитигнорится, никем автоматически не грузится); чтобы временно
  подключиться к проду — вручную поменять файлы местами.
