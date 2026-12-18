const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/lib/timer.js');
const T = globalThis.SB.timer;

// Local-time dates, independent of the machine's time zone.
const at = (y, mo, d, h = 0, mi = 0, s = 0) => new Date(y, mo - 1, d, h, mi, s).getTime();
const T0 = at(2026, 3, 9, 12);

// Runs heartbeats every second for `seconds`, starting at `start`.
function run(state, start, seconds, site = 'x') {
  for (let i = 0; i <= seconds; i++) state = T.tick(state, { now: start + i * 1000, site });
  return state;
}

test('dayKey uses the local date', () => {
  assert.equal(T.dayKey(at(2026, 3, 9, 0, 0, 0)), '2026-03-09');
  assert.equal(T.dayKey(at(2026, 3, 9, 23, 59, 59)), '2026-03-09');
  assert.equal(T.dayKey(at(2026, 12, 31, 23, 59, 59) + 1000), '2027-01-01');
});

test('heartbeats add real time, attributed per site', () => {
  const s = run(T.createState(T0), T0, 10);
  assert.equal(s.totalMs, 10000);
  assert.deepEqual(s.perSite, { x: 10000 });
  assert.equal(s.sinceNudgeMs, 10000);
});

test('the first tick only sets lastTick', () => {
  const s = T.tick(T.createState(T0), { now: T0, site: 'yt' });
  assert.equal(s.totalMs, 0);
  assert.deepEqual(s.lastTick, { at: T0, site: 'yt' });
});

test('time goes to the site of the previous tick; totals span sites', () => {
  let s = T.createState(T0);
  s = T.tick(s, { now: T0, site: 'yt' });
  s = T.tick(s, { now: T0 + 2000, site: 'ig' });
  s = T.tick(s, { now: T0 + 3000, site: 'ig' });
  assert.deepEqual(s.perSite, { yt: 2000, ig: 1000 });
  assert.equal(s.totalMs, 3000);
});

test('two tabs sending heartbeats never count faster than real time', () => {
  let s = T.createState(T0);
  for (let i = 0; i <= 20; i++) {
    s = T.tick(s, { now: T0 + i * 500, site: 'a' });
    s = T.tick(s, { now: T0 + i * 500 + 100, site: 'b' });
  }
  assert.equal(s.totalMs, 20 * 500 + 100);
  assert.equal(s.totalMs, s.perSite.a + s.perSite.b);
});

test('a duplicate timestamp adds nothing', () => {
  let s = T.tick(T.createState(T0), { now: T0, site: 'a' });
  s = T.tick(s, { now: T0, site: 'b' });
  assert.equal(s.totalMs, 0);
});

test('gaps over MAX_GAP_MS (sleep) add nothing but restart tracking', () => {
  let s = run(T.createState(T0), T0, 3);
  s = T.tick(s, { now: T0 + 3000 + T.MAX_GAP_MS + 1, site: 'x' });
  assert.equal(s.totalMs, 3000);
  s = T.tick(s, { now: T0 + 3000 + T.MAX_GAP_MS + 1001, site: 'x' });
  assert.equal(s.totalMs, 4000);
});

test('a gap of exactly MAX_GAP_MS still counts', () => {
  let s = T.tick(T.createState(T0), { now: T0, site: 'x' });
  s = T.tick(s, { now: T0 + T.MAX_GAP_MS, site: 'x' });
  assert.equal(s.totalMs, T.MAX_GAP_MS);
});

test('stop clears lastTick so a hidden tab adds nothing', () => {
  let s = run(T.createState(T0), T0, 2);
  s = T.stop(s);
  assert.equal(s.lastTick, null);
  s = T.tick(s, { now: T0 + 3000, site: 'x' });
  assert.equal(s.totalMs, 2000);
});

test('midnight resets everything and never carries old time', () => {
  const before = at(2026, 3, 9, 23, 59, 58);
  let s = run(T.createState(before), before, 1);
  s = T.grantSafeTime(s, before + 1000);
  s = T.recordDismissal(s);
  assert.ok(s.totalMs > 0 && s.safeUntil > 0 && s.dismissals === 1);
  // The heartbeat gap crosses midnight.
  s = T.tick(s, { now: at(2026, 3, 10, 0, 0, 1), site: 'x' });
  assert.equal(s.day, '2026-03-10');
  assert.equal(s.totalMs, 0);
  assert.deepEqual(s.perSite, {});
  assert.equal(s.safeUntil, 0);
  assert.equal(s.questionnairesUsed, 0);
  assert.equal(s.dismissals, 0);
  assert.equal(s.sinceNudgeMs, 0);
});

