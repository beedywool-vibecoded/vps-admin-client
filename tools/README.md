# Tools

| Script                | What it does                                                                                                                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build-icons.sh`      | Downloads the Material Symbols Rounded subset for the names in `web/src/components/Icon.vue` (FILL axis included) into `web/src/assets/fonts`. Run it after adding an icon.                                 |
| `glyph.py`            | Prints a Material Symbols glyph's outline from the font, for the app icons: `python3 tools/glyph.py web/src/assets/fonts/material-symbols-rounded.woff2 <name>` (needs `pip install fonttools brotli`).     |
| `build-app-icons.mjs` | Writes `favicon.svg` and the PNG icons (PWA, maskable, Apple) from the 12-wave shape and `GLYPH`. Uses rsvg-convert, ImageMagick, or Playwright's Chromium.                                                 |
| `readme-assets.py`    | Builds the README's banner, section titles and footer (light and dark) and the WebP screenshots: `python3 tools/readme-assets.py <screenshots folder>`. Edit its texts, sections and screenshot list first. |
