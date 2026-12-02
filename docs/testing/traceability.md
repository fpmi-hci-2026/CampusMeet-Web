# Матрица трассируемости «требование / user story → тест-кейс → автотест»

Источники требований: ЛР3 — User Stories `US-01…US-09` (`wiki/User_Stories_and_BDD.md`) и функциональные требования `FR-M`, `FR-S`, `FR-W` (`wiki/Functional_Requirements.md`). Требования к сессиям взяты из ЛР8 (`SRS-AUTH`), к доступности — из ЛР5 и ЛР8 (`NFR-A11Y`).

Пути к автотестам: `W:` — `CampusMeet-Web/e2e/specs/…`, `M:` — `CampusMeet-Mobile/e2e/specs/mobile.spec.ts`, `S:` — `CampusMeet-Server/tests/…`, `U:` — модульные тесты Vitest.

| Требование | Суть | Тест-кейсы | Автотесты | Статус |
|:--|:--|:--|:--|:-:|
| **US-01**, FR-M-02 | Регистрация на мероприятие в одно действие, квота | TC-47, TC-50, API-20, API-21, API-25, M-09 | W: `ui/tickets.spec.ts`, `api/tickets.api.spec.ts`; M: M-09; S: `test_lab7.py`, `test_lab8.py` | ✅ |
| **US-02**, FR-M-03 | QR-билет, подписанный сервером; доступен офлайн | TC-47, M-06, M-09 | W: TC-47 (`img` «QR-код билета»); M: M-06, M-09; S: `verify_ticket_signature` в `test_lab7.py` | ✅ |
| US-03, FR-S-01…03 | Сканер камерой < 500 мс, цвет, вибрация | ручной чек-лист M14 | — (нужна камера) | ⏳ ручная |
| **US-04**, FR-S-04, FR-S-05 | Офлайн-валидация и защита от повторного прохода | модульные тесты офлайн-сканов | U: `CampusMeet-Mobile/tests/offline-scans.test.ts`, `rules.test.ts`; S: check-in в `test_lab7.py`, `test_lab8.py` | ✅ |
| FR-S-06 | Ручной поиск по коду билета | модульный тест (код билета вместо QR) | U: `offline-scans.test.ts` (DEMO-BBB) | ✅ |
| **US-05**, FR-W-01 | Карточка мероприятия организатором | TC-14…TC-18, TC-27…TC-31, API-13…API-17, API-27 | W: `ui/organizer-crud.spec.ts`, `ui/form-validation.spec.ts`, `api/events.api.spec.ts` | ✅ |
| **US-06**, FR-W-04 | Жёсткий лимит (Hard Cap) и лист ожидания | TC-17, TC-48, TC-49, API-22 | W: `ui/tickets.spec.ts`, `ui/form-validation.spec.ts`, `api/tickets.api.spec.ts` | ✅ |
| FR-W-05 | Программа мероприятия | TC-32, BUG-05, API-26 | W: `ui/organizer-crud.spec.ts`, `regression/defects.spec.ts`; U: `schedule-editor.test.ts` | ✅ |
| FR-W-08 | Мониторинг явки (статистика) | — (вкладка «Статистика» в кабинете) | S: `test_lab8.py::test_stats_attendees_and_offline_batch` | ✅ API |
| **FR-M-01** | Афиша с фильтрами | TC-19…TC-26, TC-52, API-09, API-10, API-11, M-01…M-05 | W: `ui/catalogue.spec.ts`, `api/events.api.spec.ts`; M: M-01…M-05 | ✅ |
| **FR-M-09**, US-08 (веб) | Быстрый поиск и чипы фильтров | TC-19, TC-20, TC-52, API-18, M-02, M-03 | W: `ui/catalogue.spec.ts`, BUG-01, BUG-08; M: M-02, M-03 | ✅ |
| FR-M-06 | «Моя программа» | TC-44 (раздел), pytest | S: `test_lab8.py::test_schedule_and_personal_schedule_with_conflicts`; W: TC-44 | ✅ API, ⏳ UI-сценарий |
| **SRS-AUTH** (ЛР8) | Вход, регистрация, JWT, refresh, logout, сессии | TC-01…TC-13, API-02…API-08, M-07, M-08, M-10 | W: `ui/auth.spec.ts`, `ui/form-validation.spec.ts`, `api/auth.api.spec.ts`, BUG-02; U: `api.test.ts`, `navigation.test.ts` | ✅ |
| **SRS-ROLES** (ЛР3, роли) | Кабинет только для организатора, в том числе по URL | TC-33…TC-37, API-13, API-24 | W: `ui/access-control.spec.ts` | ✅ |
| **NFR-UI-STATES** (ЛР5, ЛР8) | Загрузка, пусто, ошибка, 404 | TC-38…TC-42, M-04, M-06 | W: `ui/ui-states.spec.ts` | ✅ |
| **NFR-ADAPTIVE** (ЛР8) | 320–1920 px, нижняя панель на телефоне, тач-цели ≥ 44 | TC-43…TC-46, M-11, M-12 | W: `ui/responsive.spec.ts`; M: M-11, M-12 | ✅ |
| **NFR-A11Y** (ЛР5, ЛР8) | WCAG 2.1 AA | A11Y-01…07, M-03, M-11 | W: `a11y/accessibility.spec.ts` | ✅ |
| **NFR-VISUAL** (ЛР5) | Соответствие дизайн-системе | VIS-01…05 | W: `visual/visual.spec.ts` | ✅ |
| **NFR-PERF** (ЛР3 SRS) | Отклик каталога < 500 мс (p95) | k6, API-19 | S: `tests/load/catalogue-smoke.k6.js`; W: API-19 | ✅ |
| AI-ассистент (ЛР8) | Чат поверх API | TC-51 | W: `ui/tickets.spec.ts` | ✅ |
| FR-M-04, FR-M-05, FR-M-07, FR-M-08, FR-W-02, FR-W-03, FR-W-06, FR-W-07, FR-W-09, US-07, US-09 | Яркость, Wallet, push, биржа команд, геокодирование, праздники, CFP, экстренная рассылка, омнибокс | — | — | вне релиза MVP |

## Покрытие требований

| Группа | Всего | Покрыто автотестами | Только вручную | Вне релиза |
|:--|:-:|:-:|:-:|:-:|
| User Stories US-01…US-09 | 9 | 6 (US-01, 02, 04, 05, 06, 08) | 1 (US-03) | 2 (US-07, US-09) |
| FR-M (мобильный участник) | 9 | 5 (01, 02, 03, 09; 06 — через API) | — | 4 (04, 05, 07, 08) |
| FR-S (сканер волонтёра) | 6 | 3 (04, 05, 06) | 3 (01, 02, 03) | — |
| FR-W (кабинет организатора) | 9 | 4 (01, 04, 05, 08) | — | 5 (02, 03, 06, 07, 09) |
| Нефункциональные и сквозные (SRS-AUTH, роли, состояния, адаптивность, a11y, визуальные, производительность) | 7 | 7 | — | — |
| **Итого** | **40** | **25** | **4** | **11** |

Из 29 требований, реализованных в MVP, автотестами покрыто 25 (86 %). Остальные 4 — сканирование камерой (US-03, FR-S-01…03) — проверяются вручную на устройстве. От всех 40 требований ТЗ автоматизировано 62,5 %; 11 требований вне релиза.
