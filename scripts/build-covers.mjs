// Generates event cover artwork (SVG source → AVIF + WebP in 3 widths) into public/covers.
// Monochrome geometry with a single emerald element, per the Lab 5 design system.
// Usage: npm run covers
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const W = 1600;
const H = 900;
const INK = "#0d0d0d";
const PAPER = "#f4f4f4";
const GREY = "#cdcdcd";
const EMERALD = "#10b981";
const WIDTHS = [480, 960, 1440];

// mulberry32: small deterministic PRNG with a uniform spread
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const art = {
  ai(r) {
    const nodes = Array.from({ length: 26 }, () => [200 + r() * 1200, 120 + r() * 660]);
    let out = "";
    nodes.forEach(([x, y], i) => {
      nodes.slice(i + 1).forEach(([x2, y2]) => {
        if (Math.hypot(x - x2, y - y2) < 260) out += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="2" opacity=".35"/>`;
      });
    });
    nodes.forEach(([x, y], i) => (out += `<circle cx="${x}" cy="${y}" r="${i === 7 ? 34 : 10}" fill="${i === 7 ? EMERALD : INK}"/>`));
    return out;
  },
  hackathon(r) {
    let out = "";
    const size = 54;
    for (let col = 0; col < 24; col++) {
      for (let row = 0; row < 12; row++) {
        const v = r();
        const fill = col === 17 && row === 4 ? EMERALD : v > 0.72 ? INK : v > 0.45 ? GREY : "none";
        if (fill !== "none") out += `<rect x="${110 + col * (size + 6)}" y="${90 + row * (size + 6)}" width="${size}" height="${size}" rx="6" fill="${fill}"/>`;
      }
    }
    return out;
  },
  design() {
    return `<circle cx="560" cy="450" r="300" fill="${INK}"/><rect x="760" y="200" width="420" height="420" fill="none" stroke="${INK}" stroke-width="18"/>` +
      `<circle cx="1120" cy="640" r="120" fill="${EMERALD}"/><path d="M220 780 L520 160 L820 780 Z" fill="none" stroke="${GREY}" stroke-width="14"/>`;
  },
  career(r) {
    let out = "";
    for (let i = 0; i < 12; i++) {
      const h = 80 + i * 52 + r() * 30;
      out += `<rect x="${150 + i * 110}" y="${800 - h}" width="72" height="${h}" fill="${i === 11 ? EMERALD : i % 3 === 0 ? INK : GREY}"/>`;
    }
    return out + `<line x1="120" y1="802" x2="1480" y2="802" stroke="${INK}" stroke-width="6"/>`;
  },
  mobile() {
    let out = "";
    [[260, 140, 0], [620, 220, 0], [980, 120, 1]].forEach(([x, y, accent]) => {
      out += `<rect x="${x}" y="${y}" width="320" height="620" rx="48" fill="${accent ? INK : "none"}" stroke="${INK}" stroke-width="14"/>`;
      out += `<rect x="${x + 40}" y="${y + 80}" width="240" height="150" rx="16" fill="${accent ? EMERALD : GREY}"/>`;
      for (let k = 0; k < 4; k++) out += `<rect x="${x + 40}" y="${y + 270 + k * 60}" width="${240 - k * 40}" height="22" rx="11" fill="${accent ? PAPER : INK}" opacity="${accent ? 0.85 : 0.5}"/>`;
    });
    return out;
  },
  data(r) {
    let out = "";
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const x = 160 + r() * 1280;
      const y = 760 - (x - 160) * 0.42 - (r() - 0.5) * 260;
      pts.push([x, y]);
      out += `<circle cx="${x}" cy="${y}" r="9" fill="${INK}" opacity=".7"/>`;
    }
    return out + `<line x1="160" y1="770" x2="1440" y2="230" stroke="${EMERALD}" stroke-width="14" stroke-linecap="round"/>`;
  },
  security() {
    let out = "";
    for (let i = 0; i < 7; i++) {
      const s = 640 - i * 84;
      out += `<rect x="${800 - s / 2}" y="${450 - s / 2}" width="${s}" height="${s}" rx="${24 + i * 4}" fill="none" stroke="${i === 3 ? EMERALD : INK}" stroke-width="${i === 3 ? 22 : 10}"/>`;
    }
    return out + `<circle cx="800" cy="450" r="40" fill="${INK}"/>`;
  },
  networking(r) {
    let out = "";
    const hubs = [[420, 420], [1150, 330], [820, 660]];
    hubs.forEach(([hx, hy], h) => {
      for (let i = 0; i < 14; i++) {
        const a = r() * Math.PI * 2;
        const d = 120 + r() * 170;
        const x = hx + Math.cos(a) * d;
        const y = hy + Math.sin(a) * d;
        out += `<line x1="${hx}" y1="${hy}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="3" opacity=".45"/><circle cx="${x}" cy="${y}" r="12" fill="${GREY}" stroke="${INK}" stroke-width="3"/>`;
      }
      out += `<circle cx="${hx}" cy="${hy}" r="${h === 1 ? 52 : 40}" fill="${h === 1 ? EMERALD : INK}"/>`;
    });
    return out + `<line x1="420" y1="420" x2="1150" y2="330" stroke="${INK}" stroke-width="6"/><line x1="1150" y1="330" x2="820" y2="660" stroke="${INK}" stroke-width="6"/>`;
  },
};

await mkdir("public/covers", { recursive: true });
let seed = 7;
for (const [name, draw] of Object.entries(art)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="${PAPER}"/>${draw(rng(seed++ * 9973))}</svg>`;
  const buffer = Buffer.from(svg);
  for (const width of WIDTHS) {
    const base = sharp(buffer).resize({ width });
    await base.clone().avif({ quality: 50 }).toFile(`public/covers/${name}-${width}.avif`);
    await base.clone().webp({ quality: 72 }).toFile(`public/covers/${name}-${width}.webp`);
  }
  await writeFile(`public/covers/${name}.svg`, svg);
  console.log("cover", name);
}
