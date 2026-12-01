# apps/web — AGENTS.md

Фронтенд Hayverse. Общая картина монорепо — [../../AGENTS.md](../../AGENTS.md). Перед тем как
писать новый компонент, хук или утилиту — проверить [карту переиспользования](#карта-переиспользования):
почти всё базовое уже есть.

## Стек

**React 19 + Next.js 16 (App Router) + TypeScript**, React Flow (`@xyflow/react`) для графа,
CSS Modules, zod + react-hook-form для параметров нод. `src/` — корень исходников; `app/`
(Next-конвенция) содержит только роут-файлы.

Что не видно из дерева файлов:

- `src/store/` — состояние разложено на React Context по зонам ответственности (см. карту ниже),
  общего стора нет. Порядок провайдеров — в `src/store/AppProviders.tsx`, он важен (см.
  комментарий там).
- `src/data/nodes.ts` — `NODE_TEMPLATES` (порты, лейблы, группы браузера нод) и наборы типов нод
  (`HISTORY_NODE_TYPES`, `ENTITY_NODE_TYPES`, …). Сам список типов — `NODE_TYPES` в
  `@hayverse/shared`; `NODE_TEMPLATES` сверяется с ним через `satisfies`.
- `src/core/services/higgsfield.ts` + `app/api/higgsfield/*/route.ts` — единственный провайдер, не
  перенесённый в `apps/api` (отложен). Остальные провайдеры ходят через бэкенд.
- `app/pinterest/callback/` — OAuth-колбэк Pinterest (сам Pinterest проксируется через `apps/api`).
- `public/prototypes/` — устаревшие HTML-прототипы; игнорировать.
- Env-переменные — `NEXT_PUBLIC_*`. `src/core/api/env.ts` держит их в статичной map: Next
  инлайнит только буквальные `process.env.NEXT_PUBLIC_X`, динамический `process.env[name]` не
  работает.

## Конвенции кода

- Импорты — всегда через `@/*` (→ `src/*`), не относительные `../` / `./`, включая колокейтед
  CSS: `@/ui/.../Name.module.css`.
- Параметры ноды — `params: Record<string, unknown>`; схема и дефолты — в zod-схеме типа ноды
  (`src/schemas/*`). Запись — `updateNodeParam(nodeId, key, value)` / `updateNodeParams` из
  `useGraphContext()`.
- Стили — CSS Modules: у каждого компонента свой `Name.module.css`. Общие классы подключаются
  через `composes: … from "@/styles/shared.module.css"` — не копировать и не заводить новый
  глобальный CSS.
- Цвета, радиусы, тени — только CSS-переменные из `src/styles/global.css`
  (`--color-bg-*`, `--color-text-*`, `--color-border*`, `--color-node-*`, `--radius-sm|md|lg`,
  `--shadow-sm|md|lg`), без хардкода.
- Иконки — Tabler Icons (`ti ti-*`); компоненты принимают суффикс (`icon="plus"`).
- Внутри нод — только `Input` / `Textarea` / `BareButton` и обёртки над ними, не сырые
  `<input>` / `<button>`: они несут классы `nodrag` / `nowheel`, без которых React Flow начинает
  тащить ноду или зумить канвас.

### Логика отдельно от разметки и стилей

Раскладки, варианты и версии дизайна будут меняться (запланирован редизайн — см.
`docs/frontend-todo.md`), а поведение должно переживать их без переписывания:

- состояние, эффекты, вызовы API и доменные вычисления — в **headless-хуках** (`ui/hooks`,
  `store/*`) и **чистых функциях** (`core/*`, `schemas/*`);
- компонент — **раскладка**: получает данные и колбэки, рендерит разметку, стили — только в его
  `.module.css`;
- новый вариант отображения — новый layout-компонент поверх того же хука, а не копия логики.

Примеры в коде: `useOutputSceneGeneration` / `useEntityPhotoGeneration` вынесены из
params-компонентов, чтобы шапка ноды и форма делили одну логику; `usePopoverPosition` отделён от
`Popover`; `core/generationHistory.ts` (чистые функции) + `useGenerationHistory` (React-обвязка) +
`MediaSlider` / `HistoryNav` (две разные раскладки).

## Общение с бэкендом

Бэкенд (`apps/api`) — источник истины для сцен, пресетов и медиа. Фолбэка в
localStorage/IndexedDB нет: ошибка сохранения показывает toast, без retry/rollback.

- **Единая точка входа** — `hayverseApiClient` (`src/core/api/hayverse/client.ts`), инстанс
  `HayverseApiClient` из `@hayverse/api-client`, настроенный на `getApiUrl()`
  (`NEXT_PUBLIC_API_URL`). Никакого hand-written `fetch` к `apps/api`.
- **Провайдер-клиенты** (`core/api/{gemini,pinterest}/client.ts`) — тонкие адаптеры поверх
  `hayverseApiClient`. Исключение — `higgsfield/client.ts`, бьёт в локальный
  `app/api/higgsfield/*`.
- **Auth** — JWT bearer. Токен в `src/core/auth/tokenStore.ts` (`getToken` / `setToken` /
  `clearToken`, ключ `hv_jwt`). Клиент читает его синхронным колбэком `getAuthToken` в момент
  запроса. `setToken` / `clearToken` вызывают только `UserContext` / `AuthContext`.
- **Асинхронные AI-джобы** (Veo) — `POST` возвращает `202 {jobId}`, `core/api/pollJob.ts`
  опрашивает `GET /ai/jobs/:id` до `completed` / `failed`. WebSocket/SSE нет.
- **Медиа** — `putBlob` / `putGeneratedBlob` (`core/mediaRef.ts`) грузят файл через
  `hayverseApiClient.media.upload()` и возвращают ref `s3:<uuid>`; в параметрах нод хранится
  именно ref. `resolveMediaRef` превращает ref в публичный URL (чистая строковая функция, без
  запроса). Старые `idb:` / `gen:` refs не резолвятся и мигрировать не будут.

## Карта переиспользования

«Нужно X → используй Y». Пути — от `src/`.

### UI-примитивы — `ui/components/*`

| Нужно                                                      | Используй                                                                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Кнопка с текстом (во всю ширину, опц. иконка)              | `Button`                                                                                                                        |
| Кнопка-иконка с disabled/title и спиннером на время работы | `IconButton`                                                                                                                    |
| Свой контрол со своими стилями (чип, сегмент, триггер)     | `BareButton` — голый `<button>` с `nodrag`                                                                                      |
| Голое поле ввода / многострочное поле                      | `Input` / `Textarea` (`nodrag`, у `Textarea` ещё `nowheel`)                                                                     |
| Текстовое поле с лейблом                                   | `TextField` — controlled (`value`+`onChange`) или deferred-commit (`defaultValue`+`onBlur`, без апдейта графа на каждый символ) |
| Многострочное поле с лейблом                               | `TextAreaField`                                                                                                                 |
| Число / слайдер / цвет / переключатель                     | `NumberField` / `RangeField` (всегда controlled) / `ColorField` / `Switch`                                                      |
| Координаты WGS84, диапазон дат                             | `CoordinateField`, `DateRangeField`                                                                                             |
| Поле сида генерации (копировать, «Случайный»)              | `SeedField` (+ `core/seed.ts`)                                                                                                  |
| Поиск                                                      | `SearchField`                                                                                                                   |
| Выпадающий список: inline / с лейблом / с SVG-превью опций | `Select` / `SelectField` / `DropdownWithPreviews`                                                                               |
| Набор тегов-категорий с фильтром                           | `CategoryTagGroup` + `useCategoryTags` (`ui/NodeCard/params/shared.tsx`)                                                        |
| Поповер, меню, список в поповере                           | `Popover`, `PopoverList`, позиционирование — `usePopoverPosition`                                                               |
| Подтверждение необратимого действия                        | `ConfirmDialog` (порталить на месте вызова)                                                                                     |
| Спиннер                                                    | `CircleLoader`                                                                                                                  |
| Выбрать медиа из библиотеки пользователя                   | `MediaPickerButton`; сетка/оболочка отдельно — `MediaLibraryGrid`, `MediaLibraryModalShell`                                     |
| Полноэкранный просмотр медиа                               | `MediaFullscreenViewer`                                                                                                         |
| Галерея фото сущности с обложкой, подписями, include       | `PhotoPreview`; новое фото — `newPhotoEntry(ref)`                                                                               |
| Превью эмоциональной кривой / бит фаз истории              | `EmotionalCurvePreview` / `StoryPhaseBeats`                                                                                     |

### Составные части ноды — `ui/NodeCard/*`

| Нужно                                                        | Используй                                                    |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| Слайдер картинок/видео (история генераций, галерея)          | `NodeCard/MediaSlider`                                       |
| Навигация по истории для аудио/текста (в потоке, не поверх)  | `NodeCard/HistoryNav`                                        |
| Форма параметров ноды поверх zod-схемы, синхронная со стором | `useNodeParamsForm` (`NodeCard/params/useNodeParamsForm.ts`) |
| Текстовое поле, которое можно запитать входным пином         | `WirableTextField` (`NodeCard/params/shared.tsx`)            |
| Выбор/сохранение пресета сущности                            | `PresetsField` + `usePresetDatabase` (`shared.tsx`)          |
| Тоггл «в кадре»                                              | `InFrameToggle` (`shared.tsx`)                               |

### Хуки — `ui/hooks/*`, `store/hooks/*`

| Нужно                                                           | Используй                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Закрыть по клику/скроллу снаружи (в т.ч. по канвасу React Flow) | `useClickOutside(refs[], cb)` — capture-фаза, принимает несколько ref'ов |
| Закрыть по Escape                                               | `useEscapeKey`                                                           |
| Полноэкранный режим элемента                                    | `useFullscreenToggle`                                                    |
| Не пускать в генерацию без входа (открыть логин)                | `useRequireAuth()` → `if (!requireAuth()) return;`                       |
| Загрузка/ошибка вокруг вызова генерации картинок                | `useImageGeneration`                                                     |
| История генераций: резолв URL, индекс, удаление, append         | `useGenerationHistory` (поверх `core/generationHistory.ts`)              |
| Генерация фото сущности / стадий output_scene                   | `useEntityPhotoGeneration` / `useOutputSceneGeneration`                  |
| Debounced-сохранение в localStorage                             | `useDebouncedPersist` (`store/hooks/usePersistedState.ts`)               |
| URL по медиа-ref'у в компоненте                                 | `useResolvedMediaUrl` / `useResolvedMediaUrls` (`core/mediaRef.ts`)      |

### Состояние — `store/contexts/*`

| Нужно                                                                        | Используй                                                                           |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Ноды/рёбра, выделение, создание/удаление, параметры, запуск графа, undo/redo | `useGraphContext()` (`updateNodeParam`, `createNode`, `runNode`, `executeGraph`, …) |
| Текущий пользователь, вход/регистрация/выход, статус Pinterest               | `useUserContext()` (`currentUser`, `signUp`, `logIn`, `logOut`, `pinterestStatus`)  |
| Статус сессии (`status`, `session`)                                          | `useAuthContext()`                                                                  |
| Открыть/закрыть модалку                                                      | `useModalContext()` → `openModal(type)`; типы — `ModalType` в `@hayverse/shared`    |
| Показать уведомление                                                         | `useToastContext()` → `showToast(msg)`                                              |
| Нарративные настройки сцены                                                  | `useNarrativeContext()`                                                             |
| Плеер/таймлайн                                                               | `usePlayerContext()`                                                                |
| Библиотека пресетов по типам сущностей                                       | `usePresetLibraryContext()`                                                         |

### Схемы — `schemas/*`

| Нужно                                                                      | Используй                                                                                                                     |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Схема/дефолты параметров сущности                                          | `schemas/entities/<type>.schema.ts`; реестр — `ENTITY_PARAM_SCHEMAS`, `ENTITY_PARAM_DEFAULTS` (`schemas/entities/schemas.ts`) |
| Что сущность отдаёт в JSON-пин / в визуальный промпт                       | `entityJsonPayload`, `entityVisualPayload`, `filledEntityParams`                                                              |
| Select-поле поверх enum'а из `@hayverse/shared`, координаты, identity-поля | `optionalEnum`, `coordinatesSchema`, `entityIdentityShape` (`schemaHelpers.ts`)                                               |
| Куда параметр может утечь (JSON-пин, пресет)                               | `paramReaches(key, audience)` (`schemaHelpers.ts`)                                                                            |
| Схемы/дефолты Gemini-нод                                                   | `GEMINI_PARAM_SCHEMAS`, `GEMINI_PARAM_DEFAULTS` (`schemas/gemini/schemas.ts`)                                                 |
| Нарративные настройки сцены                                                | `sceneNarrativeSettingsSchema` (`schemas/narrative/`)                                                                         |

### Ядро — `core/*`

| Нужно                                                  | Используй                                                                                                                                       |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Вызвать `apps/api`                                     | `hayverseApiClient` (`core/api/hayverse/client.ts`); провайдеры — `geminiApiClient`, `pinterestApiClient` (`core/api/index.ts`)                 |
| Дождаться асинхронной AI-джобы                         | `pollJob(jobId, resultKey)` (`core/api/pollJob.ts`)                                                                                             |
| URL API / публичный URL хранилища                      | `getApiUrl()`, `getR2PublicUrl()` (`core/api/env.ts`)                                                                                           |
| Загрузить файл / сгенерированный blob                  | `putBlob` / `putGeneratedBlob` (`core/mediaRef.ts`)                                                                                             |
| Ref → URL вне React                                    | `resolveMediaRef` / `resolveMediaRefCached`                                                                                                     |
| Прогнать граф / ноду с потомками, значение входа ребра | `runGraph`, `runNodeCascade`, `edgeInput` (`core/graph.ts`)                                                                                     |
| Собрать промпт сцены из подключённых сущностей         | `collectConnectedEntities`, `collectReferenceImageUrls`, `composeScenePrompt` / `composeRawPrompt` / `composeLlmPrompt` (`core/scenePrompt.ts`) |
| Чистая логика истории генераций (лимит 20)             | `appendGenerationHistory`, `removeFromGenerationHistory`, `historyIndexChange`, … (`core/generationHistory.ts`)                                 |
| Сид генерации                                          | `generateSeed`, `SEED_CAPABLE_NODE_TYPES`, `withEnsuredSeeds` (`core/seed.ts`)                                                                  |
| Пины фото у сущности                                   | `buildPhotoPorts`, `photoPortId` (`core/characterPorts.ts`)                                                                                     |
| Безопасно читать/писать localStorage                   | `readJSON` / `writeJSON` / `readRaw` / `writeRaw` / `removeKey` (`core/browserStorage.ts`)                                                      |

### Общие стили — `styles/shared.module.css`

Подключать через `composes`:

| Класс                                             | Для чего                                                   |
| ------------------------------------------------- | ---------------------------------------------------------- |
| `.fld`, `.hint`, `.error`, `.isInvalid`           | поле формы с подписью, подсказка, ошибка, невалидное       |
| `.btn`, `.pri`, `.iconBtn`, `.segBtn`             | кнопка, основная кнопка, иконка, сегментный переключатель  |
| `.row2`, `.spacer`, `.divider`                    | две колонки, распорка во flex, разделитель                 |
| `.inspSection`, `.inspH`, `.mediaBlock`           | секция панели/инспектора, её заголовок, блок медиа в форме |
| `.presetRow`, `.presetSelect`                     | строка выбора пресета                                      |
| `.modal`, `.sheet`, `.sheetH`, `.sheetBody`, `.x` | оверлей модалки, окно, шапка, тело, кнопка закрытия        |
