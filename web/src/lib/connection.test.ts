// The two builds talk to their server differently: a bearer token to another origin (client), the
// session cookie with the CSRF header on this origin (panel). Nothing of one may leak into the other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connection, CSRF_HEADER } from './connection.ts';

const server = { url: 'https://admin.example.com', token: 'vpsa_secret' };

test('client: the server origin, its bearer token, never a cookie', () => {
    for (const method of ['GET', 'POST', 'DELETE']) {
        const c = connection(false, server, '/api/system', method);
        assert.equal(c.url, 'https://admin.example.com/api/system');
        assert.deepEqual(c.headers, { Authorization: 'Bearer vpsa_secret' });
        assert.equal(c.credentials, 'omit');
    }
});

test('panel: this origin and the session cookie, no token', () => {
    const c = connection(true, { url: '', token: '' }, '/api/system');
    assert.equal(c.url, '/api/system');
    assert.equal(c.credentials, 'same-origin');
    assert.equal(c.headers.Authorization, undefined);
});

test('panel: every change carries the CSRF header, reads do not', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'post'])
        assert.equal(connection(true, { url: '', token: '' }, '/api/x', method).headers[CSRF_HEADER], '1');
    for (const method of ['GET', 'HEAD'])
        assert.deepEqual(connection(true, { url: '', token: '' }, '/api/x', method).headers, {});
});
