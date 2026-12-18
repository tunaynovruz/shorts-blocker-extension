const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/lib/escalation.js');
const E = globalThis.SB.escalation;

const MIN = 60000;

// Deterministic generator (mulberry32).
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('under 10 minutes: one effect after any dismissal, none before', () => {
  assert.equal(E.effectCount({ totalMs: 0, dismissals: 0 }), 0);
  assert.equal(E.effectCount({ totalMs: 9 * MIN, dismissals: 0 }), 0);
  assert.equal(E.effectCount({ totalMs: 0, dismissals: 1 }), 1);
  assert.equal(E.effectCount({ totalMs: 10 * MIN - 1, dismissals: 7 }), 1);
});

test('exactly 10 minutes jumps to 2, with or without dismissals', () => {
  assert.equal(E.effectCount({ totalMs: 10 * MIN, dismissals: 0 }), 2);
  assert.equal(E.effectCount({ totalMs: 10 * MIN, dismissals: 5 }), 2);
});

test('one more effect per full 5 minutes, capped at 4', () => {
  const n = (min) => E.effectCount({ totalMs: min * MIN, dismissals: 0 });
  assert.equal(n(14.99), 2);
  assert.equal(n(15), 3);
  assert.equal(n(19.99), 3);
  assert.equal(n(20), 4);
  assert.equal(n(25), 4);
  assert.equal(n(600), 4);
});

test('pickEffects returns distinct names from available', () => {
  const available = ['a', 'b', 'c', 'd', 'e'];
  for (let seed = 0; seed < 50; seed++) {
    const out = E.pickEffects({ available, count: 3, previous: [], random: seeded(seed) });
    assert.equal(out.length, 3);
    assert.equal(new Set(out).size, 3);
    assert.ok(out.every((x) => available.includes(x)));
  }
});

test('pickEffects avoids previous when enough alternatives exist', () => {
  for (let seed = 0; seed < 100; seed++) {
    const out = E.pickEffects({ available: ['a', 'b', 'c', 'd'], count: 2, previous: ['a', 'b'], random: seeded(seed) });
    assert.deepEqual([...out].sort(), ['c', 'd']);
  }
});

test('pickEffects reuses previous only to fill the gap', () => {
  const out = E.pickEffects({ available: ['a', 'b', 'c'], count: 3, previous: ['a'], random: seeded(1) });
  assert.deepEqual([...out].sort(), ['a', 'b', 'c']);
  assert.notEqual(out[0], 'a');
  assert.notEqual(out[1], 'a');
});

test('pickEffects returns fewer when scarce, and handles empty or zero', () => {
  assert.deepEqual(E.pickEffects({ available: ['a'], count: 4, previous: [], random: Math.random }), ['a']);
  assert.deepEqual(E.pickEffects({ available: [], count: 2, previous: [], random: Math.random }), []);
  assert.deepEqual(E.pickEffects({ available: ['a', 'b'], count: 0, previous: [], random: Math.random }), []);
  assert.deepEqual(E.pickEffects({ available: ['a', 'a', 'b'], count: 5, previous: [], random: seeded(2) }).sort(), ['a', 'b']);
});

test('pickEffects terminates with extreme random values', () => {
  for (const r of [() => 0, () => 0.999999999]) {
    assert.equal(E.pickEffects({ available: ['a', 'b', 'c'], count: 3, previous: [], random: r }).length, 3);
  }
});

test('single picks are roughly uniform', () => {
  const rnd = seeded(42);
  const hits = { a: 0, b: 0, c: 0, d: 0 };
  for (let i = 0; i < 4000; i++) hits[E.pickEffects({ available: ['a', 'b', 'c', 'd'], count: 1, previous: [], random: rnd })[0]]++;
  for (const v of Object.values(hits)) assert.ok(v > 850 && v < 1150, JSON.stringify(hits));
});

test('pickEffects does not mutate its inputs', () => {
  const available = Object.freeze(['a', 'b', 'c']);
  const previous = Object.freeze(['a']);
  assert.doesNotThrow(() => E.pickEffects({ available, count: 2, previous, random: seeded(3) }));
});

