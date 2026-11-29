/* Pure helpers: dates, durations, totals. No DOM, so they can be tested in Node. */
(function (root) {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');

  function dateKey(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function startOfDay(key) {
    return parseKey(key).getTime();
  }

  function addDays(key, n) {
    const d = parseKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d.getTime());
  }

  /* Weeks start on Monday. */
  function weekStart(key) {
    const dow = (parseKey(key).getDay() + 6) % 7;
    return addDays(key, -dow);
  }

  /* A span that crosses midnight becomes one span per day, so every entry belongs to exactly one date. */
  function splitAtMidnight(start, end) {
    const out = [];
    if (!(end > start)) return out;
    let s = start;
    while (dateKey(s) !== dateKey(end)) {
      const next = startOfDay(addDays(dateKey(s), 1));
      out.push([s, next]);
      s = next;
    }
    if (end > s) out.push([s, end]);
    return out;
  }

  function entriesForDay(entries, key) {
    return entries
      .filter((e) => dateKey(e.start) === key)
      .sort((a, b) => a.start - b.start);
  }

  function duration(e) {
    return Math.max(0, e.end - e.start);
  }

  function totalMs(entries) {
    return entries.reduce((sum, e) => sum + duration(e), 0);
  }

  function totalsByProject(entries) {
    const map = {};
    for (const e of entries) map[e.projectId] = (map[e.projectId] || 0) + duration(e);
    return map;
  }

  function weekDays(startKey) {
    return Array.from({ length: 7 }, (_, i) => addDays(startKey, i));
  }

  function weekTotals(entries, startKey) {
    return weekDays(startKey).map((key) => {
      const day = entriesForDay(entries, key);
      return { key, byProject: totalsByProject(day), total: totalMs(day) };
    });
  }

  /* Whole minutes, rounded: "1h 25m", "45m", "0m". */
  function formatDuration(ms) {
    const mins = Math.round(ms / 60000);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h && m) return h + 'h ' + m + 'm';
    if (h) return h + 'h';
    return m + 'm';
  }

  function formatClock(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
  }

  function formatTime(ms) {
    const d = new Date(ms);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* "HH:MM" on a given date key to epoch ms, or null if the text is not a time. */
  function timeOnDay(key, hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h > 23 || min > 59) return null;
    const d = parseKey(key);
    d.setHours(h, min, 0, 0);
    return d.getTime();
  }

  /* Consecutive days with any time logged, counting back from today (or from yesterday if today is empty). */
  function streak(entries, todayKey) {
    const days = new Set(entries.map((e) => dateKey(e.start)));
    let key = days.has(todayKey) ? todayKey : addDays(todayKey, -1);
    let n = 0;
    while (days.has(key)) {
      n++;
      key = addDays(key, -1);
    }
    return n;
  }

  /* Time on a project timer: banked time plus the current run, if it is running. */
  function timerMs(t, now) {
    if (!t) return 0;
    return (t.accMs || 0) + (t.startedAt ? Math.max(0, now - t.startedAt) : 0);
  }

  function uid() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  const api = {
    dateKey, parseKey, startOfDay, addDays, weekStart, splitAtMidnight, entriesForDay,
    duration, totalMs, totalsByProject, weekDays, weekTotals, formatDuration, formatClock,
    formatTime, timeOnDay, streak, timerMs, uid,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : globalThis);
