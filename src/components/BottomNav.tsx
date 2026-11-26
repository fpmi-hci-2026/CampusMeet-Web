"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, isActive } from "./nav";
import styles from "./BottomNav.module.css";

/** Fixed bottom tab bar for phones and small tablets (hidden ≥ 900px). */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className={styles.bar} aria-label="Навигация по разделам">
      <ul className={styles.list}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link href={href} className={styles.item} aria-current={active ? "page" : undefined}>
                <Icon size={22} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
