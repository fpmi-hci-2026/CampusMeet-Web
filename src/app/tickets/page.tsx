import type { Metadata } from "next";
import { RequireAuth } from "@/components/RequireAuth";
import { TicketList } from "@/components/TicketList";

export const metadata: Metadata = { title: "Мои билеты" };

export default function TicketsPage() {
  return (
    <div className="container page">
      <header className="page-head">
        <h1>Мои билеты</h1>
        <p className="lede">Покажите QR-код волонтёру на входе. Код подписан сервером и проверяется даже без интернета.</p>
      </header>
      <RequireAuth what="свои билеты">
        <TicketList />
      </RequireAuth>
    </div>
  );
}
