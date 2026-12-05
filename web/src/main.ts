import { createApp, watch } from 'vue';
import { kit } from '@beedywool/kit';
import '@beedywool/kit/styles.css';
import './styles.css';
import { toast } from '@beedywool/kit/lib/ui';
import App from './App.vue';
import { router } from './router';
import { APP, MARK, THEME } from './app';
import { ICONS } from './icons';
import { setUnauthorizedHandler } from './lib/api';
import { current } from './lib/servers';
import { PANEL } from './lib/mode';
import { toLogin } from './lib/panelAuth';

// A 401. Panel: the session ended, back to the sign-in page. Client: a server that no longer knows
// this phone's token (removed in its devices, or reinstalled).
let warned = '';
setUnauthorizedHandler((s) => {
    if (PANEL) return toLogin(router);
    if (warned === s.id) return;
    warned = s.id;
    toast(`${s.name} no longer knows this phone. Remove it in Settings, then pair it again.`, true, {
        label: 'Settings',
        run: () => void router.push('/settings/servers'),
    });
});

// The kit's install: the identity and mark, the panel's icons, then the theme (the first paint
// already has the right colors, the Launcher's in its frame), the PWA, tooltips and scrolling rows.
// The app lock guards the client's saved servers and tokens; the panel has a passkey sign-in instead.
// Both builds keep their own API client (lib/api.ts), so the kit's `api` isn't configured.
const app = createApp(App)
    .use(router)
    .use(kit, { app: APP, mark: MARK, icons: ICONS, router, theme: THEME, lock: !PANEL, settings: { auth: false } });
// The tab names the server too: "Containers · Paris · VPS Admin" (after the kit's title), and again
// once the server has said its name
const title = () => {
    const to = router.currentRoute.value;
    const page = typeof to.meta.title === 'string' ? to.meta.title : '';
    const server = to.meta.public ? '' : current.value?.name;
    document.title = [page, server, APP.name].filter(Boolean).join(' · ');
};
router.afterEach(title);
watch(() => current.value?.name, title);
app.mount('#app');
