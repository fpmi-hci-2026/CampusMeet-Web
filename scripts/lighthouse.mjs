// Lighthouse (mobile, simulated throttling) for key pages. Saves HTML+JSON reports and a summary.
// Usage: node scripts/lighthouse.mjs <outDir> [baseUrl]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [out = "lighthouse", base = "http://localhost:3000"] = process.argv.slice(2);
const PAGES = ["/", "/events/ev-hackathon-2026", "/assistant", "/login", "/tickets", "/schedule"];
mkdirSync(out, { recursive: true });
const rows = [];
for (const path of PAGES) {
  const name = path === "/" ? "catalogue" : path.replaceAll("/", "_").replace(/^_/, "");
  execFileSync("npx", ["-y", "lighthouse", base + path, "--quiet", "--form-factor=mobile",
    "--only-categories=performance,accessibility,best-practices,seo",
    "--chrome-flags=--headless=new --no-sandbox", "--output=json", "--output=html", `--output-path=${out}/${name}`],
  { stdio: "inherit", env: { ...process.env, CHROME_PATH: process.env.CHROME_PATH ?? "/usr/bin/google-chrome" } });
  const report = JSON.parse(readFileSync(`${out}/${name}.report.json`, "utf8"));
  const score = (k) => Math.round(report.categories[k].score * 100);
  const audit = (k) => report.audits[k].displayValue;
  rows.push({ page: path, performance: score("performance"), accessibility: score("accessibility"), bestPractices: score("best-practices"), seo: score("seo"),
    LCP: audit("largest-contentful-paint"), CLS: audit("cumulative-layout-shift"), TBT: audit("total-blocking-time") });
  console.log(rows.at(-1));
}
const md = ["| Страница | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |", "|:--|:-:|:-:|:-:|:-:|:-:|:-:|:-:|",
  ...rows.map((r) => `| \`${r.page}\` | ${r.performance} | ${r.accessibility} | ${r.bestPractices} | ${r.seo} | ${r.LCP} | ${r.CLS} | ${r.TBT} |`)].join("\n");
writeFileSync(`${out}/summary.md`, md + "\n");
console.log(md);
