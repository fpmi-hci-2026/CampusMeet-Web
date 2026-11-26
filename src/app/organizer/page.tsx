import type { Metadata } from "next";
import { OrganizerDashboard } from "@/components/organizer/OrganizerDashboard";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Кабинет организатора" };

export default function OrganizerPage() {
  return (
    <div className="container page">
      <RequireAuth what="кабинет организатора" roles={["organizer", "admin"]}>
        <OrganizerDashboard />
      </RequireAuth>
    </div>
  );
}
