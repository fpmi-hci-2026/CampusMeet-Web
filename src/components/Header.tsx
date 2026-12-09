"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogIn, UserRound } from "lucide-react";
import { isOrganizer, useAuth } from "@/lib/auth";
import { NAV, isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Header.module.css";

export function Header() {
  const pathname = usePathname();
  const { user, ready } = useAuth();
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        {/* Имя ссылки собирается из видимого текста (WCAG 2.5.3 «Label in Name», BUG-06). */}
        <Link href="/" className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            CM
          </span>
          <span className={styles.word}>CampusMeet</span>
          <span className="visually-hidden"> — на главную</span>
        </Link>
        <nav className={styles.nav} aria-label="Основная навигация">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={styles.link} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
          {isOrganizer(user) && (
            <Link href="/organizer" className={styles.link} aria-current={pathname.startsWith("/organizer") ? "page" : undefined}>
              Кабинет
            </Link>
          )}
        </nav>
        <div className={styles.actions}>
          <ThemeToggle />
          {isOrganizer(user) && (
            <Link href="/organizer" className={`btn btn--ghost ${styles.mobileOnly}`} aria-label="Кабинет организатора">
              <LayoutDashboard size={20} aria-hidden="true" />
            </Link>
          )}
          {ready && user ? (
            <Link href="/profile" className={`btn btn--ghost ${styles.profile}`} aria-current={pathname === "/profile" ? "page" : undefined}>
              <UserRound size={20} aria-hidden="true" />
              <span className={styles.profileName}>{user.full_name.split(" ")[0]}</span>
              <span className="visually-hidden">— профиль</span>
            </Link>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={`btn btn--secondary ${styles.login}`}>
              <LogIn size={18} aria-hidden="true" />
              <span>Войти</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
