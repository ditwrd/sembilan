/**
 * Generates the Sembilan brand assets.
 *
 * The mark is a 3x3 grid of nine vertical ticks — one per month — with the
 * current month drawn taller in marigold. A fixed seed drives tick heights and
 * the current position, so every run produces the same bytes.
 *
 * Run from web/: `bun run brand`
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import { Resvg } from "@resvg/resvg-js";

/** Fixed seed. The mark is reproducible; the app never generates it at runtime. */
const SEED = 0x5e9b2030;

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));

type Palette = {
  background: string;
  ink: string;
  accent: string;
};

const LIGHT_PALETTE: Palette = {
  background: "#EDF0EC",
  ink: "#14201C",
  accent: "#B7791F",
};

const DARK_PALETTE: Palette = {
  background: "#0D1412",
  ink: "#E6EAE4",
  accent: "#D9A441",
};

type Tick = {
  x: number;
  bottom: number;
  width: number;
  height: number;
  current: boolean;
};

const COLUMN_X = [12, 46, 80];
const ROW_BASELINE = [24, 62, 100];
const BAR_WIDTH = 8;
const BASE_HEIGHT = 22;
const HEIGHT_JITTER = 3;
const CURRENT_EXTENSION = 12;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateTicks(seed: number): Tick[] {
  const random = mulberry32(seed);
  const currentIndex = Math.floor(random() * 9);
  const ticks: Tick[] = [];

  for (let index = 0; index < 9; index += 1) {
    const base = BASE_HEIGHT + Math.floor(random() * HEIGHT_JITTER);
    const current = index === currentIndex;
    const height = current ? base + CURRENT_EXTENSION : base;

    ticks.push({
      x: COLUMN_X[index % 3],
      bottom: ROW_BASELINE[Math.floor(index / 3)],
      width: BAR_WIDTH,
      height,
      current,
    });
  }

  return ticks;
}

type Bounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

function boundsOf(ticks: Tick[]): Bounds {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const tick of ticks) {
    minX = Math.min(minX, tick.x);
    minY = Math.min(minY, tick.bottom - tick.height);
    maxX = Math.max(maxX, tick.x + tick.width);
    maxY = Math.max(maxY, tick.bottom);
  }

  return { minX, minY, maxX, maxY };
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

type MarkOptions = {
  palette: Palette;
  size: number;
  padding: number;
  themed: boolean;
};

/**
 * Render the mark on a square canvas. `padding` is the fraction of the canvas
 * kept clear around the mark. `themed` emits CSS classes so the favicon can
 * follow the browser colour scheme; raster output uses plain fill attributes.
 */
function renderMark(options: MarkOptions): string {
  const { palette, size, padding, themed } = options;
  const ticks = generateTicks(SEED);
  const bounds = boundsOf(ticks);
  const markWidth = bounds.maxX - bounds.minX;
  const markHeight = bounds.maxY - bounds.minY;
  const content = size * (1 - 2 * padding);
  const scale = content / Math.max(markWidth, markHeight);
  const offsetX = (size - markWidth * scale) / 2 - bounds.minX * scale;
  const offsetY = (size - markHeight * scale) / 2 - bounds.minY * scale;
  const radius = Math.min(4, Math.max(1, BAR_WIDTH * scale * 0.14));

  const bars = ticks.map((tick) => {
    const x = round(offsetX + tick.x * scale);
    const y = round(offsetY + (tick.bottom - tick.height) * scale);
    const width = round(tick.width * scale);
    const height = round(tick.height * scale);

    const paint = themed
      ? ` class="${tick.current ? "mark-current" : "mark-tick"}"`
      : ` fill="${tick.current ? palette.accent : palette.ink}"`;

    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round(radius)}"${paint}/>`;
  });

  const style = themed
    ? [
        "  <style>",
        `    .mark-bg{fill:${LIGHT_PALETTE.background}}`,
        `    .mark-tick{fill:${LIGHT_PALETTE.ink}}`,
        `    .mark-current{fill:${LIGHT_PALETTE.accent}}`,
        "    @media (prefers-color-scheme: dark) {",
        `      .mark-bg{fill:${DARK_PALETTE.background}}`,
        `      .mark-tick{fill:${DARK_PALETTE.ink}}`,
        `      .mark-current{fill:${DARK_PALETTE.accent}}`,
        "    }",
        "  </style>",
      ].join("\n")
    : "";

  const background = themed ? ` class="mark-bg"` : ` fill="${palette.background}"`;

  const header = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Sembilan mark: nine months in a grid, the current one taller">`,
    `  <rect width="${size}" height="${size}"${background}/>`,
  ];

  const styleBlock = style ? [style] : [];

  return [...header.slice(0, 1), ...styleBlock, header[1], ...bars, "</svg>", ""].join("\n");
}

