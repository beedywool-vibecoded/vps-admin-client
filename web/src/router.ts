import { createRouter, createWebHistory } from 'vue-router';
import { afterPageLeave } from './lib/pageLeave';
import { servers } from './lib/servers';
import { reloadOnStaleChunks } from './lib/staleChunks';

// The panel's pages, for the current server; /add pairs a new one. meta.bare: no shell around it.
export const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/add',
            name: 'add',
            component: () => import('./views/AddServerView.vue'),
            meta: { title: 'Add a server' },
        },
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
            path: '/settings',
            name: 'settings',
            component: () => import('./views/SettingsView.vue'),
            meta: { title: 'Settings' },
        },
        {
            path: '/components',
            name: 'components',
            component: () => import('./views/ComponentsView.vue'),
            meta: { title: 'Components' },
        },
        { path: '/:pathMatch(.*)*', redirect: '/' },
    ],
    // A new page: scroll once the old one has faded out, so it never jumps while leaving
    scrollBehavior: (to, from, saved) =>
        to.path === from.path ? undefined : afterPageLeave().then(() => saved ?? { top: 0 }),
});

// No server yet: everything leads to pairing (settings stay reachable for the theme and app lock)
router.beforeEach((to) =>
    !servers.list.length && to.name !== 'add' && to.name !== 'settings' ? { name: 'add' } : true
);

reloadOnStaleChunks(router);
