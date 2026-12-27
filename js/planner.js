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
    if (!saved) toast('This browser is blocking storage, so changes will be lost. Save a backup.');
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
  function yearView(all, today) {
    const shown = all.filter(e => ['going', 'went'].includes(e.status) || (e.status === 'considering' && e.end >= today));
    return MONTHS.map((name, m) => {
      const ym = `${C.YEAR}-${String(m + 1).padStart(2, '0')}`;
      const count = new Date(Date.UTC(C.YEAR, m + 1, 0)).getUTCDate();
      let cells = '';
      for (let d = 1; d <= count; d++) {
        const date = `${ym}-${String(d).padStart(2, '0')}`;
        const wd = new Date(C.toMs(date)).getUTCDay();
        cells += `<i class="${wd % 6 ? '' : 'we'}${date === today ? ' now' : ''}" style="grid-column:${d}">${d}</i>`;
      }
      const lanes = [];
      const bars = shown.filter(e => e.start <= `${ym}-${count}` && e.end >= `${ym}-01`).map(e => {
        const from = e.start < `${ym}-01` ? 1 : +e.start.slice(8);
        const to = e.end > `${ym}-${count}` ? count : +e.end.slice(8);
        let lane = lanes.findIndex(l => l.at(-1).to < from);
        if (lane < 0) lane = lanes.push([]) - 1;
        const bar = { e, from, to, lane };
        lanes[lane].push(bar);
        return bar;
      });
      const html = bars.map(b => {
        // Put the name in whichever gap beside the bar is wider
        const row = lanes[b.lane], i = row.indexOf(b);
        const right = (row[i + 1]?.from ?? 32) - b.to - 1;
        const left = i === 0 ? b.from - 1 : 0;
        const onLeft = left > right && right < 14;
        const col = onLeft ? `1 / ${b.from}` : `${b.to + 1} / ${b.to + 1 + right}`;
        const kind = b.e.status === 'considering' ? 'considering' : 'going';
        const tag = Math.max(left, right) < 3 ? '' :
          `<span class="tag ${onLeft ? 'left' : ''}" aria-hidden="true" data-do="show" data-id="${esc(b.e.id)}" style="grid-column:${col};grid-row:${b.lane + 1}">${esc(b.e.name)}</span>`;
        return `<button class="bar ${kind}" data-do="show" data-id="${esc(b.e.id)}" title="${esc(b.e.name)}, ${range(b.e)}"
          aria-label="${esc(b.e.name)}, ${range(b.e)}, ${kind}" style="grid-column:${b.from} / ${b.to + 1};grid-row:${b.lane + 1}"></button>${tag}`;
      }).join('');
      return `<div class="month"><b>${name}</b><div class="days" style="grid-template-rows:repeat(${Math.max(1, lanes.length)},32px)">${cells}${html}</div></div>`;
    }).join('');
  }

  const btn = (act, id, label, cls = '') =>
    `<button class="${cls}" data-do="${act}" data-id="${esc(id)}">${label}</button>`;
  const anchor = e => `id="e-${esc(e.id)}" tabindex="-1"`;
  const title = e => {
    const url = C.safeUrl(e.url);
    return `<h3>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(e.name)}</a>` : esc(e.name)}</h3>`;
  };
  const meta = e => `<p class="meta">${[range(e), esc(e.place), e.cost ? `about €${Number(e.cost).toLocaleString('en')}` : ''].filter(Boolean).join(', ')}</p>`;
  const cautions = (e, all) => {
    const clash = C.overlaps(e, all);
    return (e.confirmed ? '' : '<p class="warn">Dates not confirmed by the organiser</p>') +
      (clash.length ? `<p class="warn">Same days as ${clash.map(o => esc(o.name)).join(', ')}</p>` : '');
  };

  function goingCard(e, all, today) {
    const over = e.end < today;
    return `<article class="item booked" ${anchor(e)}>${title(e)}${meta(e)}
      ${e.reason ? `<p class="why">${esc(e.reason)}</p>` : ''}${cautions(e, all)}
      ${e.note ? `<p class="small">${esc(e.note)}</p>` : ''}
      <div class="actions">${over
        ? btn('went', e.id, 'I went') + btn('skipped', e.id, 'I didn’t go')
        : C.TASKS.map(([t, label]) => `<button data-do="task" data-id="${esc(e.id)}" data-task="${t}" aria-pressed="${!!e.tasks[t]}">${label}${e.tasks[t] ? ' done' : ''}</button>`).join('')}
      </div>
      <div class="actions">${btn('edit', e.id, 'Edit', 'quiet')}${over ? '' : `<a class="quiet" href="${esc(C.googleUrl(e))}" target="_blank" rel="noopener">Add to Google Calendar</a>` + btn('unsure', e.id, 'Move back to considering', 'quiet')}</div>
    </article>`;
  }

  function maybeCard(e, all, today) {
    const d = C.decision(e);
    const late = d.date < today;
    return `<article class="item" ${anchor(e)}>${title(e)}${meta(e)}
      ${e.reason ? `<p class="why">${esc(e.reason)}</p>` : ''}${cautions(e, all)}
      <p class="${late ? 'warn' : 'small'}">${late ? 'Was due' : 'Decide by'} ${day(d.date)}${d.why ? `: ${esc(d.why)}` : ''}</p>
      ${e.note ? `<p class="small">${esc(e.note)}</p>` : ''}
      <div class="actions">${btn('commit', e.id, 'I’m going')}${btn('edit', e.id, 'Edit', 'quiet')}${btn('drop', e.id, 'Drop', 'quiet')}</div>
    </article>`;
  }

  function nextRow(a, today) {
    const n = C.daysBetween(today, a.date);
    const when = n === 0 ? 'today' : n > 0 ? `in ${plural(n, 'day')}` : `${plural(-n, 'day')} ago`;
    const what = a.kind === 'decide' ? `Decide on ${esc(a.event.name)}`
      : a.kind === 'review' ? `Did you go to ${esc(a.event.name)}?` : esc(a.event.name);
    const live = a.kind === 'event' && n < 0;
    const detail = [live ? 'on now' : when, a.kind === 'decide' ? esc(a.why) : esc(a.event.place)].filter(Boolean).join(', ');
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

    $('summary').textContent = (used ? `${plural(used, 'event')} chosen, ` : 'Nothing chosen yet, ') +
      (used > state.limit ? `${used - state.limit} over your limit` : free ? `${plural(free, 'place')} left` : 'no places left') +
      (cost ? `. About €${cost.toLocaleString('en')} in total.` : '.');
    // The single most useful thing to do now, so it is visible without scrolling
    const first = C.agenda(all, today)[0];
    $('soonest').innerHTML = first ? `Next: ${btn('show', first.id,
      first.kind === 'decide' ? `decide on ${esc(first.event.name)} by ${day(first.date)}`
      : first.kind === 'review' ? `did you go to ${esc(first.event.name)}?` : `${esc(first.event.name)}, ${range(first.event)}`, 'link')}` : '';
    $('backup-state').textContent = backupState();
    $('year').innerHTML = yearView(all, today);
    clearUnderNames();
    $('limit').innerHTML = Array.from({ length: 12 }, (_, i) => `<option${i + 1 === state.limit ? ' selected' : ''}>${i + 1}</option>`).join('');
    $('going').innerHTML = going.map(e => goingCard(e, all, today)).join('') +
      Array.from({ length: free }, (_, i) => `<p class="open">Open place${i || free < 2 ? '' : `<span class="more"> and ${free - 1} more</span>`}${i ? '' : used ? '. Leaving it empty is fine.' : '. Choose from the events you’re considering, or add your own.'}</p>`).join('');
    $('next').innerHTML = C.agenda(all, today).slice(0, 5).map(a => nextRow(a, today)).join('') ||
      '<li class="empty">Nothing to do.</li>';
    $('maybe').innerHTML = maybe.map(e => maybeCard(e, all, today)).join('') ||
      '<p class="empty">Nothing to weigh up. Add an event when you hear of one worth the trip.</p>';

    const world = by('listed').filter(e => e.end >= today);
    $('world-section').hidden = !world.length;
    $('world').innerHTML = world.map(e => `<li><b>${range(e)}</b>
      <div>${title(e)}<p class="meta">${esc(e.place)}</p><p class="small">${esc(e.note)}</p>${cautions(e, all)}</div>
      <button data-do="consider" data-id="${esc(e.id)}" aria-label="Consider ${esc(e.name)}">Consider</button></li>`).join('');

    const done = [...by('went'), ...by('skipped')].sort((a, b) => a.start.localeCompare(b.start));
    $('done-section').hidden = !done.length;
    $('done').innerHTML = done.map(e => `<article class="item" ${anchor(e)}>${title(e)}
      <p class="meta">${range(e)}, ${e.status === 'went' ? 'went' : 'didn’t go'}</p>
      ${e.reason ? `<p class="small">You wanted: ${esc(e.reason)}</p>` : ''}
      <label class="small" for="v-${esc(e.id)}">Was it the right call? Would you go again?</label>
      <input id="v-${esc(e.id)}" data-verdict="${esc(e.id)}" maxlength="500" value="${esc(e.verdict)}">
      <div class="actions">${btn('reopen', e.id, 'Change answer', 'quiet')}</div></article>`).join('');

    const dropped = by('dropped');
    $('dropped-section').hidden = !dropped.length;
    $('dropped-section').querySelector('summary').textContent = `${plural(dropped.length, 'dropped event')}`;
    $('dropped').innerHTML = dropped.map(e => `<div class="item">${title(e)}${meta(e)}<div class="actions">${btn('unsure', e.id, 'Consider again')}</div></div>`).join('');
  }

  // ---- Backups ----
  const BACKUP = KEY + '-backup';
  function backupState() {
    let last = null;
    try { last = JSON.parse(localStorage.getItem(BACKUP)); } catch { /* treat as never backed up */ }
    if (!last || !C.isDate(last.date)) return 'Save a backup to keep it or move it to another device.';
    return `Last backup: ${day(last.date)}. ` + (last.plan === JSON.stringify(state) ? 'It’s up to date.' : 'You’ve made changes since.');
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
  const fullMessage = () => `All ${plural(state.limit, 'place')} are taken. Move one back to considering first, or raise your limit.`;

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
      set({ status: 'going' }, `You’re going to ${e.name}.`);
      return show(id);
    }
    const moves = {
      consider: ['considering', `Added ${e.name} to considering.`],
      unsure: ['considering', `${e.name} is back under considering.`],
      drop: ['dropped', `Dropped ${e.name}.`],
      went: ['went', `Marked ${e.name} as attended.`],
      skipped: ['skipped', `Marked ${e.name} as not attended.`],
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
    $('editor-h').textContent = committing ? `Going to ${e.name}` : e ? 'Edit event' : 'Add event';
    $('save').textContent = committing ? 'I’m going' : 'Save';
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
      (committing && !values.reason ? ['reason', 'Write one reason to go. If nothing comes to mind, skip this one.'] : null);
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
      committing ? `You’re going to ${values.name}.` : id ? 'Saved.' : `Added ${values.name} to considering.`);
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
    if (!live.length) return toast('Nothing to export yet.');
    download('2027-plan.ics', 'text/calendar', C.toICS(live));
    toast('Downloaded. Open the file to add your events and decision dates to your calendar.');
  };
  $('backup').onclick = () => {
    download('2027-plan-backup.json', 'application/json', JSON.stringify(state, null, 2));
    markBackedUp();
    toast('Backup downloaded.');
  };
  $('restore').onclick = () => $('file').click();
  $('file').onchange = async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try { commit(C.parseBackup(await file.text()), 'Backup restored.'); markBackedUp(); }
    catch { toast('That file isn’t a 2027 plan backup. Your plan is unchanged.'); }
  };
  // Keep two open tabs in step
  addEventListener('storage', ev => { if (ev.key === KEY) { state = load(); render(); } });

  render();
  new ResizeObserver(clearUnderNames).observe($('year'));
  document.fonts?.ready.then(clearUnderNames);
})();
