import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoursLabel, minutesLabel } from './duration.ts';

test('durations read to the second', () => {
    assert.equal(minutesLabel(90), '1h 30m');
    assert.equal(minutesLabel(90.25), '1h 30m 15s');
    assert.equal(minutesLabel(0.5), '30s');
    assert.equal(minutesLabel(0), '0m');
    assert.equal(minutesLabel(1440 + 1 / 60), '1d 1s');
    assert.equal(hoursLabel(48), '2d');
    assert.equal(hoursLabel(1.5), '1h 30m');
});