test('EFFECTS lists the eight names once each', () => {
  assert.deepEqual(E.EFFECTS, ['rotate', 'shuffle', 'vanish', 'scroll-lock', 'grayscale', 'blur', 'shrink', 'cover']);
  assert.equal(new Set(E.EFFECTS).size, 8);
});

test('nextEffects after a dismissal picks a fresh set of the right size', () => {
  for (let seed = 0; seed < 50; seed++) {
    const one = E.nextEffects({ current: ['blur'], totalMs: 0, dismissals: 2, dismissed: true, random: seeded(seed) });
    assert.equal(one.length, 1);
    assert.notEqual(one[0], 'blur');
    const four = E.nextEffects({ current: ['rotate', 'blur'], totalMs: 25 * MIN, dismissals: 3, dismissed: true, random: seeded(seed) });
    assert.equal(new Set(four).size, 4);
    assert.ok(four.every((n) => E.EFFECTS.includes(n)));
    const two = E.nextEffects({ current: ['rotate', 'blur'], totalMs: 10 * MIN, dismissals: 3, dismissed: true, random: seeded(seed) });
    assert.ok(!two.includes('rotate') && !two.includes('blur'));
  }
});

test('nextEffects after a dismissal reuses current names only when it must', () => {
  const current = E.EFFECTS.slice(0, 6);
  const out = E.nextEffects({ current, totalMs: 25 * MIN, dismissals: 1, dismissed: true, random: seeded(4) });
  assert.equal(out.length, 4);
  assert.ok(out.includes('shrink') && out.includes('cover'));
  assert.equal(out.filter((n) => current.includes(n)).length, 2);
});

test('nextEffects without a dismissal keeps the current set', () => {
  assert.deepEqual(E.nextEffects({ current: ['grayscale'], totalMs: 5 * MIN, dismissals: 3, random: seeded(1) }), ['grayscale']);
  assert.deepEqual(E.nextEffects({ current: ['cover', 'blur'], totalMs: 12 * MIN, dismissals: 3, random: seeded(1) }), ['cover', 'blur']);
});

test('nextEffects adds only the missing effects when the count grows', () => {
  for (let seed = 0; seed < 50; seed++) {
    const out = E.nextEffects({ current: ['cover', 'blur'], totalMs: 20 * MIN, dismissals: 3, random: seeded(seed) });
    assert.deepEqual(out.slice(0, 2), ['cover', 'blur']);
    assert.equal(new Set(out).size, 4);
  }
  assert.equal(E.nextEffects({ current: [], totalMs: 0, dismissals: 1, random: seeded(2) }).length, 1);
});

test('nextEffects trims when the count shrinks and gives none at zero', () => {
  assert.deepEqual(E.nextEffects({ current: ['rotate', 'blur'], totalMs: 0, dismissals: 1, random: seeded(1) }), ['rotate']);
  assert.deepEqual(E.nextEffects({ current: ['rotate', 'blur'], totalMs: 0, dismissals: 0, random: seeded(1) }), []);
  assert.deepEqual(E.nextEffects({ totalMs: 0, dismissals: 0, random: seeded(1) }), []);
});

test('nextEffects drops unknown and duplicate names', () => {
  assert.deepEqual(E.nextEffects({ current: ['nope', 'blur', 'blur'], totalMs: 0, dismissals: 1, random: seeded(1) }), ['blur']);
  const out = E.nextEffects({ current: ['nope', 'blur'], totalMs: 10 * MIN, dismissals: 1, random: seeded(1) });
  assert.equal(out.length, 2);
  assert.equal(out[0], 'blur');
  assert.ok(E.EFFECTS.includes(out[1]));
});

test('nextEffects does not mutate its input', () => {
  const current = Object.freeze(['rotate']);
  assert.doesNotThrow(() => E.nextEffects({ current, totalMs: 20 * MIN, dismissals: 1, dismissed: true, random: seeded(3) }));
  assert.doesNotThrow(() => E.nextEffects({ current, totalMs: 20 * MIN, dismissals: 1, random: seeded(3) }));
});
