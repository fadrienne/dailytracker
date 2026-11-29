(function () {
  'use strict';
  const L = window.Logic;
  const D = window.Doodles;

  /* ---------- storage ---------- */
  const store = window.tidepoolStore || {
    async load() {
      try { return JSON.parse(localStorage.getItem('tidepool') || 'null'); } catch (e) { return null; }
    },
    async save(s) {
      try { localStorage.setItem('tidepool', JSON.stringify(s)); } catch (e) { /* storage blocked */ }
    },
  };

  const blank = () => ({ version: 1, projects: [], entries: [], timers: {}, todos: [] });
  let state = blank();
  const todayKey = () => L.dateKey(Date.now());
  const ui = {
    view: 'today',
    day: todayKey(),
    week: L.weekStart(todayKey()),
    todoDraft: '',
  };

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
  }
  function flush() {
    clearTimeout(saveTimer);
    saveTimer = null;
    return store.save(JSON.parse(JSON.stringify(state)));
  }
  window.addEventListener('beforeunload', () => { if (saveTimer) flush(); });

  /* ---------- helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const project = (id) => state.projects.find((p) => p.id === id);
  const liveProjects = () => state.projects.filter((p) => !p.archived);
  const ghost = { name: 'Removed project', icon: 'bubble', pattern: 7 };
  const proj = (id) => project(id) || ghost;

  function longDate(key) {
    return L.parseKey(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function recentActivities() {
    const seen = new Set();
    const out = [];
    const sorted = [...state.entries].sort((a, b) => b.start - a.start);
    for (const e of sorted) {
      const a = (e.activity || '').trim();
      if (a && !seen.has(a.toLowerCase())) { seen.add(a.toLowerCase()); out.push(a); }
      if (out.length >= 40) break;
    }
    return out;
  }

  /* ---------- views ---------- */
  function heart(filled) {
    return '<svg viewBox="0 0 48 48" fill="' + (filled ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 41C8 30 6 18 13 13c5-3 9 0 11 4 2-4 6-7 11-4 7 5 5 17-11 28z"/></svg>';
  }

  function barRow(p, ms, max) {
    const pct = max ? Math.max(3, (ms / max) * 100) : 0;
    return '<div class="bar-row"><div class="meta"><span>' + D.icon(p.icon, 22) + '<span>' + esc(p.name) + '</span></span><b>' + L.formatDuration(ms) + '</b></div>' +
      '<svg class="bar" aria-hidden="true"><rect class="bar-track" x="1" y="1" width="99%" height="16" rx="8"/>' +
      '<rect class="bar-fill" x="1" y="1" width="' + (pct * 0.99).toFixed(1) + '%" height="16" rx="8" fill="url(#pat-' + (p.pattern % D.PATTERN_COUNT) + ')"/></svg></div>';
  }

  const timerOf = (pid) => state.timers[pid] || { accMs: 0, startedAt: null, activity: '' };
  const timerMs = (pid) => L.timerMs(state.timers[pid], Date.now());
  const runningId = () => Object.keys(state.timers).find((id) => state.timers[id] && state.timers[id].startedAt);
  const unlodgedMs = () => Object.keys(state.timers).reduce((sum, id) => sum + timerMs(id), 0);

  function timersCard() {
    const projects = liveProjects();
    if (!projects.length) {
      return '<section class="card wide" aria-label="Timers"><h2>Start tracking</h2><p class="muted lead">Add the projects you work on. Each one gets its own timer to start and stop through the day.</p>' +
        '<button class="btn solid" data-act="add-project">Add a project</button></section>';
    }
    const tiles = projects.map((p) => {
      const t = timerOf(p.id);
      const running = !!t.startedAt;
      const ms = timerMs(p.id);
      return '<div class="tile' + (running ? ' running' : '') + '">' +
        (running ? '<div class="bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' : '') +
        '<div class="tile-head">' + D.icon(p.icon, 26) + '<b>' + esc(p.name) + '</b></div>' +
        '<div class="clock" data-clock="' + p.id + '">' + L.formatClock(ms) + '</div>' +
        '<input class="inline-input tile-note" data-note="' + p.id + '" list="activities" maxlength="120" placeholder="What for (optional)" aria-label="What for, ' + esc(p.name) + '" value="' + esc(t.activity || '') + '">' +
        '<div class="actions">' +
        (running ? '<button class="btn solid" data-act="timer-stop" data-id="' + p.id + '">Stop</button>' : '<button class="btn solid" data-act="timer-start" data-id="' + p.id + '">' + (ms ? 'Resume' : 'Start') + '</button>') +
        '<button class="btn" data-act="timer-lodge" data-id="' + p.id + '"' + (ms < 1000 ? ' disabled' : '') + '>Lodge time</button>' +
        (ms ? '<button class="btn quiet small" data-act="timer-reset" data-id="' + p.id + '">Reset</button>' : '') + '</div></div>';
    }).join('');
    return '<section class="card wide" aria-label="Timers"><div class="card-head"><h2>Timers</h2><span class="muted small">Stop pauses a timer. Lodge time saves it to your log. One timer runs at a time.</span></div>' +
      '<div class="tiles">' + tiles + '</div>' +
      '<datalist id="activities">' + recentActivities().map((a) => '<option value="' + esc(a) + '"></option>').join('') + '</datalist></section>';
  }

  function entryItem(e) {
    const p = proj(e.projectId);
    return '<li><button class="entry" data-act="edit-entry" data-id="' + e.id + '">' +
      '<span class="time">' + (e.lodged ? 'Lodged ' + L.formatTime(e.end) : L.formatTime(e.start) + ' to ' + L.formatTime(e.end)) + '</span>' +
      '<span class="who">' + D.icon(p.icon, 28) + '<span class="name">' + esc(p.name) + (e.activity ? '<span>' + esc(e.activity) + '</span>' : '') + '</span></span>' +
      '<span class="dur">' + L.formatDuration(L.duration(e)) + '</span></button></li>';
  }

  function viewToday() {
    const key = ui.day;
    const isToday = key === todayKey();
    const entries = L.entriesForDay(state.entries, key);
    const total = L.totalMs(entries);
    const byProject = L.totalsByProject(entries);
    const ids = Object.keys(byProject).sort((a, b) => byProject[b] - byProject[a]);
    const max = ids.length ? byProject[ids[0]] : 0;
    const todos = state.todos.filter((t) => t.date === key);
    const open = todos.filter((t) => !t.done).length;
    const streak = L.streak(state.entries, todayKey());

    const head = '<div class="day-head">' +
      '<button class="btn icon-btn" data-act="day-prev" aria-label="Previous day">&lsaquo;</button>' +
      '<h1 class="day-title">' + esc(isToday ? 'Today, ' + longDate(key) : longDate(key)) + '</h1>' +
      '<button class="btn icon-btn" data-act="day-next" aria-label="Next day">&rsaquo;</button>' +
      (isToday ? '' : '<button class="btn small" data-act="day-today">Back to today</button>') +
      '<p class="day-sub"><span>' + (total ? L.formatDuration(total) + ' lodged across ' + ids.length + (ids.length === 1 ? ' project' : ' projects') : 'Nothing lodged yet') + '</span>' +
      (unlodgedMs() >= 30000 ? '<span>' + L.formatDuration(unlodgedMs()) + ' on timers, not lodged yet</span>' : '') +
      (streak ? '<span>' + D.icon('heart', 20) + streak + (streak === 1 ? ' day' : ' days') + ' in a row</span>' : '') + '</p></div>';

    const list = entries.length
      ? '<ul class="entries">' + entries.map(entryItem).join('') + '</ul>'
      : '<p class="empty">Nothing lodged for this day. ' + (isToday ? 'Start a timer above and lodge it, or add time you already spent.' : 'Add time you spent on this day.') + '</p>';

    const todoList = todos.length
      ? '<ul class="todos">' + todos.map((t) =>
        '<li class="todo' + (t.done ? ' done' : '') + '"><button class="check" data-act="toggle-todo" data-id="' + t.id + '" role="checkbox" aria-checked="' + t.done + '" aria-label="' + esc(t.text) + '">' + heart(t.done) + '</button>' +
        '<span class="txt">' + esc(t.text) + '</span><button class="x" data-act="del-todo" data-id="' + t.id + '" aria-label="Remove ' + esc(t.text) + '">&times;</button></li>').join('') + '</ul>'
      : '';

    return head + '<div class="grid">' + timersCard() +
      '<section class="card"><div class="card-head"><h2>Logged time</h2><button class="btn small" data-act="add-entry">Add time</button></div>' + list + '</section>' +
      '<section class="card"><div class="card-head"><h2>Plan for the day</h2>' + (todos.length ? '<span class="muted small">' + open + ' left</span>' : '') + '</div>' +
      '<div class="add-row"><input class="inline-input" id="todo-input" maxlength="140" placeholder="One thing to get done" aria-label="New task" value="' + esc(ui.todoDraft) + '"><button class="btn small" data-act="add-todo">Add</button></div>' + todoList + '</section>' +
      '<section class="card wide"><h2>By project</h2>' + (ids.length ? '<div class="bars cols">' + ids.map((id) => barRow(proj(id), byProject[id], max)).join('') + '</div>' : '<p class="empty">Time you log shows up here, split by project.</p>') + '</section>' +
      '</div>';
  }

  function weekChart(days, projectsOrder) {
    const W = 640, H = 300, left = 46, right = 10, top = 22, bottom = 40;
    const plotW = W - left - right, plotH = H - top - bottom;
    const maxMs = Math.max(0, ...days.map((d) => d.total));
    const maxH = Math.max(1, Math.ceil(maxMs / 3600000));
    const step = maxH <= 4 ? 1 : maxH <= 8 ? 2 : Math.ceil(maxH / 4);
    const top_h = Math.ceil(maxH / step) * step;
    const y = (h) => top + plotH - (h / top_h) * plotH;
    let g = '';
    for (let h = 0; h <= top_h; h += step) {
      g += '<text x="' + (left - 10) + '" y="' + (y(h) + 5) + '" text-anchor="end">' + h + 'h</text>';
      if (h > 0) g += '<line class="grid-line" x1="' + left + '" x2="' + (W - right) + '" y1="' + y(h) + '" y2="' + y(h) + '"/>';
    }
    const colW = plotW / 7;
    const barW = Math.min(52, colW - 16);
    const tk = todayKey();
    days.forEach((d, i) => {
      const cx = left + colW * i + colW / 2;
      let acc = 0;
      const order = projectsOrder.filter((p) => d.byProject[p.id]).concat(Object.keys(d.byProject).filter((id) => !project(id)).map((id) => ({ id, pattern: 7 })));
      order.forEach((p) => {
        const h = d.byProject[p.id] / 3600000;
        const y1 = y(acc + h), y0 = y(acc);
        g += '<rect class="seg" x="' + (cx - barW / 2) + '" y="' + y1 + '" width="' + barW + '" height="' + Math.max(1, y0 - y1) + '" rx="3" fill="url(#pat-' + (p.pattern % D.PATTERN_COUNT) + ')"><title>' + esc(proj(p.id).name) + ' ' + L.formatDuration(d.byProject[p.id]) + '</title></rect>';
        acc += h;
      });
      if (d.total) g += '<text x="' + cx + '" y="' + (y(acc) - 7) + '" text-anchor="middle">' + L.formatDuration(d.total) + '</text>';
      const dt = L.parseKey(d.key);
      g += '<g class="' + (d.key === tk ? 'today' : '') + '"><text x="' + cx + '" y="' + (H - 18) + '" text-anchor="middle">' + dt.toLocaleDateString(undefined, { weekday: 'short' }) + '</text>' +
        '<text x="' + cx + '" y="' + (H - 2) + '" text-anchor="middle">' + dt.getDate() + '</text></g>';
    });
    g += '<line class="axis" x1="' + left + '" x2="' + (W - right) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Hours logged each day this week">' + g + '</svg>';
  }

  function viewWeek() {
    const start = ui.week;
    const days = L.weekTotals(state.entries, start);
    const weekEntries = state.entries.filter((e) => days.some((d) => d.key === L.dateKey(e.start)));
    const total = L.totalMs(weekEntries);
    const byProject = L.totalsByProject(weekEntries);
    const order = state.projects.filter((p) => !p.archived || byProject[p.id]);
    const label = L.parseKey(start).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' to ' +
      L.parseKey(L.addDays(start, 6)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    const isThis = start === L.weekStart(todayKey());
    const active = days.filter((d) => d.total).length;

    const legend = order.filter((p) => byProject[p.id] || p.goalH)
      .sort((a, b) => (byProject[b.id] || 0) - (byProject[a.id] || 0))
      .map((p) => {
        const ms = byProject[p.id] || 0;
        const goal = p.goalH ? p.goalH * 3600000 : 0;
        return '<li><div class="meta"><span>' + D.icon(p.icon, 22) + '<span>' + esc(p.name) + '</span></span><b>' + L.formatDuration(ms) + (goal ? ' <span class="muted small plain">of ' + L.formatDuration(goal) + '</span>' : '') + '</b></div>' +
          '<svg class="bar" aria-hidden="true" width="100%" height="18"><rect class="bar-track" x="1" y="1" width="99%" height="16" rx="8"/>' +
          '<rect class="bar-fill" x="1" y="1" width="' + (Math.min(1, ms / (goal || Math.max(...Object.values(byProject), 1))) * 99).toFixed(1) + '%" height="16" rx="8" fill="url(#pat-' + (p.pattern % D.PATTERN_COUNT) + ')"/></svg></li>';
      }).join('');

    const acts = {};
    weekEntries.forEach((e) => {
      const a = (e.activity || '').trim();
      if (!a) return;
      const k = a.toLowerCase();
      acts[k] = acts[k] || { name: a, ms: 0 };
      acts[k].ms += L.duration(e);
    });
    const topActs = Object.values(acts).sort((a, b) => b.ms - a.ms).slice(0, 6);

    return '<div class="day-head"><button class="btn icon-btn" data-act="week-prev" aria-label="Previous week">&lsaquo;</button>' +
      '<h1 class="day-title">' + esc(isThis ? 'This week' : label) + '</h1>' +
      '<button class="btn icon-btn" data-act="week-next" aria-label="Next week">&rsaquo;</button>' +
      (isThis ? '' : '<button class="btn small" data-act="week-this">Back to this week</button>') +
      '<button class="btn small" data-act="copy-week">Copy summary</button>' +
      '<p class="day-sub"><span>' + (isThis ? label + ' · ' : '') + (total ? L.formatDuration(total) + ' logged over ' + active + (active === 1 ? ' day' : ' days') : 'Nothing logged this week') + '</span></p></div>' +
      '<div class="grid"><section class="card"><h2>Hours per day</h2>' + weekChart(days, order) +
      (total ? '' : '<p class="empty mt">Time you log on the Today page shows up here.</p>') + '</section>' +
      '<section class="card"><h2>By project</h2>' +
      (legend ? '<ul class="legend">' + legend + '</ul>' : '<p class="empty">No projects with time or a weekly goal yet.</p>') + '</section>' +
      '<section class="card wide"><h2>Most time on</h2>' + (topActs.length ? '<ul class="legend cols">' + topActs.map((a) => '<li><div class="meta"><span>' + esc(a.name) + '</span><b>' + L.formatDuration(a.ms) + '</b></div></li>').join('') + '</ul>' : '<p class="empty">Add an activity name when you log time and the biggest ones show up here.</p>') + '</section>' +
      '<section class="card wide"><h2>Lodged this week</h2>' + lodgedList(days, weekEntries) + '</section>' +
      '</div>';
  }

  function lodgedList(days, weekEntries) {
    if (!weekEntries.length) return '<p class="empty">Time you lodge from the timers shows up here, day by day, so you can check it over before the week ends.</p>';
    return '<div class="days">' + days.filter((d) => d.total).map((d) =>
      '<div class="day-block"><div class="card-head"><h3>' + esc(longDate(d.key)) + '</h3><b class="dur">' + L.formatDuration(d.total) + '</b></div>' +
      '<ul class="entries">' + L.entriesForDay(weekEntries, d.key).map(entryItem).join('') + '</ul></div>').join('') + '</div>';
  }

  function weekSummaryText() {
    const start = ui.week;
    const days = L.weekTotals(state.entries, start);
    const wk = state.entries.filter((e) => days.some((d) => d.key === L.dateKey(e.start)));
    const by = L.totalsByProject(wk);
    const fmt = (k) => L.parseKey(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    const lines = ['Week of ' + fmt(start) + ' to ' + fmt(L.addDays(start, 6)), 'Total: ' + L.formatDuration(L.totalMs(wk)), ''];
    Object.keys(by).sort((a, b) => by[b] - by[a]).forEach((id) => {
      const p = proj(id);
      lines.push(p.name + ': ' + L.formatDuration(by[id]) + (p.goalH ? ' (goal ' + p.goalH + 'h)' : ''));
    });
    lines.push('');
    days.filter((d) => d.total).forEach((d) => lines.push(L.parseKey(d.key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + L.formatDuration(d.total)));
    return lines.join('\n');
  }

  function copyWeek() {
    const text = weekSummaryText();
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* blocked */ }
      ta.remove();
      toast(ok ? 'Summary copied' : 'Could not copy. Select the text yourself.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('Summary copied'), fallback);
    else fallback();
  }

  function projRow(p) {
    const used = state.entries.some((e) => e.projectId === p.id);
    const goal = p.goalH ? 'Weekly goal ' + p.goalH + 'h' : 'No weekly goal';
    return '<li class="proj' + (p.archived ? ' archived' : '') + '">' + D.icon(p.icon, 34) +
      '<span class="nm">' + esc(p.name) + '<span>' + goal + '</span></span>' +
      '<span class="acts">' + D.swatch(p.pattern, 40, 22) +
      '<button class="btn small" data-act="edit-project" data-id="' + p.id + '">Edit</button>' +
      (p.archived ? '<button class="btn small" data-act="restore-project" data-id="' + p.id + '">Restore</button>' : '<button class="btn small" data-act="archive-project" data-id="' + p.id + '">Archive</button>') +
      (!used ? '<button class="btn small" data-act="delete-project" data-id="' + p.id + '">Delete</button>' : '') + '</span></li>';
  }

  function viewProjects() {
    const live = liveProjects();
    const archived = state.projects.filter((p) => p.archived);
    return '<div class="day-head"><h1 class="day-title">Projects</h1><button class="btn solid" data-act="add-project">Add a project</button></div>' +
      '<div class="grid"><section class="card"><h2>Your projects</h2>' +
      (live.length ? '<ul class="proj-list">' + live.map(projRow).join('') + '</ul>' : '<p class="empty">No projects yet. Add one for each thing you spend regular time on. Each gets a picture and a pattern, so charts stay readable in black and white.</p>') + '</section>' +
      '<section class="card"><h2>Your data</h2>' +
      '<p class="muted small mb">' + (window.tidepoolStore ? 'Saved on this computer in your app data folder.' : 'Saved in this browser only. The desktop app saves to a file instead.') + ' Export a backup whenever you like.</p>' +
      '<div class="form-actions start"><button class="btn small" data-act="export">Export backup</button><button class="btn small" data-act="import">Import backup</button></div>' +
      '<input type="file" id="import-file" accept="application/json,.json" hidden></section>' +
      (archived.length ? '<section class="card wide"><h2>Archived</h2><p class="muted small mb">Hidden from the timer. Their logged time stays in your history.</p><ul class="proj-list">' + archived.map(projRow).join('') + '</ul></section>' : '') +
      '</div>';
  }

  function render() {
    const tabs = [['today', 'Today'], ['week', 'Week'], ['projects', 'Projects']];
    $('#app').innerHTML = '<div class="shell">' +
      '<header class="top"><div class="brand">' + D.icon('fish', 40) + 'Tidepool</div>' +
      '<nav class="tabs" aria-label="Sections">' + tabs.map(([v, t]) => '<button class="tab" data-act="tab" data-view="' + v + '"' + (ui.view === v ? ' aria-current="page"' : '') + '>' + t + '</button>').join('') + '</nav>' +
      D.scatter() + '</header>' +
      (ui.view === 'week' ? viewWeek() : ui.view === 'projects' ? viewProjects() : viewToday()) +
      '</div><div class="weed left">' + D.weed() + '</div><div class="weed right">' + D.weed() + '</div>';
    updateTitle();
  }

  function updateTitle() {
    const id = runningId();
    document.title = id ? L.formatClock(timerMs(id)) + ' · ' + proj(id).name + ' · Tidepool' : 'Tidepool';
  }

  /* ---------- dialogs ---------- */
  const dlg = () => $('#dialog');
  function openDialog(html) {
    dlg().innerHTML = html;
    if (!dlg().open) dlg().showModal();
    const first = dlg().querySelector('input:not([type=radio]), select, textarea');
    if (first) first.focus();
  }
  function closeDialog() { if (dlg().open) dlg().close(); }

  function entryDialog(entry) {
    const projects = state.projects.filter((p) => !p.archived || (entry && p.id === entry.projectId));
    if (!projects.length) { toast('Add a project first'); ui.view = 'projects'; render(); return; }
    const key = entry ? L.dateKey(entry.start) : ui.day;
    const now = Date.now();
    const startDef = entry ? L.formatTime(entry.start) : (key === todayKey() ? L.formatTime(now - 3600000 < L.startOfDay(key) ? L.startOfDay(key) : now - 3600000) : '09:00');
    const endDef = entry ? L.formatTime(entry.end) : (key === todayKey() ? L.formatTime(now) : '10:00');
    openDialog('<form class="form" id="entry-form" data-id="' + (entry ? entry.id : '') + '"><h2>' + (entry ? 'Edit time' : 'Add time') + '</h2>' +
      '<div id="form-err"></div>' +
      '<label class="field">Project<select name="project">' + projects.map((p) => '<option value="' + p.id + '"' + (entry && entry.projectId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></label>' +
      '<label class="field">Activity<input name="activity" list="activities" maxlength="120" value="' + esc(entry ? entry.activity || '' : '') + '"></label>' +
      '<div class="three"><label class="field">Date<input type="date" name="date" value="' + key + '" required></label>' +
      '<label class="field">Start<input type="time" name="start" value="' + startDef + '" required></label>' +
      '<label class="field">End<input type="time" name="end" value="' + endDef + '" required></label></div>' +
      '<datalist id="activities">' + recentActivities().map((a) => '<option value="' + esc(a) + '"></option>').join('') + '</datalist>' +
      '<div class="form-actions">' + (entry ? '<button type="button" class="btn left" data-act="delete-entry" data-id="' + entry.id + '">Delete</button>' : '') +
      '<button type="button" class="btn" data-act="close">Cancel</button><button class="btn solid" type="submit">Save</button></div></form>');
  }

  function projectDialog(p) {
    const n = state.projects.length;
    const icon = p ? p.icon : D.ICON_NAMES[n % D.ICON_NAMES.length];
    const pattern = p ? p.pattern : n % D.PATTERN_COUNT;
    openDialog('<form class="form" id="project-form" data-id="' + (p ? p.id : '') + '"><h2>' + (p ? 'Edit project' : 'Add a project') + '</h2><div id="form-err"></div>' +
      '<label class="field">Name<input name="name" maxlength="60" required value="' + esc(p ? p.name : '') + '" placeholder="Grant application, Lab paper, Admin"></label>' +
      '<fieldset><legend>Picture</legend><div class="pick">' + D.ICON_NAMES.map((nm) => '<label><input type="radio" name="icon" value="' + nm + '"' + (nm === icon ? ' checked' : '') + '><span title="' + nm + '">' + D.icon(nm, 30) + '</span></label>').join('') + '</div></fieldset>' +
      '<fieldset><legend>Pattern in charts</legend><div class="pick patterns">' + Array.from({ length: D.PATTERN_COUNT }, (_, i) => '<label><input type="radio" name="pattern" value="' + i + '"' + (i === pattern ? ' checked' : '') + '><span>' + D.swatch(i, 36, 22) + '</span></label>').join('') + '</div></fieldset>' +
      '<label class="field">Weekly goal in hours (leave empty for none)<input name="goal" type="number" min="0" max="168" step="0.5" value="' + (p && p.goalH ? p.goalH : '') + '"></label>' +
      '<div class="form-actions"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn solid" type="submit">Save</button></div></form>');
  }

  /* ---------- actions ---------- */
  function addEntry(projectId, activity, start, end, lodged) {
    L.splitAtMidnight(start, end).forEach(([s, e]) => state.entries.push({ id: L.uid(), projectId, activity, start: s, end: e, lodged: !!lodged }));
  }

  function ensureTimer(pid) {
    if (!state.timers[pid]) state.timers[pid] = { accMs: 0, startedAt: null, activity: '' };
    return state.timers[pid];
  }

  function pauseTimer(pid, now) {
    const t = state.timers[pid];
    if (t && t.startedAt) { t.accMs += now - t.startedAt; t.startedAt = null; }
  }

  function timerStart(pid) {
    if (!project(pid)) return;
    const now = Date.now();
    Object.keys(state.timers).forEach((id) => pauseTimer(id, now));
    ensureTimer(pid).startedAt = now;
    save(); render();
  }

  function timerStop(pid) { pauseTimer(pid, Date.now()); save(); render(); }

  function timerLodge(pid) {
    const now = Date.now();
    pauseTimer(pid, now);
    const t = ensureTimer(pid);
    if (t.accMs < 15000) { toast('Under 15 seconds, so there is nothing to lodge'); save(); render(); return; }
    addEntry(pid, (t.activity || '').trim(), now - t.accMs, now, true);
    toast('Lodged ' + L.formatDuration(t.accMs) + ' on ' + proj(pid).name);
    delete state.timers[pid];
    ui.day = todayKey();
    save(); render();
  }

  function timerReset(pid) {
    if (timerMs(pid) >= 60000 && !window.confirm('Reset this timer to zero without lodging it?')) return;
    delete state.timers[pid];
    save(); render();
  }

  function submitEntry(form) {
    const f = new FormData(form);
    const err = (m) => { $('#form-err').innerHTML = '<p class="err" role="alert">' + esc(m) + '</p>'; };
    const projectId = f.get('project');
    const date = f.get('date');
    const start = L.timeOnDay(date, f.get('start'));
    const end = L.timeOnDay(date, f.get('end'));
    if (!date || start === null || end === null) return err('Enter a date, a start time and an end time.');
    if (end <= start) return err('The end time must be after the start time.');
    const id = form.dataset.id;
    if (id) state.entries = state.entries.filter((e) => e.id !== id);
    addEntry(projectId, String(f.get('activity') || '').trim(), start, end);
    ui.day = date;
    save(); closeDialog(); render(); toast('Saved');
  }

  function submitProject(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) { $('#form-err').innerHTML = '<p class="err" role="alert">Give the project a name.</p>'; return; }
    const goal = parseFloat(f.get('goal'));
    const data = { name, icon: f.get('icon'), pattern: Number(f.get('pattern')), goalH: goal > 0 ? goal : 0 };
    const id = form.dataset.id;
    if (id) Object.assign(project(id), data);
    else state.projects.push(Object.assign({ id: L.uid(), archived: false }, data));
    save(); closeDialog(); render(); toast('Saved');
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tidepool-backup-' + todayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importData(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.projects) || !Array.isArray(data.entries)) throw new Error('shape');
      if (!window.confirm('Replace everything in Tidepool with this backup? Your current data will be lost unless you exported it.')) return;
      state = Object.assign(blank(), data);
      state.todos = Array.isArray(state.todos) ? state.todos : [];
      delete state.notes;
      delete state.theme; migrate(); save(); render(); toast('Backup restored');
    } catch (e) {
      toast('That file is not a Tidepool backup');
    }
  }

  function addTodo() {
    const input = $('#todo-input');
    const text = (input ? input.value : '').trim();
    if (!text) return;
    state.todos.push({ id: L.uid(), date: ui.day, text, done: false });
    ui.todoDraft = '';
    save(); render();
    const el = $('#todo-input'); if (el) el.focus();
  }

  const actions = {
    tab: (t) => { ui.view = t.dataset.view; render(); },
    'day-prev': () => { ui.day = L.addDays(ui.day, -1); render(); },
    'day-next': () => { ui.day = L.addDays(ui.day, 1); render(); },
    'day-today': () => { ui.day = todayKey(); render(); },
    'week-prev': () => { ui.week = L.addDays(ui.week, -7); render(); },
    'week-next': () => { ui.week = L.addDays(ui.week, 7); render(); },
    'week-this': () => { ui.week = L.weekStart(todayKey()); render(); },
    'timer-start': (t) => timerStart(t.dataset.id),
    'timer-stop': (t) => timerStop(t.dataset.id),
    'timer-lodge': (t) => timerLodge(t.dataset.id),
    'timer-reset': (t) => timerReset(t.dataset.id),
    'copy-week': copyWeek,
    'add-entry': () => entryDialog(null),
    'edit-entry': (t) => entryDialog(state.entries.find((e) => e.id === t.dataset.id)),
    'delete-entry': (t) => { state.entries = state.entries.filter((e) => e.id !== t.dataset.id); save(); closeDialog(); render(); toast('Deleted'); },
    'add-todo': addTodo,
    'toggle-todo': (t) => { const x = state.todos.find((q) => q.id === t.dataset.id); if (x) { x.done = !x.done; save(); render(); } },
    'del-todo': (t) => { state.todos = state.todos.filter((q) => q.id !== t.dataset.id); save(); render(); },
    'add-project': () => projectDialog(null),
    'edit-project': (t) => projectDialog(project(t.dataset.id)),
    'archive-project': (t) => {
      if (timerMs(t.dataset.id) >= 1000) { toast('Lodge or reset this project\'s timer before archiving it'); return; }
      project(t.dataset.id).archived = true; save(); render();
    },
    'restore-project': (t) => { project(t.dataset.id).archived = false; save(); render(); },
    'delete-project': (t) => { delete state.timers[t.dataset.id]; state.projects = state.projects.filter((p) => p.id !== t.dataset.id); save(); render(); },
    export: exportData,
    import: () => $('#import-file').click(),
    close: closeDialog,
  };

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-act]');
    if (t && actions[t.dataset.act]) actions[t.dataset.act](t);
  });
  document.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (ev.target.id === 'entry-form') submitEntry(ev.target);
    else if (ev.target.id === 'project-form') submitProject(ev.target);
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'import-file' && ev.target.files[0]) { importData(ev.target.files[0]); ev.target.value = ''; }
  });
  document.addEventListener('input', (ev) => {
    const id = ev.target.id;
    if (ev.target.dataset.note) { ensureTimer(ev.target.dataset.note).activity = ev.target.value; save(); }
    else if (id === 'todo-input') ui.todoDraft = ev.target.value;
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter') return;
    if (ev.target.id === 'todo-input') { ev.preventDefault(); addTodo(); }
  });

  setInterval(() => {
    if (!runningId()) return;
    document.querySelectorAll('[data-clock]').forEach((c) => { c.textContent = L.formatClock(timerMs(c.dataset.clock)); });
    updateTitle();
  }, 1000);

  /* ---------- start ---------- */
  function migrate() {
    if (!state.timers || typeof state.timers !== 'object') state.timers = {};
    if (state.running) {
      state.timers[state.running.projectId] = { accMs: 0, startedAt: state.running.start, activity: state.running.activity || '' };
      delete state.running;
    }
  }
  store.load().then((saved) => {
    if (saved && Array.isArray(saved.projects) && Array.isArray(saved.entries)) { state = Object.assign(blank(), saved); delete state.notes; delete state.theme; migrate(); }
    render();
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  document.getElementById('patterns-host').innerHTML = D.patternDefs();
})();
