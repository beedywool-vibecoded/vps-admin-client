import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { kitPlugin } from '@beedywool/kit/vite';

// No proxy: the client calls each server's own address, cross-origin, with its device token. The
// kit's plugin serves and copies /sw-kit.js (the service worker's engine) and keeps the kit out of
// dependency pre-bundling.
export default defineConfig({
    plugins: [vue(), kitPlugin()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: { target: 'es2022' },
});
