// Planner rules with no DOM access, so they can be tested with `node --test`.
const PlanCore = (() => {
  const DAY = 864e5;
  const YEAR = 2027;
  const DEFAULT_LIMIT = 4;
  const STATUSES = ['listed', 'considering', 'going', 'went', 'skipped', 'dropped'];
  const TASKS = [['ticket', 'Ticket'], ['travel', 'Travel'], ['stay', 'Stay'], ['timeoff', 'Time off']];
  const FIELDS = ['name', 'start', 'end', 'place', 'url', 'decide', 'reason', 'cost', 'note'];

  // Dates are 'YYYY-MM-DD' strings throughout. They are calendar days, not
  // instants, so arithmetic is done in UTC and never shifts with time zone.
  const toMs = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const fromMs = ms => new Date(ms).toISOString().slice(0, 10);
  const isDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !isNaN(toMs(d)) && fromMs(toMs(d)) === d;
  const addDays = (d, n) => fromMs(toMs(d) + n * DAY);
  const daysBetween = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
  const localToday = (now = new Date()) =>
    [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  const emptyState = () => ({ version: 1, limit: DEFAULT_LIMIT, items: {} });

  // Saved entries hold only what differs from the shortlist, so a corrected
  // date in events-2027.js still reaches someone who already has a plan.
  function resolve(shortlist, state) {
    const known = new Set(shortlist.map(e => e.id));
    const own = Object.keys(state.items).filter(id => !known.has(id)).map(id => ({ id, custom: true, confirmed: true }));
    return [...shortlist, ...own]
      .map(base => ({ status: 'considering', tasks: {}, ...base, ...state.items[base.id] }))
      .filter(e => e.name && isDate(e.start))
      .map(e => ({ ...e, end: isDate(e.end) && e.end >= e.start ? e.end : e.start }))
      .sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
  }

  function patch(state, id, changes) {
    return { ...state, items: { ...state.items, [id]: { ...state.items[id], ...changes } } };
  }

  const placesUsed = events => events.filter(e => e.status === 'going' || e.status === 'went').length;
  const overlaps = (e, events) => events.filter(o => o.id !== e.id && o.status === 'going' &&
    o.start <= e.end && e.start <= o.end);

  // The date to make up your mind by: the real deadline, else six weeks ahead.
  function decision(e) {
    if (isDate(e.decide)) return { date: e.decide, why: e.decideWhy || '', suggested: false };
    return { date: addDays(e.start, -42), why: 'six weeks before it starts', suggested: true };
  }

  // What needs attention, soonest first.
  function agenda(events, today) {
    const out = [];
    for (const e of events) {
      if (e.status === 'considering' && e.end >= today) {
        const d = decision(e);
        out.push({ id: e.id, kind: 'decide', date: d.date, why: d.why, event: e });
      } else if (e.status === 'going') {
        out.push({ id: e.id, kind: e.end < today ? 'review' : 'event', date: e.end < today ? e.end : e.start, event: e });
      }
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }

  function validate(v) {
    if (!v.name || !v.name.trim()) return ['name', 'Give the event a name.'];
    if (!isDate(v.start)) return ['start', 'Add the first day.'];
    if (v.start.slice(0, 4) !== String(YEAR)) return ['start', `This plan covers ${YEAR}. Pick a day in ${YEAR}.`];
    if (v.end && (!isDate(v.end) || v.end < v.start)) return ['end', 'The last day can’t be before the first.'];
    if (v.decide && (!isDate(v.decide) || v.decide > v.start)) return ['decide', 'Decide before the event starts.'];
    if (v.url && !safeUrl(v.url)) return ['url', 'Use a full link that starts with https://'];
    return null;
  }

  function safeUrl(u) {
    try {
      const p = new URL(u);
      return p.protocol === 'https:' || p.protocol === 'http:' ? p.href : '';
    } catch { return ''; }
  }

  // Backups are files people can edit, so rebuild them field by field.
  function parseBackup(text) {
    const raw = JSON.parse(text);
    if (!raw || raw.version !== 1 || typeof raw.items !== 'object' || !raw.items || Array.isArray(raw.items)) {
      throw new Error('Not a 2027 plan backup');
    }
    const state = emptyState();
    if (Number.isInteger(raw.limit) && raw.limit >= 1 && raw.limit <= 12) state.limit = raw.limit;
    for (const [id, item] of Object.entries(raw.items)) {
      if (!/^[\w-]{1,80}$/.test(id) || id === '__proto__' || !item || typeof item !== 'object') continue;
      const clean = {};
      for (const f of [...FIELDS, 'verdict', 'decideWhy']) if (typeof item[f] === 'string') clean[f] = item[f].slice(0, 2000);
      for (const f of ['start', 'end', 'decide']) if (clean[f] && !isDate(clean[f])) delete clean[f];
      if (STATUSES.includes(item.status)) clean.status = item.status;
      if (item.tasks && typeof item.tasks === 'object') {
        clean.tasks = {};
        for (const [t] of TASKS) if (item.tasks[t] === true) clean.tasks[t] = true;
      }
      state.items[id] = clean;
    }
    return state;
  }

  // iCalendar (RFC 5545)
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  function fold(line) {
    const enc = new TextEncoder();
    let out = '', width = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (width + n > 74) { out += '\r\n '; width = 1; }
      out += ch; width += n;
    }
    return out;
  }
  function toICS(events, now = new Date()) {
    const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
    const compact = d => d.replace(/-/g, '');
    const entry = (uid, title, start, end, e, alarmDays, desc) => [
      'BEGIN:VEVENT', `UID:${uid}@2027-plan`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(addDays(end, 1))}`,
      `SUMMARY:${icsText(title)}`,
      e.place && `LOCATION:${icsText(e.place)}`,
      desc && `DESCRIPTION:${icsText(desc)}`,
      safeUrl(e.url) && `URL:${safeUrl(e.url)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, `TRIGGER:-P${alarmDays}D`, 'END:VALARM',
      'END:VEVENT'
    ].filter(Boolean);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//2027 plan//EN', 'CALSCALE:GREGORIAN'];
    for (const e of events) {
      if (e.status === 'going') {
        lines.push(...entry(e.id, e.name, e.start, e.end, e, 14, [e.reason, e.note].filter(Boolean).join('\n')));
      } else if (e.status === 'considering') {
        const d = decision(e);
        lines.push(...entry(`${e.id}-decide`, `Decide: ${e.name}`, d.date, d.date, e, 3, d.why));
      }
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  // Opens Google Calendar with the event filled in; nothing is saved until
  // the person confirms there. Leaves out the private reason and cost.
  function googleUrl(e) {
    const compact = d => d.replace(/-/g, '');
    const q = new URLSearchParams({ action: 'TEMPLATE', text: e.name, dates: `${compact(e.start)}/${compact(addDays(e.end, 1))}` });
    if (e.place) q.set('location', e.place);
    if (safeUrl(e.url)) q.set('details', safeUrl(e.url));
    return `https://calendar.google.com/calendar/render?${q}`;
  }

  return { YEAR, TASKS, FIELDS, toMs, isDate, addDays, daysBetween, localToday, emptyState, resolve, patch,
    placesUsed, overlaps, decision, agenda, validate, safeUrl, parseBackup, toICS, googleUrl };
})();

if (typeof module !== 'undefined') module.exports = PlanCore;
