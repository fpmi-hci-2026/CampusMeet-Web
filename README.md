# CampusMeet-Web

## Project Name

**CampusMeet-Web** — адаптивное веб-приложение платформы CampusMeet (ФПМИ БГУ): афиша мероприятий, регистрация с листом ожидания, QR-билеты, личная программа докладов, кабинет организатора и ИИ-ассистент. Лабораторная работа №8 по ПЧМИ, 2026–2027.

## Description

| Раздел | Маршрут | Что умеет |
|:--|:--|:--|
| Афиша | `/` | серверный рендеринг, поиск, фильтры по формату, теме, наличию мест, прошедшим; сортировка; группировка по месяцам; фильтры в URL (ссылкой можно поделиться, работает без JS) |
| Мероприятие | `/events/[id]` | описание, площадка, заполненность, запись / лист ожидания / отмена, программа со звёздочками |
| Билеты | `/tickets` | QR-код (подписанный сервером payload), позиция в очереди, отмена, архив |
| Моя программа | `/schedule` | выбранные доклады по дням, подсветка пересечений |
| Ассистент | `/assistant` | чат-бот поверх API + инструкции и конфиги для подключения ИИ-агента через MCP |
| Кабинет | `/organizer`, `/organizer/new`, `/organizer/events/[id]` | KPI, таблица мероприятий, создание и редактирование (`If-Match`), редактор программы, участники, статистика |
| Аккаунт | `/login`, `/register`, `/profile` | JWT-сессия с автоматическим обновлением, активные сеансы, выход |

Стек: Next.js 16 (App Router, React 19, Server Components), TypeScript, CSS Modules + дизайн-токены (custom properties), SWR, lucide-react, qrcode. Дизайн-система — ЛР5 (монохромная редакционная база, изумрудный только для статусов); шрифт заголовков Newsreader заменён на Literata, т. к. в Newsreader нет кириллицы.

Требования к вёрстке: mobile-first, CSS Grid/Flexbox и media queries, `clamp()`-типографика, нет горизонтального скролла 320–1920 px, `<picture>` с AVIF/WebP и `srcset`, `loading="lazy"`, SVG-иконки, тач-цели ≥ 44 px, `env(safe-area-inset-*)`, фиксированные шапка и нижняя навигация, `prefers-color-scheme` + ручной переключатель темы, `prefers-reduced-motion`, видимый `:focus-visible`, skip-link, PWA-manifest.

Результаты проверки (Lighthouse mobile, W3C Nu Html Checker, Chrome/Firefox/WebKit) — в отчёте ЛР8 репозитория CampusMeet.

## Демо в облаке

- Веб-приложение (Vercel): https://campusmeet-web.vercel.app
- API (Render): https://campusmeet-api.onrender.com/docs — бесплатный тариф засыпает без запросов, первый запрос может идти ~30 с

## Installation

Node.js 20.9+ и запущенный [CampusMeet-Server](https://github.com/fpmi-hci-2026/CampusMeet-Server) (по умолчанию `http://127.0.0.1:8000/api/v1`).

```bash
git clone git@github.com:fpmi-hci-2026/CampusMeet-Web.git
cd CampusMeet-Web
cp .env.example .env.local     # при необходимости поменяйте адрес API
npm ci
npm run dev                    # http://localhost:3000
```

Продакшн: `npm run build && npm start`, либо Docker: `docker build -t campusmeet-web . && docker run -p 3000:3000 -e API_INTERNAL_URL=http://host.docker.internal:8000/api/v1 campusmeet-web`. Полный стек — `docker compose up` в CampusMeet-Server. Для Vercel задайте `NEXT_PUBLIC_API_BASE_URL` и `API_INTERNAL_URL` на адрес API на Render.

## Usage

Демо-аккаунты (пароль `campusmeet2026`): `artem@example.invalid` (участник), `maxim@example.invalid` (организатор).

| Команда | Что делает |
|:--|:--|
| `npm run lint` / `npm run typecheck` | ESLint (next/core-web-vitals) и TypeScript |
| `npm test` | Vitest: форматирование, API-клиент (refresh, ошибки), валидация форм |
| `npm run e2e` | Playwright: мобильный Chromium и Firefox (нужны API и `npm start`) |
| `npm run validate:html` | W3C Nu Html Checker (vnu.jar, нужна Java) |
| `npm run covers` | генерация обложек (SVG → AVIF/WebP, 3 ширины) |
| `node scripts/lighthouse.mjs out` | Lighthouse mobile по 6 страницам |
| `node scripts/screenshots.mjs chrome out` | скриншоты 360/768/1440 (chrome, firefox, webkit) |
| `docker compose -f e2e/compose.webkit.yaml up --build` | WebKit (Safari) e2e и скриншоты в Docker |

## CI

[.github/workflows/ci.yml](.github/workflows/ci.yml): `quality` (ESLint, tsc, Vitest, npm audit, Semgrep, SonarCloud при `SONAR_TOKEN`) → `e2e` (поднимает API из CampusMeet-Server, Playwright, проверка HTML валидатором W3C) → `build` (Docker-образ). Переменная репозитория `SERVER_REF` выбирает ветку сервера для e2e (например, `lab8` до слияния).

## Sub modules

- [CampusMeet](https://github.com/fpmi-hci-2026/CampusMeet) — документация и отчёты.
- [CampusMeet-Server](https://github.com/fpmi-hci-2026/CampusMeet-Server) — API и MCP.
- [CampusMeet-Mobile](https://github.com/fpmi-hci-2026/CampusMeet-Mobile) — мобильное приложение.

## Contributing

Команда: Минчук Станислав, Иванова Виктория, Шварцман Дидар. Перед PR: `npm run lint && npm run typecheck && npm test`.
