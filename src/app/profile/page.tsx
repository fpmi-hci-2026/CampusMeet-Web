import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Профиль" };

export default function ProfilePage() {
  return (
    <div className="container page">
      <header className="page-head">
        <h1>Профиль</h1>
      </header>
      <RequireAuth what="профиль">
        <ProfileView />
      </RequireAuth>
    </div>
  );
}
