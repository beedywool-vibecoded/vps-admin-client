// The text/event-stream parser that replaces EventSource (the device token can't go on one)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEvents } from './stream.ts';

test('named and unnamed events, split anywhere across chunks', () => {
    const got: [string, string][] = [];
    const state = { buf: '' };
    const emit = (n: string, d: string) => got.push([n, d]);
    const text =
        'data: {"cpu":1}\n\nevent: log\ndata: "line one"\n\n: keep-alive\n\nevent: end\ndata: {"a":1}\ndata: {"b":2}\n\n';
    for (let i = 0; i < text.length; i += 5) parseEvents(state, text.slice(i, i + 5), emit);
    assert.deepEqual(got, [
        ['message', '{"cpu":1}'],
        ['log', '"line one"'],
        ['end', '{"a":1}\n{"b":2}'],
    ]);
    assert.equal(state.buf, '');
});

test('CRLF line endings and a field without a space', () => {
    const got: [string, string][] = [];
    parseEvents({ buf: '' }, 'event:status\r\ndata:{"x":true}\r\n\r\n', (n, d) => got.push([n, d]));
    assert.deepEqual(got, [['status', '{"x":true}']]);
});