function rasterize(svg: string, width: number): Buffer {
  const renderer = new Resvg(svg, { fitTo: { mode: "width", value: width } });

  return Buffer.from(renderer.render().asPng());
}

async function fontFace(family: string, weight: string, path: URL): Promise<string> {
  const bytes = await readFile(path);
  const base64 = bytes.toString("base64");

  return `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${base64}) format("woff2");font-weight:${weight};font-style:normal;font-display:block}`;
}

async function renderOpenGraph(markSvg: string): Promise<Buffer> {
  const markInPage = `<div class="mark">${markSvg}</div>`;

  const newsreader = await fontFace(
    "Newsreader",
    "100 900",
    new URL(
      "../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2",
      import.meta.url,
    ),
  );

  const publicSans = await fontFace(
    "Public Sans",
    "100 900",
    new URL(
      "../node_modules/@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2",
      import.meta.url,
    ),
  );

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>sembilan</title>
<style>
${newsreader}
${publicSans}
*{box-sizing:border-box}
html,body{width:1200px;height:630px;margin:0;padding:0;overflow:hidden}
body{background:#EDF0EC;color:#14201C;font-family:"Public Sans",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.card{position:relative;width:1200px;height:630px;padding:72px;background:#EDF0EC}
.mark{position:absolute;right:76px;top:0;bottom:0;width:332px;display:flex;align-items:center;justify-content:flex-end}
.mark svg{display:block;width:332px;height:332px}
.copy{position:absolute;left:76px;bottom:68px}
.rule{width:552px;height:1px;background:#C9D1CB;margin-bottom:30px}
h1{margin:0;font-family:"Newsreader",ui-serif,Georgia,serif;font-weight:400;font-size:132px;line-height:0.9;letter-spacing:-0.035em}
p{margin:22px 0 0;font-family:"Public Sans",ui-sans-serif,system-ui,sans-serif;font-weight:400;font-size:27px;line-height:1.35;letter-spacing:0.005em;color:#5B6862}
</style>
</head>
<body>
<main class="card">
${markInPage}
<div class="copy">
<div class="rule"></div>
<h1>sembilan</h1>
<p>a private pregnancy tracker</p>
</div>
</main>
</body>
</html>`;

  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });

    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    return await page.screenshot({ type: "png", animations: "disabled", caret: "hide" });
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  const iconsDir = fileURLToPath(new URL("icons/", new URL("../public/", import.meta.url)));

  await mkdir(iconsDir, { recursive: true });

  const favicon = renderMark({ palette: LIGHT_PALETTE, size: 512, padding: 0.13, themed: true });
  const light = renderMark({ palette: LIGHT_PALETTE, size: 512, padding: 0.13, themed: false });
  const maskable = renderMark({ palette: LIGHT_PALETTE, size: 512, padding: 0.2, themed: false });
  const apple = renderMark({ palette: LIGHT_PALETTE, size: 180, padding: 0.13, themed: false });

  const openGraphMark = renderMark({
    palette: LIGHT_PALETTE,
    size: 332,
    padding: 0.1,
    themed: false,
  });

  const writes = [
    writeFile(`${publicDir}favicon.svg`, favicon),
    writeFile(`${iconsDir}/192.png`, rasterize(light, 192)),
    writeFile(`${iconsDir}/512.png`, rasterize(light, 512)),
    writeFile(`${iconsDir}/maskable-512.png`, rasterize(maskable, 512)),
    writeFile(`${publicDir}apple-touch-icon.png`, rasterize(apple, 180)),
    writeFile(`${publicDir}og.png`, await renderOpenGraph(openGraphMark)),
  ];

  await Promise.all(writes);
  console.log(
    "brand: wrote favicon.svg, icons/192.png, icons/512.png, icons/maskable-512.png, apple-touch-icon.png, og.png",
  );
}

await main();
