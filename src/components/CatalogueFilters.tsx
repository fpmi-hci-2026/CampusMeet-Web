"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { typeLabels } from "@/lib/format";
import styles from "./CatalogueFilters.module.css";

const TAGS: Record<string, string> = {
  ai: "Искусственный интеллект",
  web: "Веб",
  mobile: "Мобильная разработка",
  design: "Дизайн и UX",
  data: "Данные",
  security: "Безопасность",
  career: "Карьера",
};

/**
 * Filters are a plain GET form (works without JS); with JS each change updates the URL,
 * so the server renders the filtered list and the link is shareable.
 */
export function CatalogueFilters({ total }: { total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Optimistic copy of the URL state: controls react instantly while the server renders the new list.
  const [params, setOptimisticParams] = useOptimistic<URLSearchParams, URLSearchParams>(new URLSearchParams(searchParams.toString()), (_current, next) => next);
  const [query, setQuery] = useState(params.get("q") ?? "");
  // Последний запрос, который поле отправило в URL. Если q в адресе изменился «снаружи»
  // (ссылка «Сбросить фильтры», «Назад» в браузере), поле подстраивается под адрес (BUG-08).
  const urlQuery = searchParams.get("q") ?? "";
  const [appliedQuery, setAppliedQuery] = useState(urlQuery);
  const [externalChanges, setExternalChanges] = useState(0);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (urlQuery !== appliedQuery) {
    setAppliedQuery(urlQuery);
    setQuery(urlQuery);
    setExternalChanges((n) => n + 1);
  }

  const apply = (patch: Record<string, string | null>) => {
    // Любое применение фильтров отменяет отложенный поиск: иначе таймер позже вернёт старый запрос (BUG-08).
    clearTimeout(timer.current);
    if ("q" in patch) setAppliedQuery(patch.q ?? "");
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    next.delete("page");
    startTransition(() => {
      setOptimisticParams(next);
      router.replace(`${pathname}${next.size ? "?" + next.toString() : ""}`, { scroll: false });
    });
  };

  useEffect(() => () => clearTimeout(timer.current), []);
  // Смена адреса снаружи отменяет ожидающий поиск (свои изменения URL сюда не попадают).
  useEffect(() => clearTimeout(timer.current), [externalChanges]);

  const type = params.get("type") ?? "";
  return (
    <form className={styles.filters} role="search" action="/" method="get" onSubmit={(e) => { e.preventDefault(); apply({ q: query.trim() || null }); }}>
      <div className={styles.search}>
        <label htmlFor="catalogue-q" className="visually-hidden">
          Поиск по мероприятиям
        </label>
        <Search size={18} aria-hidden="true" className={styles.searchIcon} />
        <input
          id="catalogue-q"
          name="q"
          type="search"
          className={`input ${styles.searchInput}`}
          placeholder="Тема, название или технология"
          value={query}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => apply({ q: value.trim() || null }), 350);
          }}
        />
      </div>

      <fieldset className={styles.chips}>
        <legend className="visually-hidden">Формат мероприятия</legend>
        {[["", "Все"], ...Object.entries(typeLabels)].map(([value, label]) => (
          <label key={value || "all"} className={styles.chip}>
            <input type="radio" name="type" value={value} checked={type === value} onChange={() => apply({ type: value || null })} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <div className={styles.row}>
        <div className={styles.inline}>
          <label htmlFor="catalogue-tag">Тема</label>
          <select id="catalogue-tag" name="tag" className="input" value={params.get("tag") ?? ""} onChange={(e) => apply({ tag: e.target.value || null })}>
            <option value="">Любая</option>
            {Object.entries(TAGS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.inline}>
          <label htmlFor="catalogue-sort">Порядок</label>
          <select id="catalogue-sort" name="sort" className="input" value={params.get("sort") ?? "date"} onChange={(e) => apply({ sort: e.target.value === "date" ? null : e.target.value })}>
            <option value="date">Сначала ближайшие</option>
            <option value="date_desc">Сначала поздние</option>
            <option value="popular">Популярные</option>
          </select>
        </div>
        <label className={styles.check}>
          <input type="checkbox" name="available" value="1" checked={params.get("available") === "1"} onChange={(e) => apply({ available: e.target.checked ? "1" : null })} />
          <span>Можно записаться</span>
        </label>
        <label className={styles.check}>
          <input type="checkbox" name="past" value="1" checked={params.get("past") === "1"} onChange={(e) => apply({ past: e.target.checked ? "1" : null })} />
          <span>Показать прошедшие</span>
        </label>
        <noscript>
          <button type="submit" className="btn btn--secondary">
            Применить
          </button>
        </noscript>
      </div>
      <p className={styles.count} aria-live="polite">
        {pending ? "Обновляем список…" : `Найдено: ${total}`}
      </p>
    </form>
  );
}
