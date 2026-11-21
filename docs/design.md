# Design rules

These rules are taken from Lock, Parcel and Escale, the reference apps: the template's code
follows them, and every new app keeps them. Numbers are the real ones in the code. When a rule
and the code disagree, the code in Lock and Parcel is the reference and this page gets fixed.

The **Components** page of the template (`/components`) shows every piece below, working. The
screenshots in [reference/](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/) come from it.

| Reference                         | Screenshot                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shell, dark, desktop              | [reference/shell-dark.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/shell-dark.png)                                                                                                                                                                                                                                                                                                                                                                  |
| Shell, light, another seed        | [reference/shell-light.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/shell-light.png)                                                                                                                                                                                                                                                                                                                                                                |
| Phone: bottom bar, page           | [reference/phone-home.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/phone-home.png)                                                                                                                                                                                                                                                                                                                                                                  |
| Every component                   | [reference/components-dark.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/components-dark.png), [reference/components-light.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/components-light.png)                                                                                                                                                                                                                   |
| One area at a time                | `docs/reference/ref-*.png` in app-template (buttons, fields, folding, windows…)                                                                                                                                                                                                                                                                                                                                                                                                          |
| Dialogs, menu, snackbar           | [reference/dialog.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/dialog.png), [reference/fullscreen-dialog.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/fullscreen-dialog.png), [reference/menu.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/menu.png), [reference/snackbar.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/snackbar.png) |
| Inside the Launcher, theme shared | [reference/launcher-shared.png](https://github.com/beedywool-vibecoded/app-template/blob/main/docs/reference/launcher-shared.png)                                                                                                                                                                                                                                                                                                                                                        |

---

## 1. Principles

- **Material 3 Expressive, Material You.** Every color comes from one seed; shapes are rounded
  and playful (M3 shapes for marks and loaders); motion follows springs and the M3 easing curves.
- **Mobile first, three layouts.** Phone (bottom bar), desktop (navigation rail), half-open
  foldable (two panes either side of the hinge). Everything works at 360 px wide.
- **Nothing jumps.** Content folds open and shut in height, pages fade through, lists slide,
  cards keep their height while loading (skeletons), the scrollbar gutter is always reserved.
- **Offline is normal.** The interface opens without a network; data worth reading offline is
  kept and marked as a saved copy.
- **Quiet by default.** Notifications say only the app's name and a neutral line unless "Show
  details" is on. No sound, no badges that shout, no red unless something is wrong.
- **Self-contained.** Fonts and icons are self-hosted, no CDN, no tracking, no third-party script.

## 2. Color and theme

`web/src/lib/theme.ts` generates the palette from the **seed** with Material's **tonal spot**
scheme (`@material/material-color-utilities`, the scheme Android uses for wallpaper colors) and
writes it as CSS variables on `:root`. `styles.css` holds the baseline purple values so the first
paint is already right.

| Variable                         | M3 role                   | Use                                                                                  |
| -------------------------------- | ------------------------- | ------------------------------------------------------------------------------------ |
| `--surface`                      | surface                   | Page background; the status bar (`theme-color`) and app bars                         |
| `--scc`                          | surface container lowest  | Behind cards while they move (launcher stage)                                        |
| `--scl`                          | surface container low     | Fan buttons, raised quiet surfaces                                                   |
| `--sc`                           | surface container         | **Cards**, bottom bar, menus                                                         |
| `--sch`                          | surface container high    | **Fields**, rows inside cards, dialogs, switch rows, skeleton                        |
| `--schh`                         | surface container highest | Fields **inside** a dialog or a section (one step above their surface), step buttons |
| `--primary` / `--on-primary`     | primary                   | Filled buttons, the chosen segment, links, focus ring, active tab                    |
| `--pc` / `--on-pc`               | primary container         | The app mark's cookie, the FAB-like hub, selection                                   |
| `--secc` / `--on-secc`           | secondary container       | Tonal buttons, active nav pill, chips, close button                                  |
| `--tertiary`, `--tc` / `--on-tc` | tertiary                  | Accents, notes that need the eye ("Controlled by an external source")                |
| `--error`, `--ec` / `--on-ec`    | error                     | Destructive actions, error snackbar, "Saved copy" offline note, offline icon         |
| `--on-surface`                   | on surface                | Text                                                                                 |
| `--on-sv`                        | on surface variant        | Secondary text (`.muted`), icons in rows                                             |
| `--outline`, `--outline-v`       | outline, outline variant  | Outlined buttons and chips, dividers, scrollbar                                      |

- **Fixed status colors** (`--ok`, `--warn`, `--bad` and their `--on-*`) don't follow the seed,
  so a state always reads the same. They have light and dark values.
- **Tones** (`.tone-neutral`, `.tone-primary`, `.tone-tertiary`, `.tone-ok`, `.tone-warn`,
  `.tone-bad`) set `--tone`, `--on-tone`, `--tone-strong` on an element; `.chip.tone` and status
  shapes read them.
- **Seeds**: Violet `#6750A4` (default), Teal `#006A6A`, Blue `#0061A4`, Rose `#984061`, Green
  `#386A20`, Orange `#8B5000`, Red `#B3261E`, Indigo `#4355B9`, Olive `#5B6300`, Slate `#5B5F72`.
- **Mode**: Light, Dark, System (default). Settings → Appearance shows both, saved in the browser
  (`<app id>.seed`, `<app id>.mode`).
- **`<meta name="theme-color">`** is set to `--surface` on every change: the status bar and the
  app's top area read as one band.
- **Launcher theme sharing**: inside the Launcher's frame, the Launcher's seed and mode win, live
  (`external` in `theme.ts`, protocol in [theme-sharing.md](theme-sharing.md)). Appearance then
  shows the tertiary note "Controlled by an external source…" and its controls are inert at 38 %
  opacity. The app's own choice is kept and comes back when sharing stops.
- Never hard-code a color in a component: use a role. The only fixed colors are the seeds, the
  status colors and the app icon (`#4f378b` shape, `#eaddff` glyph).

## 3. Typography

Google Sans Flex (self-hosted, weights 300–700, `font-display: swap`), fallbacks `'Google Sans',
'Roboto Flex', system-ui`. Code: `--mono`.

| Text                            | Size                            | Weight               | Other                                                                       |
| ------------------------------- | ------------------------------- | -------------------- | --------------------------------------------------------------------------- |
| Body                            | 15 px                           | 400                  | line-height 1.45                                                            |
| Brand (wordmark at the top)     | 30 px, 22 px on a phone         | 500                  | capitals, letter-spacing 0.14em                                             |
| Page title `h1`                 | 30 px                           | 500                  | the short description follows it on the same line (`.page-title`, baseline) |
| Card title `h2` (`.card-head`)  | 20 px                           | 500                  | preceded by a 22 px icon                                                    |
| Dialog title                    | 22 px                           | 500                  |                                                                             |
| Empty state `h2`                | 20 px                           | 500                  |                                                                             |
| Small / secondary               | 13 px (`.small`)                | 400                  | `.muted` for color                                                          |
| Buttons, tabs                   | 14 px                           | 600                  | `.btn-lg` 15 px                                                             |
| Chips                           | 12 px                           | 600 (outlined 500)   |                                                                             |
| Form group label (`.sec-label`) | 13 px                           | 600                  | on-surface-variant, icon 18 px                                              |
| Field label (`.tf .lbl`)        | 12 px                           | 500                  | primary color                                                               |
| Nav labels                      | 12 px (11 px in the bottom bar) | 500, 600 when active |                                                                             |

Numbers that line up use `font-variant-numeric: tabular-nums` (counters, prices, clocks).
Headings have no margin (`h1, h2, h3 { margin: 0 }`): spacing comes from gaps.

## 4. Shape

| Element                                            | Radius                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------- |
| Card (`.card`), dialog                             | 28 px                                                                     |
| Button (40 px high)                                | 20 px (pill); `.btn-lg` 48 px high, 24 px                                 |
| Icon button                                        | 40 × 40, 20 px (circle); close button 44 × 44 circle                      |
| Rounded search field (`.field`, 48 px)             | 24 px                                                                     |
| Filled text field (`.tf`, 56 px)                   | 12 12 4 4 px, 2 px bottom line                                            |
| Chip                                               | 8 px                                                                      |
| Connected button group (`.segmented`)              | 8 px inside, 20 px on the outer ends; the chosen one becomes a 20 px pill |
| Counter tile (`.step-tile`), notes, tiles in lists | 12 px                                                                     |
| Form sections (`SectionList`)                      | 6 px, 20 px on the first and last corners, 2 px apart                     |
| Snackbar                                           | 12 px                                                                     |
| Tooltip                                            | 6 px                                                                      |
| Nav pill (active section)                          | 56 × 32, 16 px                                                            |
| Switch                                             | 52 × 32 track                                                             |

**M3 shapes** (`M3Shape`, `lib/shapes.ts`): `cookie` (9 lobes), `clover` (4), `sunny` (8),
`flower` (6), `burst` (12). The **app mark** (`AppMark`) is the cookie in `--pc` with the app's
glyph filled in `--on-pc`, 48 px in the rail, 72 px in empty states and on the sign-in card. The
**app icon** is the 12-wave "sunny" shape `#4f378b` with the glyph `#eaddff` (maskable and Apple
icons on `#eaddff`), made by `tools/build-app-icons.mjs`.

## 5. Spacing and gaps

Spacing comes from `gap` on flex and grid containers, never from margins between siblings
(margins are for pulling something to an edge).

| Where                                      | Value                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| Main column padding                        | 24 32 48 px on desktop; 16 16 96 px on a phone (96: above the bottom bar)         |
| Content max width                          | 1340 px                                                                           |
| Between the blocks of a page (`.page`)     | 16 px                                                                             |
| Between cards in a column, between columns | 16 px                                                                             |
| Card padding                               | 20 px 22 px                                                                       |
| Card head (icon, `h2`, actions)            | gap 12 px, 12 px below it                                                         |
| Rows in a card (`.row`)                    | gap 14 px, padding 12 px 6 px, 1 px `--sch` line between rows (none on the first) |
| Settings rows (`.setting`)                 | gap 16 px, padding 14 px 0, 1 px line between                                     |
| Lists of cards (`.card-grid`)              | gap 12 px, `repeat(auto-fill, minmax(min(360px, 100%), 1fr))`                     |
| Tiles (`.tiles`)                           | gap 10 px, `minmax(min(220px, 100%), 1fr)`                                        |
| Buttons side by side                       | gap 8 px                                                                          |
| Connected button group                     | gap 2 px                                                                          |
| Inside a button (icon, label)              | gap 8 px (`.segmented` 6 px)                                                      |
| Chip (icon, label)                         | gap 6 px, padding 4 px 10 px                                                      |
| Switch rows stacked                        | gap 8 px                                                                          |
| Form fields stacked                        | gap 16 px (dialogs)                                                               |
| Empty state                                | gap 12 px, padding 32 px 16 px, text max 420 px                                   |

**Columns**: Settings-like pages use two columns of cards (`.cols` / `.col`, flex, gap 16 px,
cards keep their own height); under **900 px** they become one. A full-width card under
columns of unequal height leaves a hole: put it in a column.

**Breakpoints**: 760 px (phone layout: bottom bar, full-screen sheets), 900 px (one column),
600 px (tabs stack their icon over the label), 380 px (tab labels 11 px).

## 6. Layout and navigation

`components/AppShell.vue`:

- **Wide screens**: a **navigation rail** 96 px wide, sticky, full height, 1 px `--sch` line on its
  right. The app mark (48 px) at the top links home. Each section: a 56 × 32 pill holding the icon
  (22 px), the label under it (12 px). The current section: pill in `--secc`, **icon filled**,
  label `--on-surface` weight 600.
- **Phone (≤ 760 px)**: a **bottom bar** 64 px + the safe area, `--sc`, fixed. **At most four
  sections** in it (`mobile: true`), shared between both sides.
- **The hub**: only when there are more sections than fit (`mobile: false` ones), a large M3
  **cookie** (64 px, `--pc`, raised 26 px above the bar, drop shadow) sits in the middle. Tapped,
  it turns 90° and its `+` turns 45°, a scrim (`rgb(0 0 0 / .45)`) covers the page, and the other
  sections fan out on an arc from 140° to 40°, radius 130 px, 40 ms apart, on a spring
  (`cubic-bezier(0.34, 1.56, 0.64, 1)`). With four sections or fewer there is **no hub**.
- **Top bar**: the **brand** (the app's name in capitals, 30 px / 22 px, letter-spacing 0.14em),
  then the **offline icon** when offline: a red (`--error`) filled `cloud_off`, 22 px, never a
  pill or a banner. On a phone an "Install app" tonal button appears when the browser offers it.
- **Badges** on a nav pill: M3 large badge, 16 px high, `--error`, top end of the icon, 99+ max.
- **Pages** start with `.page-title`: the `h1` and, on the same line, a short muted description
  or count ("3 left of 5"). Actions of the whole page go at the end of that line (filled for the
  main one).
- **Sign-in** (`LoginView`): one centered card (max 420 px), the mark (72 px), the brand, one
  large filled button "Sign in with BlackLight". Refusals come back as a red notice.
- **App lock** (`AppLockScreen`): replaces everything (nothing of the app is rendered behind it).
- A section is current on its own path and the paths under it (`/items/3` belongs to `/items`).

## 7. Motion

Respect `prefers-reduced-motion`: a global rule in `styles.css` brings every animation and
transition to 0.01 ms, `lib/motion.ts` runs springs at duration 0, loaders stay on their first
shape. Nothing may rely on an animation finishing to work.

**Curves** (`styles.css`):

| Token            | Value                                        | Use                                                                                   |
| ---------------- | -------------------------------------------- | ------------------------------------------------------------------------------------- |
| `--ease`         | `cubic-bezier(0.2, 0, 0, 1)`                 | M3 standard: state changes, color, things that move within the screen                 |
| `--ease-decel`   | `cubic-bezier(0.05, 0.7, 0.1, 1)`            | M3 emphasized decelerate: things that **arrive** (pages, rows, sheets, folds opening) |
| spring overshoot | `cubic-bezier(0.34, 1.56, 0.64, 1)` (or 1.4) | Playful shape changes: hub, fan, switch thumb, lifted tiles                           |
| accelerate       | `cubic-bezier(0.3, 0, 0.8, 0.15)`            | Things that **leave for good** (a pill shrinking away)                                |

**Springs** (`lib/motion.ts`, M3 Expressive scheme, turned into CSS `linear()` easings with the
real settle time; use `animate(el, keyframes, 'defaultSpatial')`):

| Spring           | Stiffness / damping | Settles in | Use                                                               |
| ---------------- | ------------------- | ---------- | ----------------------------------------------------------------- |
| `fastSpatial`    | 800 / 0.6           | ~360 ms    | Small moves with bounce: an item settling, an icon popping in     |
| `defaultSpatial` | 380 / 0.8           | ~430 ms    | Panels and pages moving, cards sliding                            |
| `slowSpatial`    | 200 / 0.8           | ~600 ms    | Large moves across the screen                                     |
| `fastEffects`    | 3800 / 1            | ~150 ms    | Quick fades                                                       |
| `defaultEffects` | 1600 / 1            | ~230 ms    | Fades, color                                                      |
| `slowEffects`    | 800 / 1             | ~300 ms    | Glides with no overshoot: rows of pills sliding into place (FLIP) |

Spatial springs may overshoot a little; effects springs never do. A layout change that moves
several things (pills, tiles) animates them **from where they were** (FLIP: measure, change,
animate the difference), never by transitioning width or padding (the row reflows every frame
and jitters).

**Durations in the code**:

| What                                      | Motion                                                                                                                                                           |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page change (`App.vue`)                   | leave: fade + 6 px up, 120 ms `--ease`; enter: fade 200 ms + rise 10 px 260 ms `--ease-decel`; the scroll waits for the old page to be gone (`lib/pageLeave.ts`) |
| Something arriving (`.rise-in`)           | fade + 8 px rise, 320 ms `--ease-decel`, once (a re-sort doesn't replay it)                                                                                      |
| Folding open / shut (`lib/collapse.ts`)   | height + fade + 6 px, `240 ms + 0.4 ms per px`, at most 520 ms, `--ease`; the flex/grid gap before it folds too                                                  |
| `M3Expand`, `M3Reveal`, `CollapsibleCard` | `grid-template-rows` 0fr ↔ 1fr, 300–320 ms `--ease-decel`, fade; clipped only while moving                                                                       |
| Chevron of a disclosure                   | rotate 180°, 250 ms `--ease`                                                                                                                                     |
| State layer                               | opacity 200 ms `--ease`: hover 8 % (mouse only, `@media (hover: hover)`), press 12 %                                                                             |
| Button group choice                       | radius, background, color 200 ms `--ease`                                                                                                                        |
| Tab indicator                             | `scale` 0 → 1 on X, 250 ms `--ease-decel`                                                                                                                        |
| Dialog open                               | fade + scale 0.94 → 1, 300 ms `--ease-decel`; phone sheets rise 40 px, 320 ms                                                                                    |
| Dialog close                              | fade + scale 0.96, 180–200 ms `--ease` (sheets slide 40 px down)                                                                                                 |
| List moves (`TransitionGroup .list-move`) | `transform` 380 ms `--ease` (Vue moves items with transform: transition `transform`, not `translate`)                                                            |
| Shape loader (`ShapeLoader`)              | every 700 ms the next shape and a 140° turn, 650 ms spring; paused off screen                                                                                    |
| Tooltip                                   | fade + 4 px, 150 ms                                                                                                                                              |
| Switch thumb                              | 16 → 24 px and slides, 350 ms `cubic-bezier(0.34, 1.56, 0.64, 1)`                                                                                                |
| Numbers that change (`RollingText`)       | each changed digit rolls out and in (from above when counting down)                                                                                              |

## 8. Scroll

- `html { overflow-x: clip }`: nothing slides past the screen's edge into a sideways scroll.
- `scrollbar-gutter: stable`: the scrollbar's place is always reserved, nothing shifts when it
  appears. Scrollbars are thin and themed (`--outline-v`, 10 px, rounded thumb).
- **Modals lock the page** (`lib/scrollLock.ts`): counted, so nested dialogs unlock only when the
  last one closes. Dialog bodies use `overscroll-behavior: contain`.
- **Sideways rows** (button groups, tabs, `[data-hscroll]`): no scrollbar; the hidden side fades
  over 32 px (`data-fade="l"`, `"r"`, `"l r"`, kept up to date by `lib/hscroll.ts`).
- **Dialogs scroll inside**, 20 px from the top and bottom so the scrollbar never bites the
  rounded corners. A long area inside a dialog: `.dialog-scroll` (the scrollbar sits on the
  dialog's edge). On a phone, large dialogs are full screen and scroll as **one block**: no
  second scroll inside, the actions stay at the bottom, the header sticks.
- A select's menu scrolls **its own list** to the active option, never the page.
- A new page scrolls to the top (or the saved position) only after the old one faded out.
- Swapping content in place (tabs): keep the holder's height until the new content is in
  (`lib/holdHeight.ts`), so the page never gets shorter for a moment and the scroll doesn't snap.
- Dragging (reordering) prevents the page's scroll only while something is held.

## 9. Folding, collapsing, foldables

Content that appears or goes **never pops**. Pick:

| Component                        | For                                                                                                                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `M3Expand`                       | A disclosure: a summary row that opens its content (replaces `<details>`)                                                                                                                              |
| `CollapsibleCard`                | A card whose content folds away; the whole header is the toggle, folded it shows a one-line summary; open/closed remembered per card id (`lib/cardState.ts`); `attention` opens it without remembering |
| `FormSection` in a `SectionList` | One section of a long form: icon, title, one-line summary of what's chosen; fields open below                                                                                                          |
| `M3Reveal :show`                 | Content that stays mounted, shown or hidden (slides and fades)                                                                                                                                         |
| `M3Grow`                         | One element shown with `v-if` that can't stay mounted (its data is null when off)                                                                                                                      |
| `Collapse`                       | Any `v-if` child folding in height, fade, and the gap before it (`lib/collapse.ts`)                                                                                                                    |
| `animateHeight(el, from, to)`    | A list growing or shrinking in place ("Show all")                                                                                                                                                      |

**Half-open foldables** (book posture, `lib/fold.ts`): `useBookPosture()` gives the two screen
segments (Viewport Segments API, Chrome on Android); `splitStyle()` makes the page a grid with
the left pane up to the hinge and the gap over it (`.page.split`, `.pane-l`, `.pane-r`): the
search or the list on the left, the detail on the right, nothing on the hinge. Dialogs open in
the right half.

## 10. Components

| Component                                                           | Use it for                                                                                                             |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `AppShell`                                                          | The frame of every signed-in page (rail / bottom bar / hub / top bar)                                                  |
| `AppMark`                                                           | The app's mark: rail, sign-in, empty states                                                                            |
| `M3Dialog`                                                          | A short task; `sheet` (or `wide`) for a long one, full screen on a phone; `no-close` for confirmations                 |
| `M3FullscreenDialog`                                                | A long form on any screen: Close on the left, title, confirming action on the right; `beforeClose` for a discard check |
| `ConfirmDialog` + `confirmDelete()` / `confirmAction()`             | Before deleting or anything that can't be undone                                                                       |
| `AppSnackbar` + `toast()` / `toastError()`                          | After an action; with an action ("Undo"); `sticky` for progress                                                        |
| `v-tip` (`lib/tooltip.ts`)                                          | The name of an icon-only button (always), a short hint; never the browser's `title`                                    |
| `M3Menu`                                                            | Secondary actions of a card or page (overflow ⋮)                                                                       |
| `M3Select`                                                          | Choosing one of many (replaces `<select>`); `searchable` for long lists                                                |
| `.segmented`                                                        | Choosing one of 2–4 options, all visible                                                                               |
| `SwitchRow` / `M3Switch`                                            | An on/off option (the whole row toggles)                                                                               |
| `AppTabs`                                                           | Sections of a page                                                                                                     |
| `.tf`, `.field`, `.step-tile`                                       | Text input, the page's main search, a counter                                                                          |
| `DurationPicker`, `MinutesChoice`, `CustomChoice`, `DurationDialog` | Durations and amounts: presets plus "Custom"                                                                           |
| `StatTiles`                                                         | A few numbers at a glance, one `hero`                                                                                  |
| `SkeletonBlock`                                                     | A card loading (`rows`, `lines`, `tiles`)                                                                              |
| `ShapeLoader`                                                       | Waiting in place; `small` inside a button, `contained` on a surface                                                    |
| `RollingText`                                                       | A clock or count that changes every second                                                                             |
| `PushControl`                                                       | Settings → Notifications                                                                                               |
| `AppLockScreen`, `AppLockSettings`, `SetPinDialog`                  | PIN and biometric app lock                                                                                             |
| `AccessCard`                                                        | Settings → Access, for admins                                                                                          |

## 11. Feedback

- **Snackbar**: bottom center, 24 px from the bottom (96 px on a phone, above the bar), inverse
  colors (`--on-surface` on `--surface`), error in `--ec`. 4 s, 7 s for an error, until replaced
  when `sticky`. One at a time: the next replaces it.
- **Confirm before deleting**: title "Delete <the thing>?", text saying what goes with it or
  "This can't be undone.", actions Cancel (text) and Delete (filled, `--error`). Never a browser
  `confirm()`.
- **Empty state**: a card with the mark (72 px), a short `h2` ("No items yet"), one sentence on
  what to do, and the action when there is one.
- **Loading**: a skeleton shaped like what comes (keeps the height); a small shape loader in the
  button that was pressed (the button stays, disabled).
- **Errors**: the server's `detail` goes to `toastError()` as is: servers write messages for
  people (see §14).
- **Offline**: the red icon in the top bar; a page showing a saved copy says so in a red note:
  "Saved copy from 5 min ago: changes need a connection."

## 12. Forms

- Filled M3 fields (`.tf`): label above the value in primary, 2 px line under it turning primary
  on focus. Inside a dialog or a section they go one surface step up (`--schh`).
- Group fields under a `.sec-label` (icon 18 px + 13 px label) or in `FormSection`s.
- One option = one `SwitchRow` (whole row toggles, icon 20 px, label and hint).
- A choice among few: `.segmented`; among many: `M3Select`. When the options need a sentence each,
  or don't fit across a phone, use `M3Select` with `hint`s; an option that isn't available stays
  in the list, greyed (`disabled: true`), its hint saying why.
- A rule that can only get stricter: show the forbidden options disabled at 38 % opacity, not
  hidden.
- Validate on the server too; its message is shown as is.

## 13. Icons

Material Symbols **Rounded**, self-hosted subset (`src/assets/fonts`, built by
`tools/build-icons.sh` from the names in `Icon.vue`). Add a name to `Icon.vue`, run the script.
Never draw an icon in code, never an emoji.

- Sizes: 22 px default, 18 px in buttons, 20 px in rows, switch rows and form sections, 16 px in
  chips; 26 px in the fan, 30 px on the hub.
- **Outlined** by default; **filled** for the current section, a chosen state, the app glyph.
- Every icon-only button has an `aria-label` and a `v-tip`.

## 14. Writing

- Sentence case everywhere ("Add an item", not "Add An Item"); the brand alone is in capitals.
- Short and plain, second person, present tense. No "please", no exclamation marks, no jargon.
- Buttons say what they do with a verb ("Save", "Send test", "Refresh all"); confirmations repeat
  the verb ("Delete this item?" → "Delete").
- Messages end with a period; they say what happened and what to do ("Too many requests, wait a
  moment.", "This browser is no longer subscribed. Turn notifications on again.").
- Prefer a colon to a dash to explain ("Saved copy from 5 min ago: changes need a connection.").
- Hints under an option say what it does, in one line.
- Notifications: the app's name and a neutral line by default ("Something changed"); details
  only when the person turned "Show details" on.
- The app's language is the app's (Pogo-utils is in French, with "tu"); code comments are in
  English.

## 15. PWA and offline

- `web/public/sw.js` precaches the page and every build file it loads (scripts, styles, fonts):
  the app opens offline after one visit. Navigation: network first, the cached page offline.
  Hashed build files: cache only. Other static files: network first.
- `OFFLINE_API` lists the API answers worth reading offline (network first, the last copy kept
  with its time). Offline, the copy comes back marked (`x-offline-copy`); `savedCopies` in
  `lib/api.ts` tells the page. Signing out deletes them (`CLEAR_PRIVATE`).
- Updates: the new service worker waits; Settings → App shows "Update now"; nothing reloads by
  surprise.
- Push: `PushControl` subscribes this browser; the server sends with `notifyUser()`; a tap opens
  the notification's page in an open window of the app.
- Install: the browser's prompt is kept and offered by an "Install app" button (phone top bar,
  Settings → App); iOS gets "Share, then Add to Home Screen".

## 16. Inside the Launcher

The Launcher (beedywool-vibecoded/launcher) shows apps in frames, each with its own service
worker. For an app to work inside it:

- **`LAUNCHER_ORIGIN`** on the server: the app then allows that origin in `frame-ancestors`, drops
  `X-Frame-Options: DENY`, and shares the permissions it uses with it (`Permissions-Policy`:
  camera, passkeys, Bluetooth…). Every permission the app uses must be listed with `selfAnd`.
- **Same site**: put the app and the Launcher on subdomains of one domain (`app.example.com`,
  `launcher.example.com`): sign-in cookies then work in the frame. Sign in once with "Open in the
  browser".
- **Theme**: the theme bridge in `lib/theme.ts` (already in the template).
- Don't send `Cross-Origin-Opener-Policy: same-origin` (it breaks popups opened from the frame).
- Notifications are turned on in the app opened directly (a frame can't ask for that permission).

## 17. Accessibility

- Focus is always visible: 3 px `--primary` outline, 2 px offset (`:focus-visible`).
- Touch targets are at least 40 px; no blue tap highlight (the state layer shows the press).
- Roles: a button group is a `radiogroup` of `radio`s with `aria-checked`; a toggle row is a
  `label` around a switch; dialogs are native `<dialog>` (focus trap, Escape).
- Every image has `alt` (empty when decorative); every icon is `aria-hidden`.
- Reduced motion is honored everywhere (§7).
- Colors meet contrast through the M3 roles: never put `--on-sv` text on `--sch`-or-darker at
  small sizes for something essential.
