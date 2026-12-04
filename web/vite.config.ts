import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { kitPlugin } from '@beedywool/kit/vite';

// One app, two builds (src/lib/mode.ts):
// - client (default mode): the phone PWA in dist/. No proxy: it calls each server's own address,
//   cross-origin, with its device token.
// - panel (`--mode panel`): the panel VPS Admin embeds, in dist-panel/ (vps-admin's
//   tools/build-panel.sh passes its own --outDir). Its dev server sends /api to a local agent
//   (`go run ./cmd/vps-admin serve -config dev.json` listens on 127.0.0.1:7171; VPS_ADMIN_AGENT
//   names another), so the session cookie stays on one origin.
// The kit's plugin serves and copies /sw-kit.js (the service worker's engine) and keeps the kit out
// of dependency pre-bundling.
export default defineConfig(({ mode }) => {
    const panel = mode === 'panel';
    return {
        plugins: [vue(), kitPlugin()],
        resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
        build: { target: 'es2022', outDir: panel ? 'dist-panel' : 'dist' },
        server: panel
            ? { proxy: { '/api': { target: process.env.VPS_ADMIN_AGENT || 'http://127.0.0.1:7171' } } }
            : undefined,
    };
});
