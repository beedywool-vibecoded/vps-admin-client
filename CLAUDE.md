# VPS Admin client

The phone client of [VPS Admin](https://github.com/beedywool-vibecoded/vps-admin): a static
Vue 3 PWA (`web/`) that talks to several VPS Admin servers at once, each paired with its own
device token. It replaces the old Flutter app. There is **no backend**: the servers, their
tokens and the settings live on the phone (localStorage), and the container only serves files
(Caddy: `Caddyfile`, the Dockerfile's second stage).

The web client's shared part (shell, components, lib, styles, fonts, the service worker engine, the
lint and format configs, the scans) is the kit, **`@beedywool/kit`**
([beedywool-vibecoded/kit](https://github.com/beedywool-vibecoded/kit)), installed from its release
tarball in `web/` and the root. **Read the kit's
[docs/design.md](https://github.com/beedywool-vibecoded/kit/blob/main/docs/design.md)
(`web/node_modules/@beedywool/kit/docs/design.md`) before changing anything visible**.

## What is the client, what is the kit

VPS Admin's own web panel (`vps-admin/web`) moves onto the kit with this same structure: keep the
client's pieces where a panel can take them as they are.

| App file                                                               | What                                                                                                  |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `web/src/app.ts`                                                       | Name, wordmark, id (`vpsadmin`), the three-line mark (`MARK`), sections (`NAV`), `THEME` (code roles) |
| `web/src/main.ts`                                                      | `app.use(kit, { app, mark, icons, router, theme, lock: true })`, the 401 toast, tab titles            |
| `web/src/App.vue`                                                      | Lock screen (forgot PIN erases the servers), first pairing, the kit's `AppShell` and its slots        |
| `web/src/icons.ts`                                                     | The panel's icon names (group icons are saved on servers by name); `npm run icons` builds the font    |
| `web/src/lib/api.ts`, `servers.ts`, `stream.ts`                        | The client's own multi-server bearer protocol (below): not the kit's `api`                            |
| `web/src/lib/live.ts`                                                  | The current server's live connection (system info, appearance, metrics stream)                        |
| `web/src/lib/vpsFormat.ts`                                             | The panel's formats (KiB sizes, rates, uptimes, ISO `ago`); the kit's `lib/format` has the rest       |
| `web/src/lib/panelConfirm.ts`                                          | The panel's `confirm({ title, body, action, danger })` on the kit's ConfirmDialog                     |
| `web/src/lib/widgets.ts`, `components/WidgetBar.vue`, `MetricCard.vue` | The widget bar beside the content on wide screens (`overlay` slot)                                    |
| `web/src/components/`, `views/`                                        | The panel's pages and pieces, ported from `vps-admin/web/src`                                         |
| `web/src/styles.css`                                                   | After the kit's CSS: the icon font, monospace text areas, `.setting` rows, `--main-overflow-x: clip`  |
| `web/public/sw.js`                                                     | `self.KIT_SW = { app, name, routes }`: offline copies of the servers' answers (other origins)         |
| `tools/scan.config.mjs`                                                | Pages for the jump scan and alignment check, a fake paired server on fixtures                         |

Everything else is imported from the kit by path: `import M3Dialog from '@beedywool/kit/components/M3Dialog.vue'`,
`import { toast } from '@beedywool/kit/lib/ui'`.

**Never edit a kit file** (in `node_modules` it is lost at the next install). What differs goes
through an extension point: install options, a component's props, slots and CSS variables, a
`kitText` word, `self.KIT_SW` (the kit's CLAUDE.md lists them all). When none fits, change the kit
and release it, then point `@beedywool/kit` in `web/` and the root `package.json` at the new
tarball. An app-only piece stays in the app's own files, under a name that doesn't shadow a kit file.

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

- Contact a real VPS Admin server or use a real token in a test, a scan or a screenshot: use a fresh
  browser profile, a fake server answered from fixtures (`tools/scan.config.mjs`), and block every
  other origin. The owner's paired servers live in a real browser's localStorage: never open it.
- Hard-code a color, a font, a radius that isn't in the kit's design.md. Use the CSS roles (`--sc`,
  `--primary`…) and the existing classes (`.card`, `.btn`, `.tf`, `.chip`, `.segmented`…).
- Let something pop in or out: fold it (`M3Expand`, `M3Reveal`, `M3Grow`, `Collapse`,
  `CollapsibleCard`), fade it, or move it on a spring (the kit's `lib/motion`).
- Use a browser control where a component exists: `<select>` (→ `M3Select`), `confirm()`
  (→ `confirmDelete`), `title=` tooltips (→ `v-tip`), `<details>` (→ `M3Expand`), alerts
  (→ `toast`).
- Show a tooltip on a touch screen: `v-tip` appears on mouse hover and keyboard focus only, never
  after a tap (the kit's `lib/tooltip`); don't add another way to show it.
- Draw an icon in code or use an emoji: add the name to `web/src/icons.ts` and run
  `cd web && npm run icons`.
- Show offline as a pill or a banner: the red `cloud_off` icon in the top bar; a page showing a
  saved copy says so in one red note.
- Load anything from a CDN or a third party (fonts and icons are self-hosted).
- Send a token anywhere but its own server, log it, or put it in a URL.
- Ignore `prefers-reduced-motion`.

## Always

- Mobile first: check 360 px wide, the phone bottom bar (≤ 760 px), the rail, and one column
  under 900 px.
- Data worth reading offline: add its GET path to the `saved` pattern in `web/public/sw.js` (copies
  are kept per server) and show `savedAt(path)` on its page.
- Text: sentence case, short, plain, second person, no "please", no "!", messages end with a
  period (design.md §14). Server errors are shown as is.
- Code comments in English, saying why rather than what. No em dashes.

## Code style

The kit's: Prettier (`@beedywool/kit/prettier`: 4 spaces, single quotes, semicolons, 120 columns)
formats, ESLint (`@beedywool/kit/eslint`) checks; `.prettierignore` is the client's own. No `any`.
Before a commit: `npm run format:check && npm run lint` at the root, both clean.

## Commands

```sh
npm install && npm run format && npm run lint       # at the root: format, then lint everything
cd web && npm install && npm run dev      # Vite on :5173
cd web && npm run build && npm test       # vue-tsc + build, then node:test
cd web && npm run icons                   # the icon font after a new name in src/icons.ts
docker compose up -d --build              # Caddy on BIND:PORT (.env)
```

To try it against a real agent: build `vps-admin`, run it with a dev config, then
`vps-admin pair -config dev.json` and pair at
`http://localhost:7171` (any address with a port works).
