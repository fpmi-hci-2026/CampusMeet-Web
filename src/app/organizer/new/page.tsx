import type { Metadata } from "next";
import { EventEditor } from "@/components/organizer/EventEditor";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Новое мероприятие" };

export default function NewEventPage() {
  return (
    <div className="container page">
      <header className="page-head">
        <h1>Новое мероприятие</h1>
        <p className="lede">Сохраните черновик, проверьте данные и откройте регистрацию, когда будете готовы.</p>
      </header>
      <RequireAuth what="кабинет организатора" roles={["organizer", "admin"]}>
        <EventEditor />
      </RequireAuth>
    </div>
  );
}
