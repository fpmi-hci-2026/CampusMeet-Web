"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";

/** Shows a sign-in prompt instead of private content for anonymous visitors. */
export function RequireAuth({ children, what, roles }: { children: ReactNode; what: string; roles?: string[] }) {
  const { user, ready } = useAuth();
  const pathname = usePathname();
  if (!ready) return <div className="skeleton" style={{ height: "12rem" }} aria-hidden="true" />;
  if (!user) {
    return (
      <div className="empty">
        <p>Войдите, чтобы увидеть {what}.</p>
        <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="btn btn--primary">
          Войти
        </Link>
      </div>
    );
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="empty">
        <p>Этот раздел доступен только организаторам мероприятий.</p>
        <Link href="/" className="btn btn--secondary">
          К афише
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
