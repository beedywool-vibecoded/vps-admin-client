# Tools

| Script                | What it does                                                                                                                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build-app-icons.mjs` | Writes `favicon.svg` and the PNG icons (PWA, maskable, Apple) from the 12-wave shape and `GLYPH`. Uses rsvg-convert, ImageMagick, or Playwright's Chromium.                                                 |
| `readme-assets.py`    | Builds the README's banner, section titles and footer (light and dark) and the WebP screenshots: `python3 tools/readme-assets.py <screenshots folder>`. Edit its texts, sections and screenshot list first. |
| `scan.config.mjs`     | The client's part of the kit's jump scan and alignment check (`bun run jumpscan` / `bun run aligncheck` at the root): pages, fixtures for a fake paired server, every other origin blocked.                 |

The icon font and the glyph outlines come from the kit: `cd web && bun run icons` after adding a name to
`web/src/icons.ts`, and `python3 node_modules/@beedywool/kit/tools/glyph.py <font> <name>`.
