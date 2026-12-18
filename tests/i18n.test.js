const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/lib/i18n.js');
const I = globalThis.SB.i18n;

test('resolve: explicit choice wins, else the browser language, else English', () => {
  assert.equal(I.resolve('en', 'az-AZ'), 'en');
  assert.equal(I.resolve('az', 'en-US'), 'az');
  assert.equal(I.resolve(null, 'az'), 'az');
  assert.equal(I.resolve(null, 'AZ-az'), 'az');
  assert.equal(I.resolve(null, 'en-US'), 'en');
  assert.equal(I.resolve(null, undefined), 'en');
  assert.equal(I.resolve('de', 'tr'), 'en');
  assert.equal(I.resolve('de', 'az'), 'az');
});

test('t uses the current language, then English, then the key', () => {
  I.add({ en: { hello: 'Hello', only_en: 'Only English' }, az: { hello: 'Salam' } });
  I.use('en');
  assert.equal(I.t('hello'), 'Hello');
  I.use('az');
  assert.equal(I.lang(), 'az');
  assert.equal(I.t('hello'), 'Salam');
  assert.equal(I.t('only_en'), 'Only English');
  assert.equal(I.t('missing_key'), 'missing_key');
});

test('t fills {name} placeholders and keeps unknown ones', () => {
  I.add({ en: { greet: 'Hi {name}, {n} left, {name}!' }, az: {} });
  I.use('en');
  assert.equal(I.t('greet', { name: 'Ana', n: 0 }), 'Hi Ana, 0 left, Ana!');
  assert.equal(I.t('greet', { name: 'Ana' }), 'Hi Ana, {n} left, Ana!');
  assert.equal(I.t('greet'), 'Hi {name}, {n} left, {name}!');
});

test('add merges without dropping earlier strings; later wins', () => {
  I.add({ en: { a: '1' }, az: {} });
  I.add({ en: { b: '2', a: '3' } });
  I.use('en');
  assert.equal(I.t('a'), '3');
  assert.equal(I.t('b'), '2');
});

test('onChange fires on a real change only and can unsubscribe', () => {
  I.use('en');
  const seen = [];
  const off = I.onChange((l) => seen.push(l));
  I.use('en');
  I.use('az');
  I.use('az');
  off();
  I.use('en');
  assert.deepEqual(seen, ['az']);
});

test('LANGS and ready exist', () => {
  assert.deepEqual(I.LANGS, ['en', 'az']);
  assert.ok(I.ready && typeof I.ready.then === 'function');
});
