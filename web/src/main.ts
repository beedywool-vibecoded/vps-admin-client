import { createApp } from 'vue';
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

// A server that no longer knows this phone's token (removed in its devices, or reinstalled)
let warned = '';
setUnauthorizedHandler((s) => {
    if (warned === s.id) return;
    warned = s.id;
    toast(`${s.name} no longer knows this phone. Remove it in Settings, then pair it again.`, true, {
        label: 'Settings',
        run: () => void router.push('/settings?tab=app'),
    });
});

// The kit's install: the identity and mark, the panel's icons, then the theme (the first paint
// already has the right colors, the Launcher's in its frame), the PWA, the app lock, tooltips and
// scrolling rows. The client keeps its own API client (lib/api.ts: one bearer token per server), so
// the kit's `api` isn't configured.
const app = createApp(App)
    .use(router)
    .use(kit, { app: APP, mark: MARK, icons: ICONS, router, theme: THEME, lock: true });
// The tab names the current server too: "Containers · Paris · VPS Admin" (after the kit's title)
router.afterEach((to) => {
    const page = typeof to.meta.title === 'string' ? to.meta.title : '';
    document.title = [page, current.value?.name, APP.name].filter(Boolean).join(' · ');
});
app.mount('#app');
