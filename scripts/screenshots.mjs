// Cross-browser responsive screenshots for the Lab 8 report.
// Usage: node scripts/screenshots.mjs <chrome|chromium|firefox|webkit> <outDir> [baseUrl] [apiUrl]
// "chrome" drives the installed Google Chrome (channel), the others use Playwright engines.
import { mkdir } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";

const [engine = "chromium", out = "screenshots", base = "http://localhost:3000", api = "http://127.0.0.1:8000/api/v1"] = process.argv.slice(2);
const browsers = { chromium, chrome: chromium, firefox, webkit };
const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 780, isMobile: true },
  { name: "tablet-768", width: 768, height: 1024, isMobile: true },
  { name: "desktop-1440", width: 1440, height: 900, isMobile: false },
];
const PAGES = [
  { name: "catalogue", path: "/" },
  { name: "event", path: "/events/ev-hackathon-2026" },
  { name: "tickets", path: "/tickets", auth: "artem" },
  { name: "schedule", path: "/schedule", auth: "artem" },
  { name: "assistant", path: "/assistant" },
  { name: "organizer", path: "/organizer", auth: "maxim" },
  { name: "login", path: "/login" },
];

async function login(alias) {
  const res = await fetch(`${api}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `${alias}@example.invalid`, password: "campusmeet2026" }),
  });
  if (!res.ok) throw new Error("login failed " + res.status);
  return res.json();
}

await mkdir(out, { recursive: true });
const browser = await browsers[engine].launch(engine === "chrome" ? { channel: "chrome" } : {});
const version = browser.version();
const sessions = {};
const overflow = [];
for (const vp of VIEWPORTS) {
  for (const page of PAGES) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      ...(engine !== "firefox" ? { isMobile: vp.isMobile, hasTouch: vp.isMobile } : {}),
      locale: "ru-RU",
      colorScheme: "light",
    });
    if (page.auth) {
      sessions[page.auth] ??= await login(page.auth);
      const auth = sessions[page.auth];
      await context.addInitScript((a) => {
        localStorage.setItem("cm.access", a.access_token);
        localStorage.setItem("cm.refresh", a.refresh_token);
        localStorage.setItem("cm.user", JSON.stringify(a.user));
      }, auth);
    }
    const tab = await context.newPage();
    await tab.goto(base + page.path, { waitUntil: "networkidle" });
    await tab.waitForTimeout(400);
    const scroll = await tab.evaluate((w) => Math.max(document.documentElement.scrollWidth, window.innerWidth) - w, vp.width);
    if (scroll > 0) overflow.push(`${vp.name} ${page.name}: +${scroll}px`);
    await tab.screenshot({ path: `${out}/${engine}-${vp.name}-${page.name}.png`, fullPage: false });
    await context.close();
  }
}
await browser.close();
console.log(engine, version, "done;", overflow.length ? "HORIZONTAL OVERFLOW: " + overflow.join(", ") : "no horizontal overflow");
