// PWA icons (plain, maskable, Apple touch icon) from the favicon, in Lock, Parcel and Escale's style:
// the same 12-wave "sunny" shape in #4f378b with the glyph in #eaddff, and #eaddff behind the
// maskable and Apple icons, at the same proportions as Escale's files. Uses rsvg-convert, else ImageMagick, else Playwright's Chromium.
// Run: node tools/build-app-icons.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const root = join(import.meta.dirname, '..');
const pub = join(root, 'web/public');
const fav = readFileSync(join(pub, 'favicon.svg'), 'utf8');
// VPS Admin's mark is the favicon itself (the 12-wave shape and three lines, the same as the
// panel's): every icon is drawn from it, nothing else.
const mark = fav.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const LAVENDER = '#eaddff';

/** `size` px icon; the mark spans `frac` of it, centred, over `bg` (none: transparent). */
function svg(frac, bg) {
    const pad = (100 / frac - 100) / 2;
    const vb = `${-pad} ${-pad} ${100 + 2 * pad} ${100 + 2 * pad}`;
    const back = bg
        ? `<rect x="${-pad}" y="${-pad}" width="${100 + 2 * pad}" height="${100 + 2 * pad}" fill="${bg}"/>`
        : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${back}${mark}</svg>`;
}

const pending = [];
const tmp = mkdtempSync(join(tmpdir(), 'app-icons-'));
function png(name, size, frac, bg) {
    const src = join(tmp, `${name}.svg`);
    writeFileSync(src, svg(frac, bg));
    // rsvg-convert when installed, ImageMagick otherwise
    const out = join(pub, 'icons', `${name}.png`);
    try {
        execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', out, src]);
    } catch {
        try {
            execFileSync(
                'convert',
                [
                    '-background',
                    'none',
                    '-density',
                    String(Math.ceil((size / 100) * 96 * 4)),
                    src,
                    '-resize',
                    `${size}x${size}`,
                    out,
                ],
                { stdio: 'ignore' }
            );
        } catch {
            pending.push({ src, out, size });
        }
    }
    console.log(`icons/${name}.png ${size}px`);
}

// Proportions matched to Escale's icons (shape bounding box): plain 100 %, maskable 72 % (safe zone), Apple 80 %
png('icon-192', 192, 1.0);
png('icon-512', 512, 1.0);
png('maskable-v2-192', 192, 0.72, LAVENDER);
png('maskable-v2-512', 512, 0.72, LAVENDER);
png('apple-touch-icon', 180, 0.803, LAVENDER);

// No SVG converter installed: Playwright's Chromium draws them (npm i -D playwright in web/)
if (pending.length) {
    const { chromium } = createRequire(import.meta.url)('playwright');
    const browser = await chromium.launch();
    const page = await browser.newPage();
    for (const { src, out, size } of pending) {
        await page.setViewportSize({ width: size, height: size });
        await page.setContent(
            `<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${readFileSync(src, 'utf8')}`
        );
        await page.locator('svg').screenshot({ path: out, omitBackground: true });
    }
    await browser.close();
}
