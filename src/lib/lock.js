// Friction for switching things off. Pure: time is passed in and inputs are never mutated.
// State: { offUntil: {target: timestamp}, request: null | {target, readyAt} }.
// Switching off = request, wait WAIT_MS, then confirm within CONFIRM_MS. It lasts OFF_MS.
// Switching on is immediate.
(() => {
  const SB = (globalThis.SB ??= {});

  const SITES = ['youtube', 'instagram', 'facebook', 'linkedin', 'x'];
  const TARGETS = [...SITES, 'effects'];
  const MIN = 60 * 1000;
  const WAIT_MS = 10 * MIN;
  const CONFIRM_MS = 10 * MIN;
  const OFF_MS = 60 * MIN;
  const SLACK_MS = MIN; // tolerance for small clock corrections

  const isTime = (v) => typeof v === 'number' && Number.isFinite(v);

  // Tolerates missing or corrupt data, drops expired entries, and drops entries that are
  // too far ahead (the clock was moved back); the safe direction is "on".
  function normalize(raw, now) {
    const offUntil = {};
    let request = null;
    if (raw && typeof raw === 'object') {
      if (raw.offUntil && typeof raw.offUntil === 'object') {
        for (const target of TARGETS) {
          const t = raw.offUntil[target];
          if (isTime(t) && t > now && t <= now + OFF_MS + SLACK_MS) offUntil[target] = t;
        }
      }
      const r = raw.request;
      if (r && typeof r === 'object' && TARGETS.includes(r.target) && isTime(r.readyAt)
          && !offUntil[r.target]) {
        if (r.readyAt + CONFIRM_MS > now && r.readyAt <= now + WAIT_MS + SLACK_MS) {
          request = { target: r.target, readyAt: r.readyAt };
        }
      }
    }
    return { offUntil, request };
  }

  const isOn = (state, target, now) => !(state.offUntil[target] > now);

  // Starts the wait. Refused (same state) if another request is live or the target is off.
  function request(state, target, now) {
    if (!TARGETS.includes(target)) return state;
    if (state.request || !isOn(state, target, now)) return state;
    return { ...state, request: { target, readyAt: now + WAIT_MS } };
  }

  const cancel = (state) => (state.request ? { ...state, request: null } : state);

  const canConfirm = (state, now) =>
    !!state.request && state.request.readyAt <= now && now < state.request.readyAt + CONFIRM_MS;

  function confirm(state, now) {
    if (!canConfirm(state, now)) return state;
    return {
      offUntil: { ...state.offUntil, [state.request.target]: now + OFF_MS },
      request: null,
    };
  }

  function turnOn(state, target) {
    if (!(target in state.offUntil)) return state;
    const offUntil = { ...state.offUntil };
    delete offUntil[target];
    return { ...state, offUntil };
  }

  // The earliest future time at which isOn, canConfirm or expiry changes, or null.
  function nextChangeAt(state, now) {
    const times = Object.values(state.offUntil);
    if (state.request) times.push(state.request.readyAt, state.request.readyAt + CONFIRM_MS);
    const future = times.filter((t) => t > now);
    return future.length ? Math.min(...future) : null;
  }

  SB.lock = {
    SITES, TARGETS, WAIT_MS, CONFIRM_MS, OFF_MS,
    normalize, request, cancel, canConfirm, confirm, turnOn, isOn, nextChangeAt,
  };
})();
