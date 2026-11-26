// W3C Nu Html Checker (vnu.jar — the engine behind validator.w3.org/nu) on server-rendered pages.
// Usage: node scripts/validate-html.mjs [baseUrl] [outDir]   (requires Java 11+)
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const vnu = require("vnu-jar");
const [base = "http://localhost:3000", out = "html-validation"] = process.argv.slice(2);
const PAGES = ["/", "/events/ev-hackathon-2026", "/tickets", "/schedule", "/assistant", "/login", "/register", "/profile", "/organizer", "/organizer/new", "/this-page-does-not-exist"];

mkdirSync(out, { recursive: true });
const files = [];
for (const path of PAGES) {
  const res = await fetch(base + path);
  const name = (path === "/" ? "index" : path.slice(1).replaceAll("/", "_")) + ".html";
  writeFileSync(join(out, name), await res.text());
  files.push(join(out, name));
}
let report;
try {
  report = execFileSync("java", ["-jar", vnu, "--format", "json", "--exit-zero-always", ...files], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
} catch (error) {
  report = error.stderr?.toString() ?? "";
}
// vnu prints JSON to stderr
const raw = report || "";
let messages = [];
try {
  messages = JSON.parse(raw).messages;
} catch {
  const stderr = execFileSync("sh", ["-c", `java -jar "${vnu}" --format json --exit-zero-always ${files.map((f) => `"${f}"`).join(" ")} 2>&1`], { encoding: "utf8" });
  messages = JSON.parse(stderr).messages;
}
const errors = messages.filter((m) => m.type === "error");
const warnings = messages.filter((m) => m.type === "info" && m.subType === "warning");
const summary = PAGES.map((path, i) => {
  const file = files[i];
  const e = errors.filter((m) => m.url?.endsWith(file.split("/").pop())).length;
  const w = warnings.filter((m) => m.url?.endsWith(file.split("/").pop())).length;
  return `| \`${path}\` | ${e} | ${w} |`;
});
const md = ["| Страница | Ошибки | Предупреждения |", "|:--|:-:|:-:|", ...summary].join("\n");
writeFileSync(join(out, "summary.md"), md + "\n\n" + errors.map((m) => `- ${m.url?.split("/").pop()}:${m.lastLine} ${m.message}`).join("\n") + "\n");
console.log(md);
errors.slice(0, 20).forEach((m) => console.log("ERROR", m.url?.split("/").pop(), m.lastLine, m.message, (m.extract ?? "").slice(0, 120)));
process.exitCode = errors.length ? 1 : 0;
