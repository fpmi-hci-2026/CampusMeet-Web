import { test as base, expect, type BrowserContext } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../config/env";
import { eventPayload, newUser, type EventPayload, type NewUser } from "../data/factories";
import {
  AssistantPage,
  CataloguePage,
  LoginPage,
  NotFoundPage,
  OrganizerDashboardPage,
  ProfilePage,
  RegisterPage,
  TicketsPage,
  NewEventPage,
} from "../pages";
import { ApiClient, type ApiEvent, type Session } from "./api-client";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Файлы storageState, которые готовит проект `setup` (переиспользование сессии). */
export const STORAGE = {
  attendee: path.join(HERE, "..", ".auth", "attendee.json"),
  organizer: path.join(HERE, "..", ".auth", "organizer.json"),
};

/** Положить сессию в localStorage до загрузки страниц (так же, как это делает AuthProvider). */
export async function applySession(context: BrowserContext, session: Session) {
  await context.addInitScript((s) => {
    window.localStorage.setItem("cm.access", s.access_token);
    window.localStorage.setItem("cm.refresh", s.refresh_token);
    window.localStorage.setItem("cm.user", JSON.stringify(s.user));
  }, session);
}

interface Fixtures {
  api: ApiClient;
  /** Сессия организатора по API (для подготовки данных), отдельная от UI-сессии. */
  organizerSession: Session;
  /** Новый участник, созданный через API; уникален для теста. */
  freshUser: NewUser & { session: Session };
  /** Новый участник, уже вошедший в браузере (сессия положена в localStorage). */
  signedInUser: NewUser & { session: Session };
  /** Фабрика мероприятий через API с автоматической очисткой после теста. */
  createEvent: (overrides?: Partial<EventPayload>) => Promise<ApiEvent>;
  catalogue: CataloguePage;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  ticketsPage: TicketsPage;
  profilePage: ProfilePage;
  dashboard: OrganizerDashboardPage;
  newEventPage: NewEventPage;
  assistant: AssistantPage;
  notFound: NotFoundPage;
}

export const test = base.extend<Fixtures>({
  api: async ({ playwright }, use) => {
    const request = await playwright.request.newContext();
    await use(new ApiClient(request));
    await request.dispose();
  },

  organizerSession: async ({ api }, use) => {
    const session = await api.login(env.organizer.email, env.organizer.password);
    await use(session);
    await api.logout(session.access_token).catch(() => undefined);
  },

  freshUser: async ({ api }, use) => {
    const user = newUser();
    const session = await api.signUp(user.fullName, user.email, user.password);
    await use({ ...user, session });
  },

  signedInUser: async ({ context, freshUser }, use) => {
    await applySession(context, freshUser.session);
    await use(freshUser);
  },

  createEvent: async ({ api, organizerSession }, use) => {
    const created: { id: string; payload: EventPayload }[] = [];
    await use(async (overrides = {}) => {
      const payload = eventPayload(overrides);
      const event = await api.createEvent(organizerSession.access_token, payload);
      created.push({ id: event.id, payload });
      return event;
    });
    // Очистка данных: удаляем всё, что тест создал, даже если он упал. Сбой очистки не роняет тест,
    // но попадает в отчёт аннотацией (раньше он глотался молча и скрывал BUG-10).
    for (const { id, payload } of created.reverse()) {
      await api.removeEvent(organizerSession.access_token, id, payload).catch((error: Error) => {
        base.info().annotations.push({ type: "cleanup-warning", description: error.message });
      });
    }
  },

  catalogue: async ({ page }, use) => use(new CataloguePage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  ticketsPage: async ({ page }, use) => use(new TicketsPage(page)),
  profilePage: async ({ page }, use) => use(new ProfilePage(page)),
  dashboard: async ({ page }, use) => use(new OrganizerDashboardPage(page)),
  newEventPage: async ({ page }, use) => use(new NewEventPage(page)),
  assistant: async ({ page }, use) => use(new AssistantPage(page)),
  notFound: async ({ page }, use) => use(new NotFoundPage(page)),
});

export { expect };
