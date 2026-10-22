// Renders each .slide in carousel.html to a 1080×1350 PNG next to this file.
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 } });
await page.goto(pathToFileURL(join(dir, 'carousel.html')).href);
await page.evaluate(() => document.fonts.ready);
const slides = await page.locator('.slide').all();
for (const [i, slide] of slides.entries()) {
  await slide.screenshot({ path: join(dir, `slide-${String(i + 1).padStart(2, '0')}.png`) });
}
await browser.close();
console.log(`${slides.length} slides rendered`);
