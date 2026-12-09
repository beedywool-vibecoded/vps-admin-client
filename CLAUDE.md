# VPS Admin client and panel

**One app, two builds.** `web/` is both the phone client of
[VPS Admin](https://github.com/beedywool-vibecoded/vps-admin) and the web panel every VPS Admin agent
embeds, built from the same pages and components:

| Build  | Command                             | Output           | What it is                                                                                                                                |
| ------ | ----------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| client | `bun run build` (`bun run dev`)     | `web/dist`       | A static PWA for several paired servers, each with its own device token, behind the app lock; served by Caddy (`Caddyfile`, `Dockerfile`) |
| panel  | `bun run build:panel` (`dev:panel`) | `web/dist-panel` | The panel the Go agent embeds: one server (its own origin), cookie session + CSRF header, sign-in with a pairing code then a passkey      |

The client has **no backend**: the servers, their tokens and the settings live on the phone
(localStorage). The panel's backend is the agent itself.

## Where the modes differ

Everything else is shared. Keep it that way: never copy a page for one mode; a small `PANEL` check
(`import { PANEL } from '@/lib/mode'`) where a page really differs.

| File                                               | Client                                                | Panel                                                                  |
| -------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| `lib/mode.ts`                                      | `PANEL = false` (`import.meta.env.MODE`, tree-shaken) | `PANEL = true` (`vite --mode panel`)                                   |
| `lib/connection.ts` (pure, tested in both modes)   | server origin, `Authorization: Bearer`, no cookie     | same origin, cookie, `X-VPS-Admin: 1` on every change                  |
| `lib/servers.ts`                                   | paired servers in localStorage                        | one fixed server (`HERE`, url `''`), nothing stored                    |
| `lib/panelAuth.ts`, `lib/passkey.ts`               | unused                                                | session check before each first page, sign-out, passkeys               |
| `router.ts`                                        | `/add` (pairing), redirect there with no server       | `/login` (`meta.public`), the agent's session required                 |
| `main.ts`                                          | `lock: true`, 401 = toast pointing to Settings        | no app lock, 401 = back to `/login`                                    |
| `App.vue`, `components/ServerSwitcher.vue`         | switcher menu (`menu`)                                | the server's name only                                                 |
| `views/SettingsView.vue`, `ServerSettingsView.vue` | Servers tab, the app lock in General                  | Account tab (Add a passkey, Sign out), removing this browser signs out |
| `views/AddServerView.vue` / `views/LoginView.vue`  | pairing a server                                      | the panel's sign-in                                                    |

The widget bar, the PWA (service worker, install, updates) and every page are in both. In the panel,
`sw.js` keeps no API answers (its saved-copy route only matches other origins).

**Shipping a change to the panel**: VPS Admin builds the panel from a pinned tag of this public repo
(`vps-admin/web/panel.pin`, `vps-admin/tools/build-panel.sh`, no token). Bump `web/package.json`'s
version, commit, push, tag `v<version>` and push the tag (no workflow runs on tags here; the
server's auto-deploy only follows branches), then in vps-admin run `tools/build-panel.sh --pin
v<version>` and commit `web/panel.pin`. Never tag or release vps-admin from here: its release
auto-updates every installed agent. Check the panel locally with
`tools/build-panel.sh --local ../vps-admin-client` in vps-admin, then `go build`.

The web client's shared part (shell, components, lib, styles, fonts, the service worker engine, the
lint and format configs, the scans) is the kit, **`@beedywool/kit`**
([beedywool-vibecoded/kit](https://github.com/beedywool-vibecoded/kit)), installed from its release
tarball in `web/` and the root. **Read the kit's
[docs/design.md](https://github.com/beedywool-vibecoded/kit/blob/main/docs/design.md)
(`web/node_modules/@beedywool/kit/docs/design.md`) before changing anything visible**.

## What is the client, what is the kit

| App file                                                               | What                                                                                                  |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `web/src/app.ts`                                                       | Name, wordmark, id (`vpsadmin`), the three-line mark (`MARK`), sections (`NAV`), `THEME` (code roles) |
| `web/src/main.ts`                                                      | `app.use(kit, { app, mark, icons, router, theme, lock: !PANEL })`, the 401 handler, tab titles        |
| `web/src/App.vue`                                                      | Lock screen (forgot PIN erases the servers), a bare page (pairing, sign-in), the kit's `AppShell`     |
| `web/src/icons.ts`                                                     | The panel's icon names (group icons are saved on servers by name); `bun run icons` builds the font    |
| `web/src/lib/api.ts`, `servers.ts`, `stream.ts`, `connection.ts`       | The app's own protocol (below), bearer or cookie per build: not the kit's `api`                       |
| `web/src/lib/live.ts`                                                  | The current server's live connection (system info, appearance, metrics stream)                        |
| `web/src/lib/vpsFormat.ts`                                             | The panel's formats (KiB sizes, rates, uptimes, ISO `ago`); the kit's `lib/format` has the rest       |
| `web/src/lib/panelConfirm.ts`                                          | The panel's `confirm({ title, body, action, danger })` on the kit's ConfirmDialog                     |
| `web/src/lib/widgets.ts`, `components/WidgetBar.vue`, `MetricCard.vue` | The widget bar beside the content on wide screens (`overlay` slot)                                    |
| `web/src/components/`, `views/`                                        | The pages and pieces of both builds (this is their only copy)                                         |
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
- `lib/api.ts`: every call goes through `request()` / `serverTarget()`, which ask `lib/connection.ts`.
  Client: `current.url + path` with `Authorization: Bearer <token>`, `credentials: 'omit'`, no
  CSRF header (the agent only checks it for cookie sessions). Panel: `path` on this origin,
  `credentials: 'same-origin'`, `X-VPS-Admin: 1` on every non-GET. A 401 calls the unauthorized
  handler. Pass a `server` to pin a request. Never `fetch('/api/…')` directly in a page.
- `lib/stream.ts`: server-sent events over `fetch` (EventSource can't send a token), reconnect
  after 3 s, stop on 401/403/404.
- Images from the server (background) are fetched with the token and shown as blob URLs.
- The agent (0.6+) answers cross-origin requests only when they carry a device token, plus
  pairing (CORS from any origin, never credentials). So every request needs the token, even
  `/api/health`: a request without it is blocked by the browser.
- `vps-admin/web` no longer holds a panel: every page lives here, for both builds.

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
  `cd web && bun run icons`.
- Show offline as a pill or a banner: the red `cloud_off` icon in the top bar; a page showing a
  saved copy says so in one red note.
- Load anything from a CDN or a third party (fonts and icons are self-hosted).
- Send a token anywhere but its own server, log it, or put it in a URL.
- Ignore `prefers-reduced-motion`.

## Always

- Mobile first: check 360 px wide, the phone bottom bar (≤ 760 px), the rail, and one column
  under 900 px. The widget bar shows from 1500 px.
- Build both modes before a commit (`bun run build && bun run build:panel`).
- Data worth reading offline: add its GET path to the `saved` pattern in `web/public/sw.js` (copies
  are kept per server) and show `savedAt(path)` on its page.
- Text: sentence case, short, plain, second person, no "please", no "!", messages end with a
  period (design.md §14). Server errors are shown as is.
- Code comments in English, saying why rather than what. No em dashes.

## Code style

The kit's: oxfmt (`oxfmt.config.ts` exports `@beedywool/kit/oxfmt`: 4 spaces, single quotes,
semicolons, 120 columns) formats, oxlint (`.oxlintrc.json` extends `@beedywool/kit/config/oxlint.json`)
checks; the client adds `dist-panel/` to oxfmt's `ignorePatterns`. No `any`.
Before a commit: `bun run format:check && bun run lint` at the root, both clean.

## Commands

```sh
bun install && bun run format && bun run lint       # at the root: format, then lint everything
cd web && bun install && bun run dev      # the client, Vite on :5173
cd web && bun run dev:panel               # the panel, /api proxied to an agent on :7171 (VPS_ADMIN_AGENT)
cd web && bun run build && bun run build:panel && bun run test   # both builds, then node:test
cd web && bun run icons                   # the icon font after a new name in src/icons.ts
docker compose up -d --build              # Caddy on BIND:PORT (.env)
```

To try it against a local agent: in vps-admin, `tools/build-panel.sh --local ../vps-admin-client`,
`go build ./cmd/vps-admin`, run it with a dev config in a temp folder (`data_dir` there,
`"update": {"auto": false}`), then `vps-admin pair -config dev.json`. The panel is on
`http://localhost:7171` (localhost is a secure origin: passkeys work; Playwright's virtual
authenticator signs in); the client pairs `http://localhost:7171` too. Screenshots of both modes on
the same fixtures (`tools/scan.config.mjs` exports `FIXTURES`): `screenshots/<version>/one-app/`.
