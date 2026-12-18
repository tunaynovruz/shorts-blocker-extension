const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/lib/questions.js');
const Q = globalThis.SB.questions;

const MIN = 60000;
const LANGS = ['en', 'az'];
const purposeOf = (q) => q.purpose || 'both';
// Seeded generator; warmed up because LCG outputs for small seeds start out tiny.
const rnd = (seed) => {
  const next = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 5; i++) next();
  return next;
};

test('content size and shape, in every language', () => {
  for (const lang of LANGS) {
    const list = Q.list[lang];
    assert.ok(Q.messages[lang].length >= 15 && list.length >= 35, lang);
    assert.equal(new Set(list.map((q) => q.id)).size, list.length, 'ids are unique');
    for (const q of list) {
      assert.ok(['text', 'copy', 'choice'].includes(q.type));
      assert.ok(['earn', 'off', 'both'].includes(purposeOf(q)));
      assert.ok(q.prompt.length > 0);
      if (q.type === 'text') assert.ok(q.minLength >= 10);
      if (q.type === 'copy') assert.ok(q.text.length > 0);
      if (q.type === 'choice') assert.ok(q.options.length >= 2);
    }
    for (const t of ['text', 'copy', 'choice']) assert.ok(list.some((q) => q.type === t));
  }
});

test('languages match: same ids, types, purposes, option counts and message count', () => {
  assert.equal(Q.messages.az.length, Q.messages.en.length);
  assert.deepEqual(Q.list.az.map((q) => q.id), Q.list.en.map((q) => q.id));
  Q.list.en.forEach((en, i) => {
    const az = Q.list.az[i];
    assert.equal(az.type, en.type, en.id);
    assert.equal(purposeOf(az), purposeOf(en), en.id);
    assert.equal(!!az.text, !!en.text, en.id);
    assert.equal(az.minLength, en.minLength, en.id);
    if (en.options) assert.equal(az.options.length, en.options.length, en.id);
    assert.equal(az.prompt.includes('{minutes}'), en.prompt.includes('{minutes}'), en.id);
  });
});

test('azerbaijani uses its own spelling, not the English or Turkish', () => {
  const az = JSON.stringify([Q.messages.az, Q.list.az]).replaceAll('{minutes}', '');
  for (const w of ['dakika', 'şimdi', 'gerek', 'minute']) assert.ok(!az.includes(w), w);
  assert.ok(/[əıöüşçğİ]/.test(az));
});

test('purposes: earn and off pools differ, general questions serve both', () => {
  for (const lang of LANGS) {
    const ids = (purpose) => Q.pick({ count: 1000, random: rnd(2), totalMs: 0, lang, purpose }).map((q) => q.id);
    const earn = ids('earn'), off = ids('off'), def = ids(undefined);
    assert.deepEqual(def.slice().sort(), earn.slice().sort(), 'earn is the default');
    const offOnly = Q.list[lang].filter((q) => purposeOf(q) === 'off').map((q) => q.id);
    const earnOnly = Q.list[lang].filter((q) => purposeOf(q) === 'earn').map((q) => q.id);
    assert.ok(offOnly.length >= 10 && earnOnly.length >= 3);
    assert.ok(offOnly.every((id) => off.includes(id) && !earn.includes(id)));
    assert.ok(earnOnly.every((id) => earn.includes(id) && !off.includes(id)));
    assert.ok(off.length > offOnly.length, 'general questions are in the off pool too');
    // Only earn questions may mention the 3 extra minutes.
    for (const q of Q.pick({ count: 1000, random: rnd(2), totalMs: 0, lang, purpose: 'off' })) {
      assert.ok(!/\b3\b/.test(JSON.stringify(q)), q.id);
    }
    assert.ok(off.length >= 10);
  }
});

test('tone: nothing from the forbidden topics', () => {
  const en = JSON.stringify([Q.messages.en, Q.list.en]).toLowerCase();
  for (const w of ['worthless', 'ugly', 'stupid', 'idiot', 'suicide', 'die', 'death', 'depress', 'hate yourself', 'lonely']) {
    assert.ok(!new RegExp(`\\b${w}`).test(en), w);
  }
  const az = JSON.stringify([Q.messages.az, Q.list.az]).toLowerCase();
  for (const w of ['dəyərsiz', 'çirkin', 'axmaq', 'intihar', 'ölüm', 'ölmək', 'depress', 'tənha']) {
    assert.ok(!new RegExp(`(^|[^a-zəıöüşçğ])${w}`).test(az), w);
  }
});

