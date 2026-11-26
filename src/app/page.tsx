import Link from "next/link";
import { Suspense } from "react";
import { CatalogueFilters } from "@/components/CatalogueFilters";
import { EventRow } from "@/components/EventRow";
import { groupByMonth } from "@/lib/format";
import { load } from "@/lib/server";
import type { CampusEvent, Page } from "@/lib/types";
import styles from "./page.module.css";

type Search = Promise<Record<string, string | string[] | undefined>>;
const LIMIT = 12;

function query(params: Record<string, string | string[] | undefined>) {
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const page = Math.max(1, Number.parseInt(one("page") || "1", 10) || 1);
  const api = new URLSearchParams({ limit: String(LIMIT), page: String(page) });
  if (one("q")) api.set("q", one("q").slice(0, 100));
  if (one("type")) api.set("event_type", one("type"));
  if (one("tag")) api.set("tag", one("tag"));
  if (one("available") === "1") api.set("only_available", "true");
  if (one("past") !== "1") api.set("upcoming", "true");
  if (["date_desc", "popular"].includes(one("sort"))) api.set("sort", one("sort"));
  return { api, page, raw: params };
}

function pageHref(raw: Record<string, string | string[] | undefined>, page: number) {
  const next = new URLSearchParams();
  Object.entries(raw).forEach(([k, v]) => typeof v === "string" && k !== "page" && next.set(k, v));
  if (page > 1) next.set("page", String(page));
  return next.size ? `/?${next}` : "/";
}

export default async function CataloguePage({ searchParams }: { searchParams: Search }) {
  const { api, page, raw } = query(await searchParams);
  const result = await load<Page<CampusEvent>>(`/events?${api}`);
  const pages = result.ok ? Math.max(1, Math.ceil(result.data.total / LIMIT)) : 1;
  const hasFilters = Object.keys(raw).some((key) => key !== "page");

  return (
    <div className="container page">
      <header className="page-head">
        <h1 className={styles.title}>Афиша ФПМИ</h1>
        <p className="lede">Митапы, хакатоны, лекции и воркшопы факультета. Записывайтесь в пару нажатий, а если мест уже нет — встаньте в лист ожидания.</p>
      </header>

      <Suspense fallback={<div className={`skeleton ${styles.filtersSkeleton}`} />}>
        <CatalogueFilters total={result.ok ? result.data.total : 0} />
      </Suspense>

      {!result.ok ? (
        <div className="alert alert--error" role="alert">
          Не удалось загрузить афишу: {result.message}. Обновите страницу через минуту.
        </div>
      ) : result.data.items.length === 0 ? (
        <div className="empty">
          <h2>Ничего не нашлось</h2>
          <p>Попробуйте другую тему или уберите часть фильтров.</p>
          {hasFilters && (
            <Link href="/" className="btn btn--secondary">
              Сбросить фильтры
            </Link>
          )}
        </div>
      ) : (
        <>
          {groupByMonth(result.data.items).map((group, groupIndex) => (
            <section key={group.label} className={styles.month} aria-labelledby={`month-${groupIndex}`}>
              <h2 id={`month-${groupIndex}`} className={styles.monthTitle}>
                {group.label}
              </h2>
              {group.items.map((event, index) => (
                <EventRow key={event.id} event={event} priority={groupIndex === 0 && index === 0} />
              ))}
            </section>
          ))}
          {pages > 1 && (
            <nav className={styles.pager} aria-label="Страницы афиши">
              {page > 1 ? (
                <Link className="btn btn--secondary" href={pageHref(raw, page - 1)} rel="prev">
                  Назад
                </Link>
              ) : <span />}
              <span>
                Страница {page} из {pages}
              </span>
              {page < pages ? (
                <Link className="btn btn--secondary" href={pageHref(raw, page + 1)} rel="next">
                  Дальше
                </Link>
              ) : <span />}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
