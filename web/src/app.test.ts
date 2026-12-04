// The app's name and id are written in several places: they must agree, or the service worker's
// caches, the stored servers and the tab title drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP, NAV } from './app.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the service worker carries the app id and name', () => {
    const sw = read('../public/sw.js');
    assert.match(sw, new RegExp(`app: '${APP.id}'`));
    assert.match(sw, new RegExp(`name: '${APP.name}'`));
    assert.match(sw, /importScripts\('\/sw-kit\.js'\)/);
    // The kit's engine declares its own names: sw.js must not declare any at the top level
    assert.doesNotMatch(sw, /^(const|let|var)\s/m);
});

test('the page title and the manifest carry the name', () => {
    assert.match(read('../index.html'), new RegExp(`<title>${APP.name}</title>`));
    assert.equal(JSON.parse(read('../public/manifest.webmanifest')).short_name, APP.name);
});

test('four sections at most in the bottom bar', () => {
    assert.ok(NAV.filter((n) => n.mobile !== false).length <= 4);
});
