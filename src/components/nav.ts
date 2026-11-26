import { Bot, CalendarDays, Star, Ticket, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Афиша", icon: CalendarDays },
  { href: "/schedule", label: "Программа", icon: Star },
  { href: "/tickets", label: "Билеты", icon: Ticket },
  { href: "/assistant", label: "Ассистент", icon: Bot },
];

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" || pathname.startsWith("/events") : pathname.startsWith(href);
