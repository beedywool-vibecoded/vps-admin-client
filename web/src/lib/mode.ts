// Which of the two builds this is (one app, two builds from the same pages):
// - client (`bun run build`): the phone PWA for several paired servers, each with its device token,
//   behind the app lock.
// - panel (`bun run build:panel`): the web panel each VPS Admin agent embeds and serves itself. One
//   server (this origin), a cookie session with the CSRF header, the sign-in page (pairing code, then
//   a passkey). No pairing of other servers, no server switcher, no app lock.
// Vite replaces the comparison with true or false, so the other build's code is dropped.
export const PANEL = import.meta.env.MODE === 'panel';
