(() => {
  const C = PlanCore;
  const KEY = 'plan2027';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = d => `${+d.slice(8)}\u00a0${MONTHS[+d.slice(5, 7) - 1]}`;
  const range = e => e.start === e.end ? day(e.start)
    : e.start.slice(0, 7) === e.end.slice(0, 7) ? `${+e.start.slice(8)}–${day(e.end)}` : `${day(e.start)} – ${day(e.end)}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  let state = load();
  let editing = null;      // { id, commit } while the dialog is open
  let toastTimer;

  // How the page looks, kept apart from the plan so it stays out of backups
  const UI = KEY + '-ui';
  const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ui = { view: 'year', theme: null };
  try {
    const saved = JSON.parse(localStorage.getItem(UI)) || {};
    if (['year', 'quarter', 'month'].includes(saved.view)) ui.view = saved.view;
    if (['light', 'dark'].includes(saved.theme)) ui.theme = saved.theme;
  } catch { /* use the defaults */ }
  const now = C.localToday();
  let month = now.startsWith(`${C.YEAR}-`) ? +now.slice(5, 7) - 1 : 0;
  const saveUi = () => { try { localStorage.setItem(UI, JSON.stringify(ui)); } catch { /* storage blocked */ } };

  function load() {
    let text = null;
    try { text = localStorage.getItem(KEY); return text ? C.parseBackup(text) : C.emptyState(); }
    catch (err) {
      // Keep unreadable data rather than letting the next save overwrite it
      try { if (text) localStorage.setItem(KEY + '-unreadable', text); } catch { /* storage blocked */ }
      return C.emptyState();
    }
  }
  function commit(next, message) {
    const before = state;
    state = next;
    const saved = persist();
    render();
    if (!saved) toast('Not saved: storage is blocked. Back up instead.');
    else if (message) toast(message, () => { state = before; persist(); render(); });
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
  }
  function toast(message, undo) {
    clearTimeout(toastTimer);
    const box = $('toast');
    box.textContent = message;
    if (undo) {
      const b = document.createElement('button');
      b.textContent = 'Undo';
      b.onclick = () => { box.textContent = ''; undo(); };
      box.append(b);
    }
    toastTimer = setTimeout(() => { box.textContent = ''; }, 8000);
  }

  const events = () => C.resolve([...SHORTLIST_2027, ...WORLD_2027], state);

  // ---- Views ----
  const onCalendar = (all, today) => all.filter(e =>
    ['going', 'went'].includes(e.status) || (e.status === 'considering' && e.end >= today));
  const kindOf = e => e.status === 'considering' ? 'considering' : 'going';

  // Give each event the first lane where it doesn't collide with another
  function layOut(events, first, last) {
    const lanes = [];
    const bars = events.filter(e => e.start <= last && e.end >= first).map(e => {
      const from = e.start < first ? 1 : C.daysBetween(first, e.start) + 1;
      const to = C.daysBetween(first, e.end > last ? last : e.end) + 1;
      let lane = lanes.findIndex(l => l.at(-1).to < from);
      if (lane < 0) lane = lanes.push([]) - 1;
      const bar = { e, from, to, lane };
      lanes[lane].push(bar);
      return bar;
    });
    return { lanes, bars };
  }

  // One month as weeks, Monday first, with its events and deadlines listed below
  function monthView(m, all, today) {
    const first = `${C.YEAR}-${String(m + 1).padStart(2, '0')}-01`;
    const count = new Date(Date.UTC(C.YEAR, m + 1, 0)).getUTCDate();
    const last = C.addDays(first, count - 1);
    const lead = (new Date(C.toMs(first)).getUTCDay() + 6) % 7;
    const shown = onCalendar(all, today);
    let weeks = '';
    for (let start = C.addDays(first, -lead); start <= last; start = C.addDays(start, 7)) {
      let cells = '';
      for (let i = 0; i < 7; i++) {
        const date = C.addDays(start, i);
        const inside = date >= first && date <= last;
        cells += `<i class="${i > 4 ? 'we' : ''}${date === today ? ' now' : ''}" style="grid-column:${i + 1}">${inside ? +date.slice(8) : ''}</i>`;
      }
      // Clip to the month so a week shared by two months isn't drawn twice
      const end = C.addDays(start, 6);
      const a = start < first ? first : start, z = end > last ? last : end;
      const shift = C.daysBetween(start, a);
      weeks += `<div class="week">${cells}${layOut(shown, a, z).bars.map(b =>
        `<button class="bar ${kindOf(b.e)}" data-do="show" data-id="${esc(b.e.id)}" title="${esc(b.e.name)}"
          aria-label="${esc(b.e.name)}, ${range(b.e)}, ${kindOf(b.e)}" style="grid-column:${b.from + shift} / ${b.to + shift + 1};grid-row:${b.lane + 2}">${esc(b.e.name)}</button>`).join('')}</div>`;
    }
    const list = [
      ...shown.filter(e => e.start <= last && e.end >= first).map(e => ({ e, date: e.start, text: range(e), kind: kindOf(e) })),
      ...all.filter(e => e.status === 'considering' && e.end >= today).map(e => ({ e, date: C.decision(e).date, text: `Decide ${day(C.decision(e).date)}`, kind: 'due' }))
        .filter(x => x.date >= first && x.date <= last)
    ].sort((a, b) => a.date.localeCompare(b.date));
    return `<div class="sheet"><h3>${FULL[m]}</h3>
      <div class="week names" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('')}</div>${weeks}
      <ul>${list.map(x => `<li class="${x.kind}"><button class="link" data-do="show" data-id="${esc(x.e.id)}">${esc(x.e.name)}</button> ${x.text}</li>`).join('')}</ul></div>`;
  }

  function calendar(all, today) {
    const q = Math.floor(month / 3);
    $('step').hidden = ui.view === 'year';
    $('period').textContent = ui.view === 'month' ? FULL[month] : `Q${q + 1}`;
    $('prev').disabled = ui.view === 'month' ? month === 0 : q === 0;
    $('next-period').disabled = ui.view === 'month' ? month === 11 : q === 3;
    for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === ui.view);
    $('calendar').className = `v-${ui.view}`;
    $('calendar').innerHTML = ui.view === 'year' ? yearView(all, today)
      : (ui.view === 'month' ? [month] : [0, 1, 2].map(i => q * 3 + i)).map(m => monthView(m, all, today)).join('');
    if (ui.view === 'year') clearUnderNames();
  }

  function yearView(all, today) {
    const shown = onCalendar(all, today);
    return MONTHS.map((name, m) => {
      const ym = `${C.YEAR}-${String(m + 1).padStart(2, '0')}`;
      const count = new Date(Date.UTC(C.YEAR, m + 1, 0)).getUTCDate();
      let cells = '';
      for (let d = 1; d <= count; d++) {
        const date = `${ym}-${String(d).padStart(2, '0')}`;
        const wd = new Date(C.toMs(date)).getUTCDay();
        cells += `<i class="${wd % 6 ? '' : 'we'}${date === today ? ' now' : ''}" style="grid-column:${d}">${d}</i>`;
      }
      const { lanes, bars } = layOut(shown, `${ym}-01`, `${ym}-${count}`);
      const html = bars.map(b => {
        // Put the name in whichever gap beside the bar is wider
        const row = lanes[b.lane], i = row.indexOf(b);
        const right = (row[i + 1]?.from ?? 32) - b.to - 1;
        const left = i === 0 ? b.from - 1 : 0;
        const onLeft = left > right && right < 14;
        const col = onLeft ? `1 / ${b.from}` : `${b.to + 1} / ${b.to + 1 + right}`;
        const kind = kindOf(b.e);
        const tag = Math.max(left, right) < 3 ? '' :
          `<span class="tag ${onLeft ? 'left' : ''}" aria-hidden="true" data-do="show" data-id="${esc(b.e.id)}" style="grid-column:${col};grid-row:${b.lane + 1}">${esc(b.e.name)}</span>`;
        return `<button class="bar ${kind}" data-do="show" data-id="${esc(b.e.id)}" title="${esc(b.e.name)}, ${range(b.e)}"
          aria-label="${esc(b.e.name)}, ${range(b.e)}, ${kind}" style="grid-column:${b.from} / ${b.to + 1};grid-row:${b.lane + 1}"></button>${tag}`;
      }).join('');
      return `<div class="month"><button class="link" data-month="${m}" aria-label="${FULL[m]}">${name}</button><div class="days" style="grid-template-rows:repeat(${Math.max(1, lanes.length)},32px)">${cells}${html}</div></div>`;
    }).join('');
  }

  const btn = (act, id, label, cls = '') =>
    `<button class="${cls}" data-do="${act}" data-id="${esc(id)}">${label}</button>`;
  const anchor = e => `id="e-${esc(e.id)}" tabindex="-1"`;
  const title = e => {
    const url = C.safeUrl(e.url);
    return `<h3>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(e.name)}</a>` : esc(e.name)}</h3>`;
  };
  const meta = e => `<p class="meta">${[range(e), esc(e.place), e.cost ? `€${Number(e.cost).toLocaleString('en')}` : ''].filter(Boolean).join(', ')}</p>`;
  const cautions = (e, all) => {
    const clash = C.overlaps(e, all);
    return (e.confirmed ? '' : '<p class="warn">Dates unconfirmed</p>') +
      (clash.length ? `<p class="warn">Overlaps ${clash.map(o => esc(o.name)).join(', ')}</p>` : '');
  };

  function goingCard(e, all, today) {
    const over = e.end < today;
    return `<article class="item booked" ${anchor(e)}>${title(e)}${meta(e)}
      ${e.reason ? `<p class="why">${esc(e.reason)}</p>` : ''}${cautions(e, all)}
      ${e.note ? `<p class="small">${esc(e.note)}</p>` : ''}
      <div class="actions">${over
        ? btn('went', e.id, 'Went') + btn('skipped', e.id, 'Missed')
        : C.TASKS.map(([t, label]) => `<button data-do="task" data-id="${esc(e.id)}" data-task="${t}" aria-pressed="${!!e.tasks[t]}">${label}${e.tasks[t] ? ' ✓' : ''}</button>`).join('')}
      </div>
      <div class="actions">${btn('edit', e.id, 'Edit', 'quiet')}${over ? '' : `<a class="quiet" href="${esc(C.googleUrl(e))}" target="_blank" rel="noopener">Google Calendar</a>` + btn('unsure', e.id, 'Move back', 'quiet')}</div>
    </article>`;
  }

  function maybeCard(e, all, today) {
    const d = C.decision(e);
    const late = d.date < today;
    return `<article class="item" ${anchor(e)}>${title(e)}${meta(e)}
      ${e.reason ? `<p class="why">${esc(e.reason)}</p>` : ''}${cautions(e, all)}
      <p class="${late ? 'warn' : 'small'}">${late ? 'Was due' : 'Decide by'} ${day(d.date)}${d.why ? `, ${esc(d.why)}` : ''}</p>
      ${e.note ? `<p class="small">${esc(e.note)}</p>` : ''}
      <div class="actions">${btn('commit', e.id, 'Go')}${btn('edit', e.id, 'Edit', 'quiet')}${btn('drop', e.id, 'Drop', 'quiet')}</div>
    </article>`;
  }

  function nextRow(a, today) {
    const n = C.daysBetween(today, a.date);
    const when = n === 0 ? 'today' : n > 0 ? `in ${plural(n, 'day')}` : `${plural(-n, 'day')} ago`;
    const what = esc(a.event.name);
    const live = a.kind === 'event' && n < 0;
    const detail = a.kind === 'decide' ? `Decide ${when}` : a.kind === 'review' ? 'Went or missed?' : live ? 'Now' : when;
    return `<li><button data-do="show" data-id="${esc(a.id)}"><b>${day(a.date)}</b><div>${what}<span class="${n < 0 && !live ? 'late' : ''}">${detail}</span></div></button></li>`;
  }

  // Hide day numbers that an event name would otherwise cut in half
  function clearUnderNames() {
    for (const days of document.querySelectorAll('.days')) {
      const names = [...days.querySelectorAll('.tag')].map(t => t.getBoundingClientRect());
      const row = days.getBoundingClientRect().top + 32;
      for (const n of days.querySelectorAll('i')) {
        const r = n.getBoundingClientRect();
        n.classList.toggle('under', names.some(t => t.top < row && t.left < r.right - 6 && t.right > r.left + 6));
      }
    }
  }

  function render() {
    const today = C.localToday();
    const all = events();
    const by = s => all.filter(e => e.status === s);
    const going = by('going'), used = C.placesUsed(all), free = Math.max(0, state.limit - used);
    const maybe = by('considering').filter(e => e.end >= today);
    const cost = [...going, ...by('went')].reduce((s, e) => s + (Number(e.cost) || 0), 0);

    $('summary').textContent = `${used} of ${plural(state.limit, 'event')}${cost ? `, €${cost.toLocaleString('en')}` : ''}`;
    // The single most useful thing to do now, so it is visible without scrolling
    const first = C.agenda(all, today)[0];
    $('soonest').innerHTML = first ? `Next: ${btn('show', first.id,
      first.kind === 'decide' ? `${esc(first.event.name)}, decide by ${day(first.date)}`
      : first.kind === 'review' ? `${esc(first.event.name)}, went or missed?` : `${esc(first.event.name)}, ${range(first.event)}`, 'link')}` : '';
    $('backup-state').textContent = backupState();
    calendar(all, today);
    $('limit').innerHTML = Array.from({ length: 12 }, (_, i) => `<option${i + 1 === state.limit ? ' selected' : ''}>${i + 1}</option>`).join('');
    $('going').innerHTML = going.map(e => goingCard(e, all, today)).join('') +
      Array.from({ length: free }, (_, i) => `<p class="open">${i ? '' : `<span class="more">${free} </span>`}Open</p>`).join('');
    $('next').innerHTML = C.agenda(all, today).slice(0, 5).map(a => nextRow(a, today)).join('') ||
      '<li class="empty">Nothing</li>';
    $('maybe').innerHTML = maybe.map(e => maybeCard(e, all, today)).join('') ||
      '<p class="empty">Nothing</p>';

    const world = by('listed').filter(e => e.end >= today);
    $('world-section').hidden = !world.length;
    $('world').innerHTML = world.map(e => `<li><b>${range(e)}</b>
      <div>${title(e)}<p class="meta">${esc(e.place)}</p><p class="small">${esc(e.note)}</p>${cautions(e, all)}</div>
      <button data-do="consider" data-id="${esc(e.id)}" aria-label="Consider ${esc(e.name)}">Consider</button></li>`).join('');

    const done = [...by('went'), ...by('skipped')].sort((a, b) => a.start.localeCompare(b.start));
    $('done-section').hidden = !done.length;
    $('done').innerHTML = done.map(e => `<article class="item" ${anchor(e)}>${title(e)}
      <p class="meta">${range(e)}, ${e.status === 'went' ? 'went' : 'missed'}</p>
      ${e.reason ? `<p class="small">${esc(e.reason)}</p>` : ''}
      <label class="small" for="v-${esc(e.id)}">Go again?</label>
      <input id="v-${esc(e.id)}" data-verdict="${esc(e.id)}" maxlength="500" value="${esc(e.verdict)}">
      <div class="actions">${btn('reopen', e.id, 'Change', 'quiet')}</div></article>`).join('');

    const dropped = by('dropped');
    $('dropped-section').hidden = !dropped.length;
    $('dropped-section').querySelector('summary').textContent = `${dropped.length} dropped`;
    $('dropped').innerHTML = dropped.map(e => `<div class="item">${title(e)}${meta(e)}<div class="actions">${btn('unsure', e.id, 'Consider')}</div></div>`).join('');
  }

  // ---- Backups ----
  const BACKUP = KEY + '-backup';
  function backupState() {
    let last = null;
    try { last = JSON.parse(localStorage.getItem(BACKUP)); } catch { /* treat as never backed up */ }
    if (!last || !C.isDate(last.date)) return 'No backup yet.';
    return `Backed up ${day(last.date)}${last.plan === JSON.stringify(state) ? '' : ', changed since'}.`;
  }
  function markBackedUp() {
    try { localStorage.setItem(BACKUP, JSON.stringify({ date: C.localToday(), plan: JSON.stringify(state) })); } catch { /* storage blocked */ }
    render();
  }

  // ---- Actions ----
  function show(id) {
    const card = $(`e-${id}`);
    if (!card) return;
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    card.classList.remove('found');
    void card.offsetWidth; // restart the highlight when the same card is picked twice
    card.classList.add('found');
  }
  const isFull = id => C.placesUsed(events().filter(e => e.id !== id)) >= state.limit;
  const fullMessage = () => `Limit reached (${state.limit})`;

  function act(name, id, el) {
    const e = events().find(x => x.id === id);
    if (!e) return;
    const set = (changes, msg) => commit(C.patch(state, id, changes), msg);
    if (name === 'show') return show(id);
    if (name === 'edit') return openEditor(e, false);
    if (name === 'task') {
      set({ tasks: { ...e.tasks, [el.dataset.task]: !e.tasks[el.dataset.task] } });
      return document.querySelector(`[data-do=task][data-id="${CSS.escape(id)}"][data-task=${el.dataset.task}]`)?.focus();
    }
    if (name === 'commit') {
      if (isFull(id)) return toast(fullMessage());
      // A reason is the entry fee: ask for it when it is missing
      if (!e.reason) return openEditor(e, true);
      set({ status: 'going' }, `Going: ${e.name}`);
      return show(id);
    }
    const moves = {
      consider: ['considering', `Considering: ${e.name}`],
      unsure: ['considering', `Considering: ${e.name}`],
      drop: ['dropped', `Dropped: ${e.name}`],
      went: ['went', `Went: ${e.name}`],
      skipped: ['skipped', `Missed: ${e.name}`],
      reopen: ['going', null]
    };
    if (moves[name]) { set({ status: moves[name][0] }, moves[name][1]); (name === 'consider' ? $('world-h') : $('maybe-h')).focus({ preventScroll: true }); }
  }

  function openEditor(e, committing) {
    editing = { id: e?.id, committing };
    $('form').reset();
    showError(null);
    if (e) for (const f of C.FIELDS) $('form').elements[f].value = e[f] ?? '';
    $('f-end').min = e?.start || `${C.YEAR}-01-01`;
    $('editor-h').textContent = committing ? e.name : e ? 'Edit' : 'Add';
    $('save').textContent = committing ? 'Go' : 'Save';
    $('editor').showModal();
    (committing ? $('f-reason') : $('f-name')).focus();
  }
  function showError(err) {
    $('error').textContent = err ? err[1] : '';
    for (const f of C.FIELDS) $('form').elements[f].setAttribute('aria-invalid', !!err && err[0] === f);
    if (err) $('form').elements[err[0]].focus();
  }

  $('form').addEventListener('submit', ev => {
    ev.preventDefault();
    const { id, committing } = editing;
    const values = {};
    for (const f of C.FIELDS) values[f] = $('form').elements[f].value.trim();
    const err = C.validate(values) ||
      (committing && !values.reason ? ['reason', 'Add a reason'] : null);
    if (err) return showError(err);

    const current = events().find(e => e.id === id);
    const changes = {};
    for (const f of C.FIELDS) if (values[f] !== (current?.[f] ?? '')) changes[f] = values[f];
    // A date you typed yourself no longer has the shortlist's explanation
    if ('decide' in changes) changes.decideWhy = '';
    if (committing) changes.status = 'going';
    $('editor').close();
    const saved = id || `own-${Date.now().toString(36)}`;
    commit(C.patch(state, saved, changes),
      committing ? `Going: ${values.name}` : id ? 'Saved' : `Added: ${values.name}`);
    show(saved);
  });

  // Most events you add start and end close together: follow the first day
  $('f-start').addEventListener('change', () => {
    const start = $('f-start').value, end = $('f-end');
    end.min = start || `${C.YEAR}-01-01`;
    if (start && (!end.value || end.value < start)) end.value = start;
  });

  function download(name, type, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-do]');
    if (el) act(el.dataset.do, el.dataset.id, el);
  });
  document.addEventListener('change', ev => {
    const id = ev.target.dataset?.verdict;
    if (id) commit(C.patch(state, id, { verdict: ev.target.value }));
  });
  $('add').onclick = () => openEditor(null, false);
  $('cancel').onclick = () => $('editor').close();
  $('limit').onchange = ev => commit({ ...state, limit: +ev.target.value });
  $('ics').onclick = () => {
    const today = C.localToday();
    const live = events().filter(e => e.end >= today && ['going', 'considering'].includes(e.status));
    if (!live.length) return toast('Nothing to export');
    download('2027-plan.ics', 'text/calendar', C.toICS(live));
    toast('Downloaded. Open it to add to your calendar.');
  };
  $('backup').onclick = () => {
    download('2027-plan-backup.json', 'application/json', JSON.stringify(state, null, 2));
    markBackedUp();
    toast('Backed up');
  };
  $('restore').onclick = () => $('file').click();
  $('file').onchange = async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try { commit(C.parseBackup(await file.text()), 'Restored'); markBackedUp(); }
    catch { toast('Not a valid backup'); }
  };
  // ---- Theme and calendar view ----
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const theme = () => ui.theme || (dark.matches ? 'dark' : 'light');
  function applyTheme() {
    if (ui.theme) document.documentElement.dataset.theme = ui.theme;
    $('theme').textContent = theme() === 'dark' ? 'Light' : 'Dark';
    $('theme').setAttribute('aria-label', `Switch to ${theme() === 'dark' ? 'light' : 'dark'} theme`);
  }
  $('theme').onclick = () => { ui.theme = theme() === 'dark' ? 'light' : 'dark'; saveUi(); applyTheme(); };
  dark.addEventListener('change', applyTheme);
  applyTheme();

  const redraw = () => calendar(events(), C.localToday());
  const setView = v => { ui.view = v; saveUi(); redraw(); };
  const step = n => { month = Math.min(11, Math.max(0, month + n * (ui.view === 'month' ? 1 : 3))); redraw(); };
  for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => setView(b.dataset.view);
  $('prev').onclick = () => step(-1);
  $('next-period').onclick = () => step(1);
  $('calendar').addEventListener('click', ev => {
    const m = ev.target.closest('[data-month]');
    if (!m) return;
    month = +m.dataset.month;
    setView('month');
    document.querySelector('[data-view=month]').focus({ preventScroll: true });
  });

  // Keep two open tabs in step
  addEventListener('storage', ev => { if (ev.key === KEY) { state = load(); render(); } });

  render();
  new ResizeObserver(clearUnderNames).observe($('calendar'));
  document.fonts?.ready.then(clearUnderNames);
})();
