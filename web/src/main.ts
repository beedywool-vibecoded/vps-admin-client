import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { APP } from './app';
import { initTheme } from './lib/theme';
import { initPWA } from './lib/pwa';
import { vTip } from './lib/tooltip';
import { initAppLock } from './lib/applock';
import { initHScroll } from './lib/hscroll';
import { setUnauthorizedHandler } from './lib/api';
import { current } from './lib/servers';
import { toast } from './lib/ui';
import './styles.css';

// Theme first: the first paint already has the right colors (and the Launcher's, in its frame)
initTheme();
initPWA();
initAppLock();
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
router.afterEach((to) => {
    const page = typeof to.meta.title === 'string' ? to.meta.title : '';
    document.title = [page, current.value?.name, APP.name].filter(Boolean).join(' · ');
});
createApp(App).use(router).directive('tip', vTip).mount('#app');
initHScroll();