test('pick returns distinct questions of the requested count', () => {
  for (const lang of LANGS) {
    for (let seed = 1; seed < 40; seed++) {
      const qs = Q.pick({ count: 5, random: rnd(seed), totalMs: 8 * MIN, lang });
      assert.equal(qs.length, 5);
      assert.equal(new Set(qs.map((q) => q.id)).size, 5);
    }
    const earnCount = Q.list[lang].filter((q) => purposeOf(q) !== 'off').length;
    assert.equal(Q.pick({ count: 1000, random: rnd(1), totalMs: MIN, lang }).length, earnCount);
  }
  assert.deepEqual(Q.pick({ count: 0, random: rnd(1), totalMs: 0 }), []);
});

test('under a minute, questions that mention the total are left out', () => {
  for (const lang of LANGS) {
    for (const purpose of ['earn', 'off']) {
      const qs = Q.pick({ count: 1000, random: rnd(6), totalMs: 59000, lang, purpose });
      assert.ok(qs.length >= 10);
      assert.ok(qs.every((q) => !/\b0\b/.test(q.prompt + (q.text || ''))), lang);
    }
    const withTotal = Q.pick({ count: 1000, random: rnd(6), totalMs: MIN, lang });
    assert.ok(withTotal.length > Q.pick({ count: 1000, random: rnd(6), totalMs: 0, lang }).length);
  }
});

test('language defaults to English and unknown languages fall back to it', () => {
  const a = Q.pick({ count: 1000, random: rnd(4), totalMs: 0 });
  const b = Q.pick({ count: 1000, random: rnd(4), totalMs: 0, lang: 'xx' });
  assert.deepEqual(a, b);
  assert.equal(Q.pickMessage(() => 0, 3 * MIN), Q.pickMessage(() => 0, 3 * MIN, 'en'));
});

test('different random values give different selections', () => {
  const ids = (s) => Q.pick({ count: 5, random: rnd(s), totalMs: 0 }).map((q) => q.id).join();
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map(ids)).size > 1);
});

test('placeholders are filled, with singular and plural', () => {
  const all = (totalMs, lang) => Q.pick({ count: 1000, random: rnd(3), totalMs, lang });
  for (const lang of LANGS) {
    for (const totalMs of [0, MIN, 8 * MIN + 59000]) {
      assert.ok(!JSON.stringify(all(totalMs, lang)).includes('{minutes}'));
    }
  }
  const withMin = Q.list.en.filter((q) => q.prompt.includes('{minutes}'));
  assert.ok(withMin.length > 0);
  const one = all(MIN, 'en').find((q) => q.id === withMin[0].id).prompt;
  assert.ok(one.includes('1 minute') && !one.includes('1 minutes'));
  const eight = all(8 * MIN + 59000, 'en').find((q) => q.id === withMin[0].id).prompt;
  assert.ok(eight.includes('8 minutes'));
  assert.equal(all(5 * MIN, 'en').find((q) => q.id === 'c2').text, 'I have already wasted 5 minutes today.');
});

test('placeholders in azerbaijani: number plus "dəqiqə", no plural suffix', () => {
  const find = (totalMs, id) => Q.pick({ count: 1000, random: rnd(3), totalMs, lang: 'az' }).find((q) => q.id === id);
  assert.ok(find(8 * MIN + 59000, 't2').prompt.includes('8 dəqiqə'));
  assert.ok(find(MIN, 't2').prompt.includes('1 dəqiqə') && !find(MIN, 't2').prompt.includes('dəqiqələr'));
  assert.equal(find(5 * MIN, 'c2').text, 'Bu gün artıq 5 dəqiqə itirmişəm.');
  assert.ok(Q.pickMessage(() => 0, 8 * MIN, 'az').includes('8 dəqiqə'));
  assert.ok(!Q.pickMessage(() => 0, 0, 'az').includes('minute'));
});

