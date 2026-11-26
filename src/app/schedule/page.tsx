import type { Metadata } from "next";
import { MySchedule } from "@/components/MySchedule";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Моя программа" };

export default function SchedulePage() {
  return (
    <div className="container page">
      <header className="page-head">
        <h1>Моя программа</h1>
        <p className="lede">Доклады, отмеченные звёздочкой на страницах мероприятий. Пересечения по времени подсвечиваются.</p>
      </header>
      <RequireAuth what="личную программу">
        <MySchedule />
      </RequireAuth>
    </div>
  );
}
