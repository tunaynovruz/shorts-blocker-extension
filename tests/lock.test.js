const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/lib/lock.js');
const L = globalThis.SB.lock;

const NOW = 1_800_000_000_000;
const empty = () => L.normalize(null, NOW);

test('normalize tolerates missing and corrupt data', () => {
  const clean = { offUntil: {}, request: null };
  for (const raw of [undefined, null, 5, 'x', [], {}, { offUntil: 3, request: 'a' },
    { offUntil: { youtube: 'soon', x: NaN, bogus: NOW + 1000 }, request: { target: 'nope', readyAt: NOW } },
    { request: { target: 'x', readyAt: 'now' } }]) {
    assert.deepEqual(L.normalize(raw, NOW), clean);
  }
});

test('normalize drops expired offUntil and keeps live ones', () => {
  const s = L.normalize({ offUntil: { x: NOW, youtube: NOW + 1, effects: NOW - 5 } }, NOW);
  assert.deepEqual(s.offUntil, { youtube: NOW + 1 });
});

test('normalize drops times too far ahead (clock moved back) but keeps small drift', () => {
  const far = L.normalize({
    offUntil: { x: NOW + 5 * L.OFF_MS },
    request: { target: 'effects', readyAt: NOW + 5 * L.WAIT_MS },
  }, NOW);
  assert.deepEqual(far, { offUntil: {}, request: null });
  const near = L.normalize({
    offUntil: { x: NOW + L.OFF_MS + 60000 },
    request: { target: 'effects', readyAt: NOW + L.WAIT_MS + 60000 },
  }, NOW);
  assert.equal(near.offUntil.x, NOW + L.OFF_MS + 60000);
  assert.equal(near.request.readyAt, NOW + L.WAIT_MS + 60000);
  assert.deepEqual(L.normalize({ offUntil: { x: NOW + L.OFF_MS + 60001 } }, NOW).offUntil, {});
});

test('a request expires at readyAt + CONFIRM_MS', () => {
  const raw = { request: { target: 'x', readyAt: NOW } };
  assert.ok(L.normalize(raw, NOW + L.CONFIRM_MS - 1).request);
  assert.equal(L.normalize(raw, NOW + L.CONFIRM_MS).request, null);
});

test('a request for a target that is already off is dropped', () => {
  const raw = { offUntil: { x: NOW + 1000 }, request: { target: 'x', readyAt: NOW } };
  assert.equal(L.normalize(raw, NOW).request, null);
});

test('request starts the wait; confirm is only possible inside the window', () => {
  const s = L.request(empty(), 'youtube', NOW);
  assert.deepEqual(s.request, { target: 'youtube', readyAt: NOW + L.WAIT_MS });
  const ready = NOW + L.WAIT_MS;
  assert.equal(L.canConfirm(s, ready - 1), false);
  assert.equal(L.canConfirm(s, ready), true);
  assert.equal(L.canConfirm(s, ready + L.CONFIRM_MS - 1), true);
  assert.equal(L.canConfirm(s, ready + L.CONFIRM_MS), false);
  assert.equal(L.confirm(s, ready - 1), s);
  assert.equal(L.confirm(s, ready + L.CONFIRM_MS), s);
});

test('confirm switches off for OFF_MS and clears the request', () => {
  const ready = NOW + L.WAIT_MS;
  const s = L.confirm(L.request(empty(), 'effects', NOW), ready);
  assert.equal(s.request, null);
  assert.equal(s.offUntil.effects, ready + L.OFF_MS);
  assert.equal(L.isOn(s, 'effects', ready), false);
  assert.equal(L.isOn(s, 'effects', ready + L.OFF_MS - 1), false);
  assert.equal(L.isOn(s, 'effects', ready + L.OFF_MS), true);
  assert.equal(L.isOn(s, 'youtube', ready), true);
});

test('only one request at a time; off targets cannot be requested; unknown refused', () => {
  const s = L.request(empty(), 'x', NOW);
  assert.equal(L.request(s, 'youtube', NOW + 1000), s);
  const off = L.confirm(s, NOW + L.WAIT_MS);
  assert.equal(L.request(off, 'x', NOW + L.WAIT_MS), off);
  const e = empty();
  assert.equal(L.request(e, 'bogus', NOW), e);
});

test('cancel clears the request', () => {
  const s = L.request(empty(), 'x', NOW);
  assert.equal(L.cancel(s).request, null);
  assert.equal(L.cancel(empty()).request, null);
});

test('turnOn is immediate and only touches its target', () => {
  const off = L.confirm(L.request(empty(), 'x', NOW), NOW + L.WAIT_MS);
  const now = NOW + L.WAIT_MS + 5;
  assert.equal(L.isOn(L.turnOn(off, 'x'), 'x', now), true);
  assert.equal(L.turnOn(off, 'youtube'), off);
});

test('nextChangeAt gives the earliest future change or null', () => {
  assert.equal(L.nextChangeAt(empty(), NOW), null);
  const s = L.request(empty(), 'x', NOW);
  const ready = NOW + L.WAIT_MS;
  assert.equal(L.nextChangeAt(s, NOW), ready);
  assert.equal(L.nextChangeAt(s, ready), ready + L.CONFIRM_MS);
  assert.equal(L.nextChangeAt(s, ready + L.CONFIRM_MS), null);
  const off = L.confirm(s, ready);
  assert.equal(L.nextChangeAt(off, ready), ready + L.OFF_MS);
  assert.equal(L.nextChangeAt(off, ready + L.OFF_MS), null);
});

test('inputs are never mutated', () => {
  const frozen = (o) => JSON.stringify(o);
  const a = L.request(empty(), 'x', NOW);
  const before = frozen(a);
  L.confirm(a, NOW + L.WAIT_MS);
  L.cancel(a);
  L.request(a, 'youtube', NOW);
  L.turnOn(a, 'x');
  assert.equal(frozen(a), before);
  const raw = { offUntil: { x: NOW + 5 * L.OFF_MS }, request: { target: 'youtube', readyAt: NOW } };
  const rawBefore = frozen(raw);
  L.normalize(raw, NOW);
  assert.equal(frozen(raw), rawBefore);
});
