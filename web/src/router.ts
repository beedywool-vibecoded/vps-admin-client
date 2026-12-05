import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { afterPageLeave } from '@beedywool/kit/lib/pageLeave';
import { pageKey } from '@beedywool/kit/lib/settingsTabs';
import { servers } from './lib/servers';
import { PANEL } from './lib/mode';
import { requireSession } from './lib/panelAuth';

// The first page of each build: the panel signs in to this server (pairing code, then a passkey;
// meta.public: no shell around it), the client pairs a new server (/add).
const entry: RouteRecordRaw = PANEL
    ? {
          path: '/login',
          name: 'login',
          component: () => import('./views/LoginView.vue'),
          meta: { title: 'Sign in', public: true },
      }
    : {
          path: '/add',
          name: 'add',
          component: () => import('./views/AddServerView.vue'),
          meta: { title: 'Add a server' },
      };

// The pages of the current server, the same in both builds.
export const router = createRouter({
    history: createWebHistory(),
    routes: [
        entry,
        { path: '/', name: 'overview', component: () => import('./views/OverviewView.vue') },
        { path: '/apps', name: 'apps', component: () => import('./views/AppsView.vue'), meta: { title: 'Apps' } },
        {
            path: '/apps/new',
            name: 'app-new',
            component: () => import('./views/NewAppView.vue'),
            meta: { title: 'New app' },
        },
        { path: '/apps/:id', name: 'app', component: () => import('./views/AppDetailView.vue'), props: true },
        {
            path: '/assistant/:id?',
            name: 'assistant',
            component: () => import('./views/AssistantView.vue'),
            props: true,
            meta: { title: 'Assistant' },
        },
        {
            path: '/scripts',
            name: 'scripts',
            component: () => import('./views/ScriptsView.vue'),
            meta: { title: 'Scripts' },
        },
        {
            path: '/services',
            name: 'services',
            component: () => import('./views/ServicesView.vue'),
            meta: { title: 'Services' },
        },
        { path: '/proxy', name: 'proxy', component: () => import('./views/ProxyView.vue'), meta: { title: 'Proxy' } },
        {
            path: '/containers',
            name: 'containers',
            component: () => import('./views/ContainersView.vue'),
            meta: { title: 'Containers' },
        },
        {
            path: '/security',
            name: 'security',
            component: () => import('./views/SecurityView.vue'),
            meta: { title: 'Security' },
        },
        {
            path: '/updates',
            name: 'updates',
            component: () => import('./views/UpdatesView.vue'),
            meta: { title: 'Updates' },
        },
        {
            path: '/backups',
            name: 'backups',
            component: () => import('./views/BackupsView.vue'),
            meta: { title: 'Backups' },
        },
        {
            // meta.tabs: one page whatever its tab (/settings/servers), see pageKey
            path: '/settings/:tab?',
            name: 'settings',
            component: () => import('./views/SettingsView.vue'),
            meta: { title: 'Settings', tabs: true },
        },
        {
            path: '/components',
            name: 'components',
            component: () => import('./views/ComponentsView.vue'),
            meta: { title: 'Components' },
        },
        { path: '/:pathMatch(.*)*', redirect: '/' },
    ],
    // A new page: scroll once the old one has faded out, so it never jumps while leaving. Another tab
    // of the same page keeps the scroll (TabPanels glides it).
    scrollBehavior: (to, from, saved) =>
        pageKey(to) === pageKey(from) ? undefined : afterPageLeave().then(() => saved ?? { top: 0 }),
});

// Panel: signed in first. Client: no server yet, everything leads to pairing (settings stay
// reachable for the theme and app lock).
router.beforeEach((to) =>
    PANEL
        ? requireSession(to)
        : !servers.list.length && to.name !== 'add' && to.name !== 'settings'
          ? { name: 'add' }
          : true
);

// The old tabs: ?tab=app was "This app" (the paired servers in the client, the theme in the panel)
router.beforeEach((to) =>
    to.name === 'settings' && to.query.tab === 'app'
        ? { path: PANEL ? '/settings' : '/settings/servers', replace: true }
        : true
);
