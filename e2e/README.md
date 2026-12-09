# Автотесты CampusMeet-Web (ЛР9)

[![Web CI](https://github.com/fpmi-hci-2026/CampusMeet-Web/actions/workflows/ci.yml/badge.svg?branch=lab9)](https://github.com/fpmi-hci-2026/CampusMeet-Web/actions/workflows/ci.yml)

UI-, API-, визуальные тесты и проверки доступности веб-приложения CampusMeet. Тест-план, чек-листы, тест-кейсы, матрица трассируемости, дефекты и метрики лежат в [docs/testing](../docs/testing/test-plan.md).

## Стек

| Что | Чем |
|:--|:--|
| UI и E2E | Playwright 1.65 + TypeScript, Page Object Model |
| API | Playwright `request` + JSON Schema (ajv) |
| Доступность | axe-core (`@axe-core/playwright`), WCAG 2.1 A/AA |
| Визуальная регрессия | `toHaveScreenshot`, эталоны из Linux-образа Playwright |
| Модульные | Vitest + v8 coverage (`tests/`) |
| Отчёты | Playwright HTML, JUnit XML, Allure 3 (категории падений), trace, скриншоты и видео упавших тестов |
| Окружение | `.env`-профили `local`, `ci`, `docker`; Docker Compose: API + Web + Playwright |

Почему Playwright, а не Selenium: один инструмент для UI, API и визуальных проверок; авто-ожидания вместо `WebDriverWait`; WebKit (Safari) без macOS-фермы; trace viewer для отладки; встроенные storageState, перехват сети и управляемые часы, которые нужны для тестов состояний (загрузка, ошибка 500, отложенный поиск).

## Установка

```bash
# 1. API (соседний репозиторий)
cd ../CampusMeet-Server && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
CAMPUSMEET_JWT_SECRET=local-e2e-0123456789abcdef CAMPUSMEET_ACCESS_TTL_MIN=60 \
  .venv/bin/uvicorn campusmeet.app:app --port 8000

# 2. Web + браузеры (Node.js 22+)
cd ../CampusMeet-Web
npm ci
npx playwright install chromium firefox webkit
npm run build          # тесты запускают `npm start` сами (START_WEB_SERVER=1)
```

## Команды запуска

| Что | Команда |
|:--|:--|
| Всё (setup, API, Chromium, Firefox, mobile; WebKit при `WEBKIT=1`) | `npm run e2e` |
| Без окна браузера (headless) | по умолчанию; с окном: `npm run e2e:headed` |
| UI mode (выбор тестов, time-travel) | `npm run e2e:ui` |
| Конкретный браузер | `npm run e2e:chromium`, `npm run e2e:firefox`, `WEBKIT=1 npx playwright test --project=webkit` |
| Телефон 375×812 | `npm run e2e:mobile` |
| Только API | `npm run e2e:api` |
| Конкретный тест | `npx playwright test -g "TC-47"` или `npx playwright test e2e/specs/ui/tickets.spec.ts:11` |
| По тегу | `npm run e2e:smoke`, `npm run e2e:regression` (`@bug`), `npm run e2e:a11y`, `--grep @crud` |
| Вся матрица в Docker (Chromium, Firefox, WebKit, mobile, visual, API) | `npm run e2e:docker` |
| Обновить визуальные эталоны (в Docker, Linux) | `npm run e2e:visual:update` |
| Отчёт Playwright | `npm run e2e:report` |
| Отчёт Allure | `npm run allure:report` → `allure-report/index.html` |
| Модульные с покрытием | `npm run test:coverage` → `coverage/index.html` |
| Проверка типов тестов | `npm run typecheck:e2e` |

Firefox на macOS 27: Firefox Nightly 159 из Playwright не стартует («Could not find profile folder»). Отключите его в `e2e/.env` (`FIREFOX=0`) и запускайте Firefox через `npm run e2e:docker` — в CI он работает на Ubuntu.

## Переменные окружения

Порядок чтения: `e2e/env/<TEST_PROFILE>.env` → `e2e/.env` (локально, не коммитится) → переменные оболочки.

| Переменная | Назначение | local | ci | docker |
|:--|:--|:--|:--|:--|
| `TEST_PROFILE` | профиль | `local` | `ci` | `docker` |
| `BASE_URL` | адрес веб-приложения | `http://localhost:3000` | `http://web:3000` | `http://web:3000` |
| `API_URL` | адрес API | `http://127.0.0.1:8000/api/v1` | `http://api:8000/api/v1` | `http://api:8000/api/v1` |
| `ATTENDEE_EMAIL` / `ATTENDEE_PASSWORD` | демо-участник | `artem@example.invalid` / `campusmeet2026` | ← | ← |
| `ORGANIZER_EMAIL` / `ORGANIZER_PASSWORD` | демо-организатор | `maxim@example.invalid` / `campusmeet2026` | ← | ← |
| `TEST_TIMEOUT`, `EXPECT_TIMEOUT`, `ACTION_TIMEOUT`, `NAVIGATION_TIMEOUT` | таймауты, мс | 45000 / 7000 / 10000 / 20000 | 60000 / 10000 / 15000 / 30000 | как ci |
| `RETRIES` | повторы упавших тестов | 0 | 2 | 1 |
| `WORKERS` | параллельность | по числу ядер | 2 | 3 |
| `START_WEB_SERVER` | запускать `npm start` перед тестами | 1 | 0 | 0 |
| `FIREFOX`, `WEBKIT` | включить проекты браузеров | 1, 0 | 1, 1 | 1, 1 |
| `VISUAL` | включить визуальные проекты не в Linux | — | — | — |

Демо-пароль публичный (README сервера). Настоящих секретов тесты не используют.

## Архитектура

```
e2e/
├── config/env.ts            # загрузка профиля .env, типизированная конфигурация
├── env/{local,ci,docker}.env
├── setup/auth.setup.ts      # вход по API → .auth/{attendee,organizer}.json (storageState)
├── fixtures/
│   ├── api-client.ts        # ApiClient: предусловия и постусловия через REST (гибридный подход)
│   └── test.ts              # test.extend: page objects, api, freshUser, signedInUser, createEvent (+ очистка)
├── data/
│   ├── factories.ts         # уникальные пользователи и мероприятия
│   ├── form-cases.ts        # классы эквивалентности и граничные значения форм
│   ├── pairwise.ts          # all-pairs для формы мероприятия (28 из 1000)
│   └── schemas.ts           # JSON-схемы ответов API (ajv)
├── pages/                   # Page Object Model
│   ├── BasePage.ts          # шапка, нижняя панель, main, errorAlert, step()
│   ├── components/          # AppHeader, BottomNav, ConfirmDialog, EventForm
│   ├── AuthPages.ts  CataloguePage.ts  EventPage.ts  TicketsPage.ts
│   ├── ProfilePage.ts  OrganizerPages.ts  MiscPages.ts
├── specs/
│   ├── ui/          # 56 тестов: auth, form-validation, catalogue, organizer-crud, access-control, ui-states, responsive, tickets
│   ├── api/         # 39 тестов: auth, events, tickets
│   ├── a11y/        # 7 тестов axe
│   ├── visual/      # 5 экранов × 2 вьюпорта, эталоны в __screenshots__/
│   └── regression/  # падающие тесты на дефекты BUG-01…08 (теперь зелёные)
└── docker/compose.yaml      # API + Web + mcr.microsoft.com/playwright
```

Правила, которые соблюдаются в коде:
- **POM:** методы страниц только действуют и читают состояние; все `expect` — в тестах. Навигация возвращает объект следующей страницы (`loginPage.submitAndGoTo(new TicketsPage(page))`, `dashboard.startCreating()` → `NewEventPage`).
- **Локаторы:** роли ARIA, подписи полей и текст (`getByRole`, `getByLabel`); CSS-классы не используются. Ошибки полей проверяются через `toHaveAccessibleDescription` — это заодно проверка связи `aria-describedby`.
- **Без sleep:** только авто-ожидания Playwright; таймеры приложения (поиск через 350 мс) двигаются `page.clock.runFor()`.
- **Изоляция:** каждый тест создаёт своих пользователей и мероприятия через API и удаляет их после себя. Порядок тестов не важен, `fullyParallel: true`.
- **Сессия:** storageState для чтения; выход и смена пароля — только в собственной сессии (`freshUser`).
- **Шаги в отчёте:** действия page objects обёрнуты в `test.step`; в HTML и Allure виден сценарий по-русски.
- **Артефакты падения:** trace (`retain-on-failure`), скриншот, видео; в Allure — категории «Дефект продукта», «Таймаут / нестабильность», «Окружение недоступно», «Визуальная регрессия».

## CI

[.github/workflows/ci.yml](../.github/workflows/ci.yml) запускается на push в `main`, `develop`, `lab8`, `lab9` и на каждый pull request:

1. `quality` — ESLint, `tsc` (приложение и тесты), Vitest с порогом покрытия 60 %, `npm audit`, Semgrep, SonarCloud (если задан `SONAR_TOKEN`).
2. `e2e` — матрица: chromium + API, firefox, webkit (1440×900), mobile-chromium (375×812), visual (в Docker-образе). API и Web поднимаются через `docker compose` (SQLite в контейнере API).
3. `report` — объединённые Playwright HTML, JUnit и Allure как артефакт `test-report`.
4. `build` — Docker-образ веба, только после `quality` и `e2e`.

Любой упавший тест даёт ненулевой код выхода, и сборка не идёт дальше.
