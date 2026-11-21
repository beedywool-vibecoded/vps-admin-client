# Theme sharing

(The same page as in the Launcher's repository.) Apps opened in the launcher can follow the launcher's Material You seed color and light/dark
mode, live. It's on by default: Settings → Apps → **Share my theme with apps**. Turned off, every
app goes back to its own settings at once. An app opened directly (not in the launcher) never
gets a message and keeps its own theme.

## Protocol (version 1)

Messages are plain objects sent with `postMessage`.

| From           | Message                                                                                                | When                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App → launcher | `{ type: 'launcher:hello', v: 1, notifications?: '/settings' }`                                        | Once at start, only when the app is in a frame (`window.parent !== window`). `notifications`: the app's own path where notifications are turned on, for apps that send them |
| Launcher → app | `{ type: 'launcher:theme', v: 1, shared: true, seed: '#386A20', mode: 'system' \| 'light' \| 'dark' }` | In answer to hello, and again whenever the seed, the mode or the setting changes                                                                                            |
| Launcher → app | `{ type: 'launcher:theme', v: 1, shared: false }`                                                      | Sharing turned off: the app uses its own settings                                                                                                                           |

`mode` is the launcher's choice as is: with `system`, the app follows the device like the
launcher does.

## Security

- The launcher answers only its own frames (`event.source` is one of its iframes) and posts to
  the frame's exact origin, never `*`.
- The app accepts only messages whose `event.source` is `window.parent`. Its server only lets the
  launcher frame it (`frame-ancestors`, set by `LAUNCHER_ORIGIN`), so the parent is the launcher.
- The payload is checked: `seed` must be `#rrggbb`, `mode` one of the three values; anything
  else is ignored. A theme is the only thing that can be sent.

## In an app

`web/src/lib/theme.ts` keeps the app's own `seed` and `mode` (saved as before) and adds
`external`, the launcher's theme while it's shared. The palette uses `external` first. Settings →
Appearance shows "Controlled by an external source" and makes the theme controls inert while
`external` is set. Lock, Parcel, Escale, Pogo-utils and this template have it.

## Notifications

Browsers don't let a page inside another site's frame ask for notifications: in the launcher the
app sees them as blocked (`Notification.permission` is `denied`), and a push subscription made
there would belong to the frame's partition. Notifications are per origin, though: once turned on
with the app opened on its own, they reach the device however the app is opened.

- An app that sends notifications adds `notifications: '<path>'` to its hello (a path of its own,
  like `/settings`). The launcher remembers it per app and lists those apps in Settings,
  Notifications, each with a Turn on button that opens `<app origin><path>` in its own tab.
- In a frame, the app's notifications control doesn't show "blocked": it says to turn them on in
  the app opened on its own, with a Turn on link to the same page (`target="_blank"`).
