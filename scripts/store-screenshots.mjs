// Puts a caption above each phone screenshot for the Play store listing (ADR-0008).
// Sources and captions: store/screenshots/; output: fastlane/metadata/android/en-US/images/phoneScreenshots/.
// `npm run screenshots:store`
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { chromium } from '@playwright/test';

const WIDTH = 1080;
const HEIGHT = 1920;
const sources = join('store', 'screenshots');
const output = join('fastlane', 'metadata', 'android', 'en-US', 'images', 'phoneScreenshots');
const captions = JSON.parse(readFileSync(join(sources, 'captions.json'), 'utf8'));

const escape = (text) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const page = (image, { title, subtitle }) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
  body {
    display: flex; flex-direction: column; align-items: center; box-sizing: border-box;
    padding: 110px 0 0; background: linear-gradient(135deg, #14b8a6 0%, #0f766e 100%);
    font-family: Roboto, Arial, 'Liberation Sans', sans-serif; color: #ffffff; text-align: center;
  }
  h1 { margin: 0 80px; font-size: 76px; line-height: 1.15; font-weight: 700; }
  p { margin: 32px 100px 0; font-size: 42px; line-height: 1.3; opacity: 0.92; }
  img {
    margin-top: 90px; width: 780px; border-radius: 48px 48px 0 0;
    border: 14px solid #0b3b37; border-bottom: none; box-shadow: 0 24px 80px rgba(0, 0, 0, 0.35);
  }
</style></head><body>
  <h1>${escape(title)}</h1>
  <p>${escape(subtitle)}</p>
  <img src="data:image/png;base64,${image}" alt="">
</body></html>`;

mkdirSync(output, { recursive: true });
for (const file of readdirSync(output)) rmSync(join(output, file));
const browser = await chromium.launch();
try {
  const tab = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  for (const caption of captions) {
    const image = readFileSync(join(sources, caption.source)).toString('base64');
    await tab.setContent(page(image, caption), { waitUntil: 'load' });
    await tab.screenshot({ path: join(output, caption.output) });
    console.log(`${caption.output}: ${caption.title}`);
  }
} finally {
  await browser.close();
}
