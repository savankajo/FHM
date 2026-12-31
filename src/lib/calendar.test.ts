import assert from 'node:assert/strict';
import test from 'node:test';
import { churchWallTime, eventStart, parseEventTime } from './calendar.ts';

test('a typed event time keeps its clock time and date', () => {
  for (const typed of ['2027-01-29T05:15', '2026-07-04T13:00', '2026-02-10T00:30', '2026-02-10T23:59']) {
    assert.equal(churchWallTime(parseEventTime(typed)!), typed);
  }
});

test('times that already carry a zone are left alone', () => {
  assert.equal(parseEventTime('2026-07-04T20:00:00.000Z')!.toISOString(), '2026-07-04T20:00:00.000Z');
  assert.equal(parseEventTime('2026-07-04T13:00')!.toISOString(), '2026-07-04T20:00:00.000Z');
});

test('missing or broken times are null', () => {
  for (const value of [null, undefined, '', 'soon']) assert.equal(parseEventTime(value), null);
});

test('the typed time wins over an older UTC start column', () => {
  const start = eventStart({ startTime: new Date('2027-01-29T05:15Z'), locations: [{ startTime: '2027-01-29T05:15' }] });
  assert.equal(churchWallTime(start!), '2027-01-29T05:15');
});
