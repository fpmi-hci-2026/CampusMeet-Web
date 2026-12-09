import { futureIso as isoIn, uid } from "../../data/factories";
import { expect, test } from "../../fixtures/test";

/**
 * FR-M-01 «Афиша и каталог», FR-M-09 «Поиск и фильтры» (веб-вариант US-08): поиск, фильтры, сортировка, пагинация.
 * Предусловия создаются через API с уникальной темой (tag) — тесты видят только свои данные,
 * не зависят от демо-наполнения и друг от друга; после теста мероприятия удаляются.
 */
test.describe("Афиша", { tag: "@catalogue" }, () => {
  test("TC-19 поиск по уникальному слову находит ровно одно мероприятие", { tag: ["@smoke", "@mobile"] }, async ({ catalogue, createEvent, page }) => {
    const word = uid("Квазар");
    const event = await createEvent({ title: `Митап ${word}` });

    await catalogue.open();
    await catalogue.search(word);

    await expect(page).toHaveURL(new RegExp(`[?&]q=${encodeURIComponent(word)}`));
    await expect(catalogue.resultCount).toHaveText("Найдено: 1");
    await expect(catalogue.eventTitles).toHaveText([event.title]);
  });

  test("TC-20 поиск без совпадений — пустое состояние и сброс фильтров", async ({ catalogue, page }) => {
    await catalogue.open();
    await catalogue.search(uid("нетТакого"));

    await expect(catalogue.emptyState).toBeVisible();
    await expect(catalogue.resultCount).toHaveText("Найдено: 0");
    await catalogue.resetAllFilters();
    await expect(page).toHaveURL(/\/$/);
    await expect(catalogue.searchBox).toHaveValue("");
    await expect(catalogue.events.first()).toBeVisible();
  });

  test("TC-21 фильтр по формату «Хакатон» показывает только хакатоны", async ({ catalogue, page }) => {
    await catalogue.open();
    await catalogue.filterByType("Хакатон");

    await expect(page).toHaveURL(/type=hackathon/);
    await expect(catalogue.typeFilter("Хакатон")).toBeChecked();
    await expect(catalogue.events.first()).toBeVisible();
    for (const card of await catalogue.events.all()) {
      await expect(card).toContainText("Хакатон");
    }
  });

  test("TC-22 фильтр по теме через список «Тема» попадает в URL и в выдачу", async ({ catalogue, page }) => {
    await catalogue.open();
    await catalogue.filterByTag("Данные");

    await expect(page).toHaveURL(/tag=data/);
    await expect(catalogue.eventTitles.filter({ hasText: "Data Science Meetup" })).toHaveCount(1);
  });

  test("TC-23 «Можно записаться» скрывает мероприятия с закрытой регистрацией", async ({ catalogue, page }) => {
    await catalogue.open();
    await expect(catalogue.eventTitles.filter({ hasText: "CTF" })).toHaveCount(1);

    await catalogue.toggleOnlyAvailable();
    await expect(page).toHaveURL(/available=1/);
    await expect(catalogue.eventTitles.filter({ hasText: "CTF" })).toHaveCount(0);
  });

  test("TC-24 сортировка «Сначала поздние» обращает порядок дат", async ({ catalogue, createEvent, page }) => {
    const tag = uid("sort").toLowerCase();
    const titles: string[] = [];
    for (const days of [40, 41, 42]) {
      const event = await createEvent({ title: `Сортировка ${days} ${tag}`, tags: [tag], start_time: isoIn(days, 10), end_time: isoIn(days, 12) });
      titles.push(event.title);
    }

    await catalogue.open(`?tag=${tag}`);
    await expect(catalogue.eventTitles).toHaveText(titles);

    await catalogue.sortBy("Сначала поздние");
    await expect(page).toHaveURL(/sort=date_desc/);
    await expect(catalogue.eventTitles).toHaveText([...titles].reverse());
  });

  test("TC-25 постраничная навигация: 13 мероприятий → 12 + 1", async ({ catalogue, createEvent, page }) => {
    const tag = uid("page").toLowerCase();
    for (let day = 0; day < 13; day++) {
      await createEvent({ title: `Пагинация ${String(day + 1).padStart(2, "0")} ${tag}`, tags: [tag], start_time: isoIn(50 + day, 10), end_time: isoIn(50 + day, 12) });
    }

    await catalogue.open(`?tag=${tag}`);
    await expect(catalogue.resultCount).toHaveText("Найдено: 13");
    await expect(catalogue.events).toHaveCount(12);
    await expect(catalogue.pageIndicator).toHaveText("Страница 1 из 2");
    await expect(catalogue.prevPageLink).toHaveCount(0);

    await catalogue.nextPage();
    await expect(page).toHaveURL(new RegExp(`tag=${tag}&page=2`));
    await expect(catalogue.events).toHaveCount(1);
    await expect(catalogue.eventTitles).toHaveText([`Пагинация 13 ${tag}`]);
    await expect(catalogue.nextPageLink).toHaveCount(0);

    await catalogue.prevPage();
    await expect(catalogue.pageIndicator).toHaveText("Страница 1 из 2");
  });

  test("TC-52 поиск при вводе без Enter: запрос уходит после паузы 350 мс, уточнение не теряется", async ({ catalogue, page }) => {
    await page.clock.install();
    await catalogue.open();

    await catalogue.searchBox.fill("Data");
    await page.clock.runFor(400);
    await expect(page).toHaveURL(/\?q=Data$/);

    await catalogue.searchBox.fill("Data Science");
    await page.clock.runFor(400);
    await expect(page).toHaveURL(/\?q=Data\+Science$/);
    await expect(catalogue.eventTitles).toHaveText(["Data Science Meetup: LLM на табличных данных"]);
  });

  test("TC-26 карточка ведёт на страницу мероприятия", { tag: "@mobile" }, async ({ catalogue }) => {
    await catalogue.open("?q=карьеры");
    const event = await catalogue.openEvent("День карьеры ФПМИ 2027");

    await expect(event.heading).toHaveText("День карьеры ФПМИ 2027");
    await expect(event.loginToRegister).toBeVisible();
  });
});

