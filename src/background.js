// Service worker: owns the daily usage state (chrome.storage.local key "usage").
// Content scripts only send heartbeats and choices. They never write usage.
// No alarms: heartbeats drive everything and timer.normalize handles midnight and restarts.
importScripts('/src/lib/lock.js', '/src/lib/storage.js', '/src/lib/timer.js', '/src/lib/escalation.js');

(() => {
  const { SB } = globalThis;
  const T = SB.timer;
  const E = SB.escalation;
  const KEY = 'usage';

  // All read-modify-write runs one at a time, and one failure never jams the queue.
  let queue = Promise.resolve();
  function enqueue(job) {
    const result = queue.then(job);
    queue = result.catch(() => {});
    return result;
  }

  async function load(now) {
    const data = await chrome.storage.local.get(KEY);
    return T.normalize(data[KEY], now);
  }
  const save = (state) => chrome.storage.local.set({ [KEY]: state });

  // The reply every content-script request gets. Effects are [] during safe time or when
  // switched off, but the stored list is kept so they come back afterwards.
  function reply(state, now, effectsOn = true) {
    return {
      totalMs: state.totalMs,
      nudgeDue: T.isNudgeDue(state, now),
      safeUntil: state.safeUntil,
      questionnairesLeft: T.questionnairesLeft(state),
      canEarn: T.canEarn(state, now),
      dismissals: state.dismissals,
      effects: effectsOn && !T.isSafe(state, now) ? state.effects : [],
    };
  }

  // Effects for `state`, or the state itself when nothing changes (no needless writes).
  function withEffects(state, dismissed) {
    const effects = E.nextEffects({
      current: state.effects, totalMs: state.totalMs, dismissals: state.dismissals,
      dismissed, random: Math.random,
    });
    return effects.join() === state.effects.join() ? state : { ...state, effects };
  }

  // Each handler gets the current state and returns { state?, ... } (state = new state to save).
  const handlers = {
    async 'sb:tick'(msg, state, now) {
      const settings = await SB.storage.getSettings();
      if (settings.sites[msg.site] === false) return { state: T.stop(state), quiet: true };
      // A popup is open in that tab: nothing counts, but the nudge stays due and the reply is normal.
      if (msg.paused === true) return state.lastTick ? { state: T.stop(state) } : {};
      const ticked = T.tick(state, { now, site: msg.site });
      return { state: settings.effectsEnabled ? withEffects(ticked, false) : ticked };
    },
    async 'sb:stop'(msg, state) {
      return { state: T.stop(state) };
    },
    // A second dismissal of the same nudge (two tabs, double click) changes nothing.
    async 'sb:dismiss'(msg, state, now) {
      if (!T.isNudgeDue(state, now)) return {};
      const dismissed = T.recordDismissal(state);
      const settings = await SB.storage.getSettings();
      return { state: settings.effectsEnabled ? withEffects(dismissed, true) : dismissed };
    },
    async 'sb:earn'(msg, state, now) {
      return T.isNudgeDue(state, now) && T.canEarn(state, now)
        ? { state: T.grantSafeTime(state, now) }
        : {};
    },
  };

  function process(type, msg) {
    return enqueue(async () => {
      const now = Date.now();
      const state = await load(now);
      const out = await handlers[type](msg, state, now);
      const next = out.state || state;
      if (out.state) await save(next);
      const r = reply(next, now, (await SB.storage.getSettings()).effectsEnabled);
      if (out.quiet) r.nudgeDue = false;
      return r;
    });
  }

  const NEEDS_SITE = new Set(['sb:tick', 'sb:dismiss', 'sb:earn']);
  const UNCOUNTED_SITE = 'youtube'; // never counted, even if a message claims it

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!sender || sender.id !== chrome.runtime.id) return false;
    if (!sender.tab || !Number.isInteger(sender.tab.id)) return false;
    if (sender.frameId !== undefined && sender.frameId !== 0) return false;
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return false;

    if (msg.type === 'sb:leave') {
      chrome.tabs.remove(sender.tab.id).then(
        () => sendResponse({ ok: true }),
        () => sendResponse({ ok: false })
      );
      return true;
    }
    if (!Object.hasOwn(handlers, msg.type)) return false;
    if (NEEDS_SITE.has(msg.type) && (!SB.SITES.includes(msg.site) || msg.site === UNCOUNTED_SITE)) return false;

    process(msg.type, msg).then(sendResponse, () => sendResponse(null));
    return true;
  });
})();
