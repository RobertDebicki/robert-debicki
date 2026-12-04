// Miniatury wpisu o darmowym audycie strony internetowej z audyt-miniatura.html do src/assets/wpisy/ (PNG 1128 x 636).
// Uruchom z katalogu projektu: node docs/blog-szkice/podglad/zrzut-audyt-miniatura.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const strona = new URL('./audyt-miniatura.html', import.meta.url).href;
const cel = fileURLToPath(new URL('../../../src/assets/wpisy/', import.meta.url));
const przegladarka = await chromium.launch();
const karta = await przegladarka.newPage({ viewport: { width: 1128, height: 636 }, deviceScaleFactor: 1 });
await karta.goto(strona, { waitUntil: 'networkidle' });
await karta.evaluate(() => document.fonts.ready);
await karta.locator('#mini-pl').screenshot({ path: `${cel}darmowy-audyt-strony-internetowej-miniatura.png` });
await karta.locator('#mini-en').screenshot({ path: `${cel}darmowy-audyt-strony-internetowej-en-miniatura.png` });
await przegladarka.close();
console.log('2 pliki w', cel);
