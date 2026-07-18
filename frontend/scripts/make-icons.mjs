// Rasterize public/*.svg into the PNG icon set via headless Edge. Re-run after
// changing the icon design: npm i -D playwright-core && node scripts/make-icons.mjs
// SVG markup is inlined into the page (file:// URLs don't resolve from setContent).
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'url';
import { readFileSync } from 'fs';
import path from 'path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pub = path.join(root, 'public');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const jobs = [
  { src: 'icon.svg', out: 'icon-192.png', size: 192, transparent: true },
  { src: 'icon.svg', out: 'icon-512.png', size: 512, transparent: true },
  { src: 'icon-maskable.svg', out: 'icon-maskable-512.png', size: 512, transparent: false },
  { src: 'icon-maskable.svg', out: 'apple-touch-icon.png', size: 180, transparent: false },
];

const browser = await chromium.launch({ executablePath: edge, headless: true });
for (const job of jobs) {
  const svg = readFileSync(path.join(pub, job.src), 'utf8').replace(
    '<svg ',
    `<svg width="${job.size}" height="${job.size}" `
  );
  const page = await browser.newPage({ viewport: { width: job.size, height: job.size } });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(pub, job.out), omitBackground: job.transparent });
  console.log('wrote', job.out);
  await page.close();
}
await browser.close();
