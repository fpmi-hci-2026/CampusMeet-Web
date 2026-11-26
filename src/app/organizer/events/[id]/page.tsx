import type { Metadata } from "next";
import { ManageEvent } from "@/components/organizer/ManageEvent";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Управление мероприятием" };

export default async function ManageEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="container page">
      <RequireAuth what="кабинет организатора" roles={["organizer", "admin"]}>
        <ManageEvent id={id} />
      </RequireAuth>
    </div>
  );
}
