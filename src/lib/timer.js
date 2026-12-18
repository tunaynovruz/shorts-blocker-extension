// Pure time-tracking logic. No chrome.*, no DOM. State is JSON-serializable.
(function () {
  const SB = (globalThis.SB ??= {});

  const NUDGE_EVERY_MS = 60000;
  const SAFE_MS = 180000;
  const MAX_QUESTIONNAIRES = 3;
  const MAX_GAP_MS = 5000;
  const MAX_EFFECTS = 4;

  const pad = (n) => String(n).padStart(2, '0');

  // Local calendar day, e.g. "2026-03-09".
  function dayKey(now) {
    const d = new Date(now);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function createState(now) {
    return {
      day: dayKey(now),
      totalMs: 0,
      perSite: {},
      lastTick: null,
      sinceNudgeMs: 0,
      safeUntil: 0,
      questionnairesUsed: 0,
      dismissals: 0,
      effects: [],
    };
  }

  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
  const count = (v, max = Infinity) => Math.min(Math.floor(num(v)), max);

  // Accepts anything that was read from storage. Returns a clean state for today.
  // Any day mismatch (past or future, e.g. clock moved back) starts a fresh day.
  function normalize(state, now) {
    const fresh = createState(now);
    if (!state || typeof state !== 'object' || state.day !== fresh.day) return fresh;

    const perSite = {};
    if (state.perSite && typeof state.perSite === 'object') {
      for (const [site, ms] of Object.entries(state.perSite)) {
        if (num(ms) > 0) perSite[site] = ms;
      }
    }
    const lt = state.lastTick;
    const lastTick =
      lt && typeof lt === 'object' && Number.isFinite(lt.at) && typeof lt.site === 'string'
        ? { at: lt.at, site: lt.site }
        : null;

    return {
      day: fresh.day,
      totalMs: num(state.totalMs),
      perSite,
      lastTick,
      sinceNudgeMs: num(state.sinceNudgeMs),
      // A safeUntil further away than one grant can only come from a clock that moved back.
      safeUntil: Math.min(num(state.safeUntil), now + SAFE_MS),
      questionnairesUsed: count(state.questionnairesUsed, MAX_QUESTIONNAIRES),
      dismissals: count(state.dismissals),
      effects: Array.isArray(state.effects)
        ? state.effects.filter((n) => typeof n === 'string' && n).slice(0, MAX_EFFECTS)
        : [],
    };
  }

  const copy = (s) => ({
    ...s,
    perSite: { ...s.perSite },
    lastTick: s.lastTick && { ...s.lastTick },
    effects: [...(s.effects || [])],
  });

  // One heartbeat from a visible, focused tab on `site`.
  function tick(state, { now, site }) {
    const s = copy(normalize(state, now));
    const prev = s.lastTick;
    const gap = prev ? now - prev.at : 0;

    if (prev && gap > 0 && gap <= MAX_GAP_MS) {
      s.totalMs += gap;
      s.perSite[prev.site] = (s.perSite[prev.site] || 0) + gap;
      // Part of the gap that fell inside safe time does not feed the nudge timer.
      const safePart = Math.max(0, Math.min(now, s.safeUntil) - prev.at);
      s.sinceNudgeMs += gap - Math.min(gap, safePart);
    }
    s.lastTick = { at: now, site };
    return s;
  }

  function stop(state) {
    return { ...copy(state), lastTick: null };
  }

  const isSafe = (state, now) => now < state.safeUntil;
  const isNudgeDue = (state, now) => state.sinceNudgeMs >= NUDGE_EVERY_MS && !isSafe(state, now);
  const resetNudge = (state) => ({ ...copy(state), sinceNudgeMs: 0 });
  const recordDismissal = (state) => ({
    ...copy(state),
    dismissals: state.dismissals + 1,
    sinceNudgeMs: 0,
  });
  const questionnairesLeft = (state) => Math.max(0, MAX_QUESTIONNAIRES - state.questionnairesUsed);
  const canEarn = (state, now) => questionnairesLeft(state) > 0 && !isSafe(state, now);

  function grantSafeTime(state, now) {
    const s = normalize(state, now);
    if (!canEarn(s, now)) return copy(s);
    return {
      ...copy(s),
      safeUntil: now + SAFE_MS,
      questionnairesUsed: s.questionnairesUsed + 1,
      sinceNudgeMs: 0,
    };
  }

  SB.timer = {
    NUDGE_EVERY_MS, SAFE_MS, MAX_QUESTIONNAIRES, MAX_GAP_MS,
    dayKey, createState, normalize, tick, stop, isSafe, isNudgeDue,
    resetNudge, recordDismissal, questionnairesLeft, canEarn, grantSafeTime,
  };
})();
