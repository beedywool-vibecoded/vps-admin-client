// The client's service worker: its settings, then the kit's engine (/sw-kit.js, served and copied by
// the kit's Vite plugin; every setting is listed at the top of
// node_modules/@beedywool/kit/web/public/sw-kit.js).
// - The interface is served from the cache: instant start, and it opens offline after one visit.
// - The paired servers live on other origins: their read-only answers listed below (sent with the
//   server's own token) are kept, network first, so the overview and the lists still open offline;
//   a copy served offline carries x-offline-copy and x-saved-at, and the page says so (lib/api.ts,
//   savedCopies). Removing a server or a forgotten PIN deletes them (CLEAR_PRIVATE).
// - Every other request to a server goes to the network. No push: the client has no notifications.
self.KIT_SW = {
    // The same as APP.id in src/app.ts: prefixes the caches (the old worker's names, kept)
    app: 'vpsadmin',
    name: 'VPS Admin',
    routes: [
        (e, url) => {
            const req = e.request;
            const saved = /^\/api\/(system|apps|services|docker\/containers|proxy|scripts|update|backup|alerts)$/;
            if (req.method !== 'GET' || url.origin === location.origin) return false;
            if (!saved.test(url.pathname) || !req.headers.has('authorization')) return false;
            e.respondWith(self.kitNetworkThenSaved(req));
            return true;
        },
    ],
};
importScripts('/sw-kit.js');
