const INTERNAL_ORIGIN = "http://campusmeet.internal";

/**
 * Безопасный адрес возврата после входа (параметр ?next=).
 * Принимается только путь внутри приложения. Браузер считает «\» разделителем, а табы и переводы
 * строк выбрасывает, поэтому «/\evil.org» и «/\t/evil.org» ведут на чужой сайт (BUG-02, open redirect):
 * адрес разбирается как URL и отбрасывается, если его источник не совпадает с нашим.
 */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  try {
    const url = new URL(value, INTERNAL_ORIGIN);
    return url.origin === INTERNAL_ORIGIN ? url.pathname + url.search + url.hash : "/";
  } catch {
    return "/";
  }
}