test('normalize handles missing and corrupt stored state', () => {
  const fresh = T.createState(T0);
  for (const bad of [undefined, null, 'x', 5, [], {}, { day: 7 }]) {
    assert.deepEqual(T.normalize(bad, T0), fresh);
  }
  const messy = T.normalize({
    day: fresh.day, totalMs: 'lots', perSite: { a: -5, b: 'x', c: 40 }, lastTick: { at: 'now' },
    sinceNudgeMs: NaN, safeUntil: null, questionnairesUsed: 99, dismissals: -2,
  }, T0);
  assert.deepEqual(messy, { ...fresh, perSite: { c: 40 }, questionnairesUsed: T.MAX_QUESTIONNAIRES });
});

test('state survives a JSON round trip (worker restart)', () => {
  let s = run(T.createState(T0), T0, 5);
  s = T.grantSafeTime(s, T0 + 5000);
  const restored = JSON.parse(JSON.stringify(s));
  assert.deepEqual(restored, s);
  assert.deepEqual(T.normalize(restored, T0 + 5000), s);
  const next = T.tick(restored, { now: T0 + 6000, site: 'x' });
  assert.equal(next.totalMs, 6000);
});

test('clock moved backwards: no negative time, no crash, tracking continues', () => {
  let s = run(T.createState(T0), T0, 5);
  s = T.tick(s, { now: T0 - 60000, site: 'x' });
  assert.equal(s.totalMs, 5000);
  assert.equal(s.lastTick.at, T0 - 60000);
  s = T.tick(s, { now: T0 - 59000, site: 'x' });
  assert.equal(s.totalMs, 6000);
});

test('clock moved back past midnight starts a clean day', () => {
  const s = run(T.createState(at(2026, 3, 10, 0, 0, 5)), at(2026, 3, 10, 0, 0, 5), 3);
  const back = T.tick(s, { now: at(2026, 3, 9, 23, 59, 0), site: 'x' });
  assert.equal(back.day, '2026-03-09');
  assert.equal(back.totalMs, 0);
});

test('a safeUntil far in the future (clock moved back) is clamped', () => {
  let s = T.grantSafeTime(T.createState(T0), T0);
  const n = T.normalize(s, T0 - 3600000);
  assert.equal(n.safeUntil, T0 - 3600000 + T.SAFE_MS);
});

test('nudge becomes due after NUDGE_EVERY_MS of counted time', () => {
  let s = run(T.createState(T0), T0, 59);
  assert.equal(T.isNudgeDue(s, T0 + 59000), false);
  s = T.tick(s, { now: T0 + 60000, site: 'x' });
  assert.equal(s.sinceNudgeMs, 60000);
  assert.equal(T.isNudgeDue(s, T0 + 60000), true);
  assert.equal(T.isNudgeDue(T.resetNudge(s), T0 + 60000), false);
});

test('dismissal counts and restarts the nudge timer', () => {
  const s = T.recordDismissal(run(T.createState(T0), T0, 60));
  assert.equal(s.dismissals, 1);
  assert.equal(s.sinceNudgeMs, 0);
  assert.equal(s.totalMs, 60000);
});

test('grantSafeTime sets safeUntil, counts use, resets nudge', () => {
  const s0 = run(T.createState(T0), T0, 60);
  const now = T0 + 60000;
  const s = T.grantSafeTime(s0, now);
  assert.equal(s.safeUntil, now + T.SAFE_MS);
  assert.equal(s.questionnairesUsed, 1);
  assert.equal(s.sinceNudgeMs, 0);
  assert.equal(T.questionnairesLeft(s), 2);
});

test('safe-time boundaries: safe until exactly safeUntil', () => {
  const s = T.grantSafeTime(T.createState(T0), T0);
  assert.equal(T.isSafe(s, T0 + T.SAFE_MS - 1), true);
  assert.equal(T.isSafe(s, T0 + T.SAFE_MS), false);
  assert.equal(T.canEarn(s, T0 + 1), false, 'cannot stack while safe');
  assert.equal(T.canEarn(s, T0 + T.SAFE_MS), true);
});

test('during safe time totals grow but the nudge timer does not', () => {
  let s = T.grantSafeTime(T.createState(T0), T0);
  s = run(s, T0, 60);
  assert.equal(s.totalMs, 60000);
  assert.equal(s.sinceNudgeMs, 0);
  assert.equal(T.isNudgeDue(s, T0 + 60000), false);
});

