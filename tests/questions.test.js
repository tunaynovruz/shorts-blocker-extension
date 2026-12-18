const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/lib/questions.js');
const Q = globalThis.SB.questions;

const MIN = 60000;
// Seeded generator; warmed up because LCG outputs for small seeds start out tiny.
const rnd = (seed) => {
  const next = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 5; i++) next();
  return next;
};

test('content size and shape', () => {
  assert.ok(Q.messages.length >= 15 && Q.list.length >= 25);
  assert.equal(new Set(Q.list.map((q) => q.id)).size, Q.list.length, 'ids are unique');
  for (const q of Q.list) {
    assert.ok(['text', 'copy', 'choice'].includes(q.type));
    assert.ok(q.prompt.length > 0);
    if (q.type === 'text') assert.ok(q.minLength >= 10);
    if (q.type === 'copy') assert.ok(q.text.length > 0);
    if (q.type === 'choice') assert.ok(q.options.length >= 2);
  }
  for (const t of ['text', 'copy', 'choice']) assert.ok(Q.list.some((q) => q.type === t));
});

test('tone: nothing from the forbidden topics', () => {
  const all = JSON.stringify([Q.messages, Q.list]).toLowerCase();
  for (const w of ['worthless', 'ugly', 'stupid', 'idiot', 'suicide', 'die', 'death', 'depress', 'hate yourself', 'lonely']) {
    assert.ok(!new RegExp(`\\b${w}`).test(all), w);
  }
});

test('pick returns distinct questions of the requested count', () => {
  for (let seed = 1; seed < 40; seed++) {
    const qs = Q.pick({ count: 5, random: rnd(seed), totalMs: 8 * MIN });
    assert.equal(qs.length, 5);
    assert.equal(new Set(qs.map((q) => q.id)).size, 5);
  }
  assert.equal(Q.pick({ count: 1000, random: rnd(1), totalMs: 0 }).length, Q.list.length);
  assert.deepEqual(Q.pick({ count: 0, random: rnd(1), totalMs: 0 }), []);
});

test('different random values give different selections', () => {
  const ids = (s) => Q.pick({ count: 5, random: rnd(s), totalMs: 0 }).map((q) => q.id).join();
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map(ids)).size > 1);
});

test('placeholders are filled, with singular and plural', () => {
  const all = (totalMs) => Q.pick({ count: 1000, random: rnd(3), totalMs });
  for (const totalMs of [0, MIN, 8 * MIN + 59000]) {
    assert.ok(!JSON.stringify(all(totalMs)).includes('{minutes}'));
  }
  const withMin = Q.list.filter((q) => q.prompt.includes('{minutes}'));
  assert.ok(withMin.length > 0);
  const one = all(MIN).find((q) => q.id === withMin[0].id).prompt;
  assert.ok(one.includes('1 minute') && !one.includes('1 minutes'));
  const eight = all(8 * MIN + 59000).find((q) => q.id === withMin[0].id).prompt;
  assert.ok(eight.includes('8 minutes'));
  const copyQ = all(5 * MIN).find((q) => q.id === 'c2');
  assert.equal(copyQ.text, 'I have already wasted 5 minutes today.');
});

test('messages: pickMessage picks by random and fills placeholders', () => {
  assert.equal(Q.pickMessage(() => 0, 3 * MIN), Q.messages[0].replaceAll('{minutes}', '3 minutes'));
  assert.equal(Q.pickMessage(() => 0.9999999, MIN), Q.messages.at(-1).replaceAll('{minutes}', '1 minute'));
  for (const m of Q.messages) assert.ok(m.length < 100, 'short');
  const seen = new Set();
  for (let s = 1; s < 60; s++) seen.add(Q.pickMessage(rnd(s), 2 * MIN));
  assert.ok(seen.size > 5);
  assert.ok([...seen].every((m) => !m.includes('{')));
});

test('text answers: minimum length after trimming, not a repeated character', () => {
  const q = { id: 'x', type: 'text', prompt: 'p', minLength: 10 };
  assert.equal(Q.isValidAnswer(q, 'I should write my report'), true);
  assert.equal(Q.isValidAnswer(q, '   short   '), false);
  assert.equal(Q.isValidAnswer(q, '          abc'), false, 'padding does not count');
  assert.equal(Q.isValidAnswer(q, 'a'.repeat(30)), false);
  assert.equal(Q.isValidAnswer(q, '...........'), false);
  assert.equal(Q.isValidAnswer(q, 'a'.repeat(9) + 'b'), true);
  assert.equal(Q.isValidAnswer(q, ''), false);
  assert.equal(Q.isValidAnswer(q, undefined), false);
});

test('copy answers: exact text, trimmed, case-insensitive', () => {
  const q = { id: 'c', type: 'copy', prompt: 'p', text: 'I am choosing to waste 3 more minutes.' };
  assert.equal(Q.isValidAnswer(q, '  i AM choosing to waste 3 more minutes.  '), true);
  assert.equal(Q.isValidAnswer(q, 'I am choosing to waste 3 more minutes'), false);
  assert.equal(Q.isValidAnswer(q, 'I am choosing  to waste 3 more minutes.'), false);
  assert.equal(Q.isValidAnswer(q, ''), false);
});

test('choice answers: every option is accepted, other values are not', () => {
  for (const q of Q.list.filter((x) => x.type === 'choice')) {
    for (const o of q.options) assert.equal(Q.isValidAnswer(q, o), true);
    assert.equal(Q.isValidAnswer(q, 'something else'), false);
    assert.equal(Q.isValidAnswer(q, ''), false);
  }
});

test('picked questions validate with their filled text', () => {
  const q = Q.pick({ count: 100, random: rnd(9), totalMs: 4 * MIN }).find((x) => x.id === 'c8');
  assert.equal(Q.isValidAnswer(q, 'these 4 minutes were not my best idea.'), true);
});

test('pick does not mutate the question list or share objects with it', () => {
  const before = JSON.stringify(Q.list);
  const qs = Q.pick({ count: 100, random: rnd(5), totalMs: 7 * MIN });
  qs.forEach((q) => { q.prompt = 'changed'; if (q.options) q.options.push('x'); });
  assert.equal(JSON.stringify(Q.list), before);
});
