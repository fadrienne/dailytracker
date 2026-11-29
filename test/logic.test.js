const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const at = (key, hhmm) => L.timeOnDay(key, hhmm);

test('weeks start on Monday', () => {
  assert.equal(L.weekStart('2026-11-29'), '2026-11-23'); // Sunday
  assert.equal(L.weekStart('2026-11-23'), '2026-11-23'); // Monday
  assert.equal(L.weekStart('2026-11-25'), '2026-11-23');
});

test('addDays crosses month and year ends', () => {
  assert.equal(L.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(L.addDays('2026-03-01', -1), '2026-02-28');
});

test('a span inside one day is not split', () => {
  const s = at('2026-11-29', '09:00');
  const e = at('2026-11-29', '10:30');
  assert.deepEqual(L.splitAtMidnight(s, e), [[s, e]]);
});

test('a span across midnight becomes two entries', () => {
  const s = at('2026-11-29', '23:30');
  const e = at('2026-11-30', '00:45');
  const parts = L.splitAtMidnight(s, e);
  assert.equal(parts.length, 2);
  assert.equal(L.dateKey(parts[0][0]), '2026-11-29');
  assert.equal(L.dateKey(parts[1][0]), '2026-11-30');
  assert.equal(L.totalMs(parts.map(([a, b]) => ({ start: a, end: b }))), e - s);
});

test('a span ending exactly at midnight leaves no empty second entry', () => {
  const s = at('2026-11-29', '22:00');
  const e = at('2026-11-30', '00:00');
  assert.equal(L.splitAtMidnight(s, e).length, 1);
});

test('an end before the start gives nothing', () => {
  const s = at('2026-11-29', '10:00');
  assert.deepEqual(L.splitAtMidnight(s, s - 1000), []);
});

test('totals by project and by week', () => {
  const entries = [
    { projectId: 'a', start: at('2026-11-23', '09:00'), end: at('2026-11-23', '10:00') },
    { projectId: 'b', start: at('2026-11-23', '10:00'), end: at('2026-11-23', '10:30') },
    { projectId: 'a', start: at('2026-11-25', '09:00'), end: at('2026-11-25', '11:00') },
  ];
  const week = L.weekTotals(entries, '2026-11-23');
  assert.equal(week.length, 7);
  assert.equal(week[0].byProject.a, 3600000);
  assert.equal(week[0].byProject.b, 1800000);
  assert.equal(week[2].total, 7200000);
  assert.equal(week[6].total, 0);
});

test('formatting', () => {
  assert.equal(L.formatDuration(85 * 60000), '1h 25m');
  assert.equal(L.formatDuration(120 * 60000), '2h');
  assert.equal(L.formatDuration(20000), '0m');
  assert.equal(L.formatClock(3725000), '01:02:05');
});

test('timeOnDay rejects bad input', () => {
  assert.equal(L.timeOnDay('2026-11-29', '25:00'), null);
  assert.equal(L.timeOnDay('2026-11-29', 'nine'), null);
  assert.notEqual(L.timeOnDay('2026-11-29', '9:05'), null);
});

test('streak counts back from today, or from yesterday if today is empty', () => {
  const day = (k) => ({ projectId: 'a', start: at(k, '09:00'), end: at(k, '10:00') });
  const entries = [day('2026-11-27'), day('2026-11-28'), day('2026-11-29')];
  assert.equal(L.streak(entries, '2026-11-29'), 3);
  assert.equal(L.streak(entries, '2026-11-30'), 3);
  assert.equal(L.streak(entries, '2026-12-02'), 0);
});

test('timerMs adds banked time to the current run', () => {
  assert.equal(L.timerMs(undefined, 5000), 0);
  assert.equal(L.timerMs({ accMs: 60000, startedAt: null }, 5000), 60000);
  assert.equal(L.timerMs({ accMs: 60000, startedAt: 1000 }, 6000), 65000);
  assert.equal(L.timerMs({ accMs: 0, startedAt: 9000 }, 6000), 0);
});
