# VPS Admin client

The phone client of [VPS Admin](https://github.com/beedywool-vibecoded/vps-admin): a static
Vue 3 PWA (`web/`) that talks to several VPS Admin servers at once, each paired with its own
device token. It replaces the old Flutter app. There is **no backend**: the servers, their
tokens and the settings live on the phone (localStorage), and the container only serves files
(Caddy). Built from [app-template](https://github.com/beedywool-vibecoded/app-template): **read
[docs/design.md](docs/design.md) before changing anything visible**.

## How it talks to a server

- `lib/servers.ts`: the paired servers (`url`, `name`, `token`), the current one, add / rename /
  move / remove. `eraseServers()` when the PIN is forgotten.
- `lib/api.ts`: every call goes to `current.url + path` with `Authorization: Bearer <token>`,
  `credentials: 'omit'`, no CSRF header (the agent only checks it for cookie sessions). A 401
  calls the unauthorized handler (toast pointing to Settings). Pass a `server` to pin a request.
- `lib/stream.ts`: server-sent events over `fetch` (EventSource can't send a token), reconnect
  after 3 s, stop on 401/403/404.
- Images from the server (background) are fetched with the token and shown as blob URLs.
- The agent (0.6+) answers cross-origin requests only when they carry a device token, plus
  pairing (CORS from any origin, never credentials). So every request needs the token, even
  `/api/health`: a request without it is blocked by the browser.
- The views and most components are the panel's (`vps-admin/web/src`). When the panel changes,
  port the change here, then swap `fetch('/api/…')` for `request()` / `serverTarget()`.

## Never

- Hard-code a color, a font, a radius that isn't in docs/design.md. Use the CSS roles (`--sc`,
  `--primary`…) and the existing classes (`.card`, `.btn`, `.tf`, `.chip`, `.segmented`…).
- Let something pop in or out: fold it (`M3Expand`, `M3Reveal`, `M3Grow`, `Collapse`,
  `CollapsibleCard`), fade it, or move it on a spring (`lib/motion.ts`).
- Use a browser control where a component exists: `<select>` (→ `M3Select`), `confirm()`
  (→ `confirmDelete`), `title=` tooltips (→ `v-tip`), `<details>` (→ `M3Expand`), alerts
  (→ `toast`).
- Show a tooltip on a touch screen: `v-tip` appears on mouse hover and keyboard focus only, never
  after a tap (`lib/tooltip.ts`); don't add another way to show it.
- Draw an icon in code or use an emoji: add the name to `components/Icon.vue` and run
  `sh tools/build-icons.sh`.
- Show offline as a pill or a banner: the red `cloud_off` icon in the top bar; a page showing a
  saved copy says so in one red note.
- Load anything from a CDN or a third party (fonts and icons are self-hosted).
- Send a token anywhere but its own server, log it, or put it in a URL.
- Ignore `prefers-reduced-motion`.

## Always

- Mobile first: check 360 px wide, the phone bottom bar (≤ 760 px), the rail, and one column
  under 900 px.
- Data worth reading offline: add its GET path to `OFFLINE_API` in `web/public/sw.js` (copies
  are kept per server) and show `savedCopies[path]` on its page.
- Text: sentence case, short, plain, second person, no "please", no "!", messages end with a
  period (design.md §14). Server errors are shown as is.
- Code comments in English, saying why rather than what. No em dashes.

## Code style

Prettier formats, ESLint checks correctness; the two never fight (`eslint-config-prettier` is
loaded last). The configs sit at the repo root and cover `web/`, `server/` and `tools/`.

- **Formatting** (`.prettierrc.json`): 4 spaces, no tabs, single quotes, semicolons, 120 columns,
  ES5 trailing commas, parentheses around every arrow parameter, LF line endings. Objects stay on
  one line or several the way they were written (`objectWrap: preserve`). Don't format by hand:
  run `npm run format`.
- **Not formatted** (`.prettierignore`): dependencies, build output, lockfiles, minified files,
  `assets/` folders, test `fixtures/`, `server/data/`, `docs/reference/`, and every dot file or folder (`.github`,
  `.vscode`…).
- **Lint** (`eslint.config.mjs`): ESLint recommended + typescript-eslint recommended + Vue
  recommended. Browser and service worker globals in `web/`, Node globals in `server/` and
  `tools/`, `.cjs` files are CommonJS.
- Unused variables are errors, except names starting with `_` (an Express error handler's `_next`).
- No `any`: give the shape a type, even a partial one (see `TokenResponse` in `server/src/auth/sso.ts`).
- Component names are multi-word (`AppShell`, `M3Select`); `Collapse` and `Icon` are the only
  exceptions. In templates, attributes follow Vue's order: directives like `v-tip` before
  `aria-label` and `class`.
- `no-undef` is off: TypeScript reports undefined names with the real types.
- Editor: `.vscode/settings.json` formats on save and applies ESLint fixes on save (Prettier and
  ESLint extensions).
- Before a commit: `npm run format:check && npm run lint` at the root, both clean.

## Commands

```sh
npm install && npm run format && npm run lint       # at the root: format, then lint everything
cd web && npm install && npm run dev      # Vite on :5173
cd web && npm run build && npm test       # vue-tsc + build, then node:test
docker compose up -d --build              # Caddy on BIND:PORT (.env)
```

To try it against a real agent: build `vps-admin`, run it with a dev config, then
`vps-admin pair -config dev.json` and pair at
`http://localhost:7171` (any address with a port works).
