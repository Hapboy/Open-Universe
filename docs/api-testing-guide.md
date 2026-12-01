# Ручная проверка API через Swagger UI

Swagger UI встроен в `apps/api`: без установки, всегда соответствует коду. Проверять — на
**локальном** API (docker compose + `bun run start:dev`, см. [README](../README.md#быстрый-старт)),
не на проде: запросы создают и удаляют реальные данные.

## Запуск

1. Поднять API: из `apps/api/` — `docker compose up -d`, затем `bun run start:dev`.
2. Открыть **http://localhost:4175/api**.
3. Эндпоинты сгруппированы по контроллерам (`scenes`, `presets`, `media`, `auth`, …). Раскрыть
   эндпоинт — видны метод, путь и (для POST/PATCH) форма тела запроса, сгенерированная из
   DTO-классов (`CreateSceneDto`, `UpdateSceneDto`, …).
4. **Try it out** → заполнить поля/тело (Swagger подставляет пример из
   `@ApiProperty({ example: ... })`, если он есть) → **Execute**. Ниже — выполненная команда
   `curl`, статус, тело и заголовки ответа.

## Авторизация

Роуты с замком требуют JWT (`Authorization: Bearer <токен>`):

1. `POST /auth/signup` (новый пользователь) или `POST /auth/login` → Try it out → Execute.
2. Скопировать `token` из ответа.
3. Кнопка **Authorize** вверху страницы → вставить токен (без слова `Bearer`) → Authorize.
4. Теперь защищённые роуты (`/media`, `/pinterest/*`, `/auth/me`) отправляются с токеном. Токен
   живёт `JWT_EXPIRES_IN` (локально — 30 дней), при перезагрузке страницы его нужно ввести заново.

## Пример: создать и получить сцену

1. `POST /scenes` → Try it out → тело:
    ```json
    { "title": "Тестовая сцена", "graph": { "nodes": [], "edges": [] } }
    ```
    → Execute. Скопировать `"id"` из ответа.
2. `GET /scenes/{id}` → Try it out → вставить id → Execute.

Машиночитаемая спецификация (то, что рисует Swagger UI) — **http://localhost:4175/api-json**.