test('messages: pickMessage picks by random and fills placeholders', () => {
  for (const lang of LANGS) {
    const unit = lang === 'az' ? (n) => `${n} dəqiqə` : (n) => (n === 1 ? '1 minute' : `${n} minutes`);
    const msgs = Q.messages[lang];
    assert.equal(Q.pickMessage(() => 0, 3 * MIN, lang), msgs[0].replaceAll('{minutes}', unit(3)));
    assert.equal(Q.pickMessage(() => 0.9999999, MIN, lang), msgs.at(-1).replaceAll('{minutes}', unit(1)));
    for (const m of msgs) assert.ok(m.length < 100, 'short');
    const seen = new Set();
    for (let s = 1; s < 60; s++) seen.add(Q.pickMessage(rnd(s), 2 * MIN, lang));
    assert.ok(seen.size > 5);
    assert.ok([...seen].every((m) => !m.includes('{')));
  }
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

test('copy answers: trimmed, case-insensitive, repeated spaces and curly quotes tolerated', () => {
  const q = { id: 'c', type: 'copy', prompt: 'p', text: 'I am choosing to waste 3 more minutes.' };
  assert.equal(Q.isValidAnswer(q, '  i AM choosing to waste 3 more minutes.  '), true);
  assert.equal(Q.isValidAnswer(q, 'I am choosing  to   waste 3 more minutes.'), true);
  assert.equal(Q.isValidAnswer(q, 'I am choosing to waste 3 more minutes'), false);
  assert.equal(Q.isValidAnswer(q, 'I am choosing to waste 4 more minutes.'), false);
  assert.equal(Q.isValidAnswer(q, ''), false);
  const quote = { id: 'q', type: 'copy', prompt: 'p', text: 'It\'s "fine"' };
  assert.equal(Q.isValidAnswer(quote, 'It\u2019s \u201Cfine\u201D'), true);
  assert.equal(Q.isValidAnswer({ ...quote, text: 'It\u2019s fine' }, "It's fine"), true);
});

test('copy answers in azerbaijani: İ/i and I/ı, plain Latin typing, still rejects other words', () => {
  const q = { id: 'c', type: 'copy', prompt: 'p', text: 'İşim gözləyə bilər, ıştırak etdim.' };
  assert.equal(Q.isValidAnswer(q, 'işim gözləyə bilər, ıştırak etdim.'), true);
  assert.equal(Q.isValidAnswer(q, 'İŞİM GÖZLƏYƏ BİLƏR, IŞTIRAK ETDİM.'), true);
  assert.equal(Q.isValidAnswer(q, 'Isim gozleye biler, ishtirak etdim.'), false, 'sh is a different word');
  assert.equal(Q.isValidAnswer(q, 'Isim gozleye biler, istirak etdim.'), true, 'plain Latin keyboard');
  assert.equal(Q.isValidAnswer(q, 'isim  gozleye   biler, istirak etdim.'), true);
  assert.equal(Q.isValidAnswer(q, 'İşim gözləyə bilməz, ıştırak etdim.'), false);
  const g = { id: 'g', type: 'copy', prompt: 'p', text: 'Çağdaş ürək və dağ' };
  assert.equal(Q.isValidAnswer(g, 'cagdas urek ve dag'), true);
  assert.equal(Q.isValidAnswer(g, 'ÇAĞDAŞ ÜRƏK VƏ DAĞ'), true);
  assert.equal(Q.isValidAnswer(g, 'cagdas urek ve dagi'), false);
});

test('every copy question in both languages accepts its own text and a plain-Latin version', () => {
  for (const lang of LANGS) {
    for (const q of Q.pick({ count: 1000, random: rnd(8), totalMs: 4 * MIN, lang, purpose: 'earn' })
      .concat(Q.pick({ count: 1000, random: rnd(8), totalMs: 4 * MIN, lang, purpose: 'off' })).filter((x) => x.type === 'copy')) {
      assert.equal(Q.isValidAnswer(q, q.text), true, q.id);
      const plain = q.text.replace(/[əƏ]/g, 'e').replace(/[ıİ]/g, 'i').replace(/[öÖ]/g, 'o')
        .replace(/[üÜ]/g, 'u').replace(/[şŞ]/g, 's').replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g');
      assert.equal(Q.isValidAnswer(q, plain), true, q.id);
    }
  }
});

test('choice answers: every option is accepted, other values are not', () => {
  for (const lang of LANGS) {
    for (const q of Q.list[lang].filter((x) => x.type === 'choice')) {
      for (const o of q.options) assert.equal(Q.isValidAnswer(q, o), true);
      assert.equal(Q.isValidAnswer(q, 'something else'), false);
      assert.equal(Q.isValidAnswer(q, ''), false);
    }
  }
});

test('picked questions validate with their filled text', () => {
  const find = (lang) => Q.pick({ count: 100, random: rnd(9), totalMs: 4 * MIN, lang }).find((x) => x.id === 'c8');
  assert.equal(Q.isValidAnswer(find('en'), 'these 4 minutes were not my best idea.'), true);
  assert.equal(Q.isValidAnswer(find('az'), 'bu 4 deqiqe en yaxsi fikrim deyildi.'), true);
});

test('pick does not mutate the question list or share objects with it', () => {
  const before = JSON.stringify(Q.list);
  for (const lang of LANGS) {
    const qs = Q.pick({ count: 100, random: rnd(5), totalMs: 7 * MIN, lang });
    qs.forEach((q) => { q.prompt = 'changed'; if (q.options) q.options.push('x'); });
  }
  assert.equal(JSON.stringify(Q.list), before);
});