test('a gap crossing the end of safe time counts only the unsafe part', () => {
  let s = T.grantSafeTime(T.createState(T0), T0);
  const end = T0 + T.SAFE_MS;
  s = T.tick(s, { now: end - 2000, site: 'x' });
  s = T.tick(s, { now: end + 3000, site: 'x' }); // 5000ms gap, 2000 safe, 3000 not
  assert.equal(s.totalMs, 5000);
  assert.equal(s.sinceNudgeMs, 3000);
  s = T.tick(s, { now: end + 4000, site: 'x' });
  assert.equal(s.sinceNudgeMs, 4000);
});

test('a due nudge is suppressed while safe', () => {
  const s = { ...T.createState(T0), sinceNudgeMs: 90000, safeUntil: T0 + 1000 };
  assert.equal(T.isNudgeDue(s, T0), false);
  assert.equal(T.isNudgeDue(s, T0 + 1000), true);
});

test('daily limit: only MAX_QUESTIONNAIRES grants, then no-ops', () => {
  let s = T.createState(T0);
  let now = T0;
  for (let i = 0; i < T.MAX_QUESTIONNAIRES; i++) {
    assert.equal(T.canEarn(s, now), true);
    s = T.grantSafeTime(s, now);
    now += T.SAFE_MS;
  }
  assert.equal(T.questionnairesLeft(s), 0);
  assert.equal(T.canEarn(s, now), false);
  assert.deepEqual(T.grantSafeTime(s, now), s);
  // Limit survives a worker restart and resets the next day.
  const restored = JSON.parse(JSON.stringify(s));
  assert.equal(T.canEarn(restored, now), false);
  const tomorrow = at(2026, 3, 10, 9);
  assert.equal(T.canEarn(T.normalize(restored, tomorrow), tomorrow), true);
});

test('a refused grant returns an equal but separate state', () => {
  const s = T.grantSafeTime(T.createState(T0), T0);
  const again = T.grantSafeTime(s, T0 + 1000);
  assert.deepEqual(again, s);
  assert.notEqual(again, s);
});

test('no function mutates its input', () => {
  let s = run(T.createState(T0), T0, 3);
  s = T.grantSafeTime(s, T0 + 3000);
  const frozen = JSON.stringify(s);
  const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };
  deepFreeze(s);
  const later = T0 + T.SAFE_MS + 4000;
  T.tick(s, { now: T0 + 4000, site: 'y' });
  T.tick(s, { now: at(2026, 3, 10), site: 'y' });
  T.stop(s); T.resetNudge(s); T.recordDismissal(s);
  T.grantSafeTime(s, later); T.normalize(s, later);
  T.isSafe(s, later); T.isNudgeDue(s, later); T.canEarn(s, later);
  assert.equal(JSON.stringify(s), frozen);
});

test('effects: new state has none, and they survive a restart', () => {
  assert.deepEqual(T.createState(T0).effects, []);
  const s = { ...T.createState(T0), effects: ['blur', 'rotate'] };
  assert.deepEqual(T.normalize(JSON.parse(JSON.stringify(s)), T0).effects, ['blur', 'rotate']);
});

test('effects: reset at midnight', () => {
  const s = { ...T.createState(T0), effects: ['blur', 'rotate'] };
  assert.deepEqual(T.normalize(s, at(2026, 3, 10, 0, 1)).effects, []);
});

test('effects: corrupt values are cleaned, at most 4 kept', () => {
  const n = (effects) => T.normalize({ ...T.createState(T0), effects }, T0).effects;
  assert.deepEqual(n('blur'), []);
  assert.deepEqual(n(null), []);
  assert.deepEqual(n({ 0: 'blur' }), []);
  assert.deepEqual(n(['a', 1, null, '', 'b', {}]), ['a', 'b']);
  assert.deepEqual(n(['a', 'b', 'c', 'd', 'e', 'f']), ['a', 'b', 'c', 'd']);
  assert.deepEqual(T.normalize({ ...T.createState(T0) }, T0).effects, []);
  const old = T.createState(T0); delete old.effects;
  assert.deepEqual(T.normalize(old, T0).effects, []);
});

test('effects: kept by tick, stop and the others, and never shared or mutated', () => {
  const s = Object.freeze({ ...T.createState(T0), effects: Object.freeze(['blur']) });
  for (const out of [T.tick(s, { now: T0 + 1000, site: 'y' }), T.stop(s), T.resetNudge(s), T.recordDismissal(s), T.grantSafeTime(s, T0)]) {
    assert.deepEqual(out.effects, ['blur']);
    assert.notEqual(out.effects, s.effects);
  }
});
