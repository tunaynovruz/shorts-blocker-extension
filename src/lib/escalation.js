// Pure rules for how many page effects to use, and which ones.
(function () {
  const SB = (globalThis.SB ??= {});

  const TEN_MIN = 10 * 60000;
  const FIVE_MIN = 5 * 60000;
  const MAX_EFFECTS = 4;

  function effectCount({ totalMs, dismissals }) {
    if (totalMs >= TEN_MIN) {
      return Math.min(MAX_EFFECTS, 2 + Math.floor((totalMs - TEN_MIN) / FIVE_MIN));
    }
    return dismissals >= 1 ? 1 : 0;
  }

  // Unbiased Fisher-Yates shuffle on a copy.
  function shuffle(list, random) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(random() * (i + 1)));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Distinct names; names in `previous` are used only when there is no other choice.
  function pickEffects({ available, count, previous = [], random }) {
    const names = [...new Set(available)];
    const avoid = new Set(previous);
    const fresh = shuffle(names.filter((n) => !avoid.has(n)), random);
    const old = shuffle(names.filter((n) => avoid.has(n)), random);
    return [...fresh, ...old].slice(0, Math.max(0, count));
  }

  // Every effect name, in the order effects.js lists them.
  const EFFECTS = ['rotate', 'shuffle', 'vanish', 'scroll-lock', 'grayscale', 'blur', 'shrink', 'cover'];

  // The effects to show now. After a dismissal the set is replaced by a fresh one that
  // avoids the current effects where possible. Otherwise the current effects stay, and
  // only the missing ones are added (count grew) or the extra ones dropped (count shrank).
  function nextEffects({ current = [], totalMs, dismissals, dismissed = false, random }) {
    const count = effectCount({ totalMs, dismissals });
    if (dismissed) return pickEffects({ available: EFFECTS, count, previous: current, random });
    const keep = [...new Set(current)].filter((n) => EFFECTS.includes(n)).slice(0, count);
    const add = pickEffects({
      available: EFFECTS.filter((n) => !keep.includes(n)),
      count: count - keep.length,
      random,
    });
    return [...keep, ...add];
  }

  SB.escalation = { EFFECTS, effectCount, pickEffects, nextEffects };
})();
