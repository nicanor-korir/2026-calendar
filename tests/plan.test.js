const test = require('node:test');
const assert = require('node:assert');
const C = require('../js/plan-core.js');
const { SHORTLIST_2027, WORLD_2027 } = require('../js/events-2027.js');

const ev = (id, start, end, extra) => ({ id, name: id, start, end, confirmed: true, ...extra });

test('every shortlist entry is valid and ids are unique', () => {
  const all = [...SHORTLIST_2027, ...WORLD_2027];
  for (const e of all) {
    assert.strictEqual(C.validate(e), null, e.id);
    assert.strictEqual(typeof e.confirmed, 'boolean', e.id);
  }
  assert.strictEqual(new Set(all.map(e => e.id)).size, all.length);
});

test('world events stay out of the plan until considered', () => {
  const listed = C.resolve(WORLD_2027, C.emptyState());
  assert.ok(listed.every(e => e.status === 'listed'));
  assert.deepStrictEqual(C.agenda(listed, '2026-12-27'), []);
  assert.doesNotMatch(C.toICS(listed), /BEGIN:VEVENT/);
  const picked = C.resolve(WORLD_2027, C.patch(C.emptyState(), 'ces-2027', { status: 'considering' }));
  assert.deepStrictEqual(C.agenda(picked, '2026-12-27').map(a => a.id), ['ces-2027']);
});

test('a corrected shortlist date reaches an existing plan, but your own edit wins', () => {
  const state = C.patch(C.emptyState(), 'a', { status: 'going', reason: 'x' });
  assert.strictEqual(C.resolve([ev('a', '2027-05-02', '2027-05-02')], state)[0].start, '2027-05-02');
  const edited = C.patch(state, 'a', { start: '2027-06-01', end: '2027-06-02' });
  assert.strictEqual(C.resolve([ev('a', '2027-05-02', '2027-05-02')], edited)[0].start, '2027-06-01');
});

test('attended events keep their place, missed ones free it', () => {
  assert.strictEqual(C.placesUsed([{ status: 'going' }, { status: 'went' }, { status: 'skipped' }, { status: 'considering' }]), 2);
});

test('overlap counts shared days only, against events you are going to', () => {
  const all = [ev('a', '2027-07-11', '2027-07-16', { status: 'going' }), ev('b', '2027-07-16', '2027-07-18', { status: 'considering' }), ev('c', '2027-07-17', '2027-07-18', { status: 'going' })];
  assert.deepStrictEqual(C.overlaps(all[1], all).map(e => e.id), ['a', 'c']);
  assert.deepStrictEqual(C.overlaps(all[0], all), []);
});

test('decision date falls back to six weeks before the start', () => {
  assert.strictEqual(C.decision(ev('a', '2027-02-10')).date, '2026-12-30');
  assert.strictEqual(C.decision(ev('a', '2027-02-10', '', { decide: '2027-01-01' })).date, '2027-01-01');
});

test('agenda asks about finished events and hides missed candidates', () => {
  const all = [ev('a', '2027-03-01', '2027-03-02', { status: 'going' }), ev('b', '2027-03-01', '2027-03-02', { status: 'considering' })];
  assert.deepStrictEqual(C.agenda(all, '2027-03-02').map(a => a.kind), ['decide', 'event']);
  assert.deepStrictEqual(C.agenda(all, '2027-03-03').map(a => a.kind), ['review']);
});

test('calendar export: exclusive end date, escaping, folding', () => {
  const ics = C.toICS([ev('a', '2027-12-31', '2027-12-31', { status: 'going', name: 'A, B; C', place: 'é'.repeat(80) })]);
  assert.match(ics, /DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101/);
  assert.match(ics, /SUMMARY:A\\, B\\; C/);
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
});

test('Google Calendar link has an exclusive end and leaves out private fields', () => {
  const u = new URL(C.googleUrl(ev('A & B', '2027-05-12', '2027-05-13', { place: 'Berlin', url: 'https://x.org/', reason: 'secret', cost: '900' })));
  assert.strictEqual(u.searchParams.get('dates'), '20270512/20270514');
  assert.strictEqual(u.searchParams.get('text'), 'A & B');
  assert.doesNotMatch(decodeURIComponent(u.href), /secret|900/);
});

test('backups are checked before use', () => {
  assert.throws(() => C.parseBackup('{}'));
  assert.throws(() => C.parseBackup('nope'));
  const s = C.parseBackup(JSON.stringify({ version: 1, limit: 99, items: { ok: { name: 'x', start: '2027-02-31', status: 'hacked', evil: 1 }, 'bad id"': { name: 'y' } } }));
  assert.deepStrictEqual(s, { version: 1, limit: 4, items: { ok: { name: 'x' } } });
  assert.strictEqual(C.safeUrl('javascript:alert(1)'), '');
});
