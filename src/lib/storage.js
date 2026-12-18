// Settings stored in chrome.storage.local. Safe to load in content scripts,
// the popup and a service worker (no DOM access at load time). Needs lock.js first.
// Stored: { language, offUntil, request }. The sites / effectsEnabled values that readers
// get are computed from the lock state at the current time. There is no direct off path.
(() => {
  const SB = (globalThis.SB ??= {});
  const L = SB.lock;
  const KEY = 'settings';
  const LANGUAGES = ['en', 'az'];
  const MAX_TIMER_MS = 2 ** 31 - 1;

  SB.SITES = L.SITES;

  function parse(raw, now) {
    const lock = L.normalize(raw, now);
    const language = raw && LANGUAGES.includes(raw.language) ? raw.language : null;
    return { language, ...lock };
  }

  function view(stored, now) {
    return {
      sites: Object.fromEntries(L.SITES.map((id) => [id, L.isOn(stored, id, now)])),
      effectsEnabled: L.isOn(stored, 'effects', now),
      language: stored.language,
      offUntil: stored.offUntil,
      request: stored.request,
    };
  }

  async function load(now) {
    const data = await chrome.storage.local.get(KEY);
    return parse(data[KEY], now);
  }

  async function getSettings() {
    const now = Date.now();
    return view(await load(now), now);
  }

  // Writes run one after another so two quick changes cannot lose one.
  // change(stored, now) returns the new stored state.
  let queue = Promise.resolve();
  function update(change) {
    const run = async () => {
      const now = Date.now();
      const next = change(await load(now), now);
      await chrome.storage.local.set({
        [KEY]: { language: next.language, offUntil: next.offUntil, request: next.request },
      });
      return view(next, now);
    };
    const result = queue.then(run);
    queue = result.catch(() => {});
    return result;
  }

  function checkTarget(target) {
    if (L.TARGETS.includes(target)) return null;
    return Promise.reject(new Error('Unknown target: ' + target));
  }

  function requestOff(target) {
    return checkTarget(target) || update((s, now) => ({ ...s, ...L.request(s, target, now) }));
  }
  function cancelOff() {
    return update((s) => ({ ...s, ...L.cancel(s) }));
  }
  function confirmOff() {
    return update((s, now) => ({ ...s, ...L.confirm(s, now) }));
  }
  function turnOn(target) {
    return checkTarget(target) || update((s) => ({ ...s, ...L.turnOn(s, target) }));
  }
  function setLanguage(language) {
    if (language !== null && !LANGUAGES.includes(language)) {
      return Promise.reject(new Error('Unknown language: ' + language));
    }
    return update((s) => ({ ...s, language }));
  }

  const signature = (s, canConfirm) => JSON.stringify([s, canConfirm]);

  // Calls back on any relevant change, also when time alone changes the computed values.
  function onSettingsChanged(callback) {
    let active = true;
    let timer = null;
    let last = null;

    const alive = () => {
      try { return !!(chrome.runtime && chrome.runtime.id); } catch { return false; }
    };

    function emit(stored, now) {
      const settings = view(stored, now);
      const sig = signature(settings, L.canConfirm(stored, now));
      if (sig === last) return;
      last = sig;
      callback(settings);
    }

    function schedule(stored, now) {
      clearTimeout(timer);
      timer = null;
      const at = L.nextChangeAt(stored, now);
      if (at === null) return;
      timer = setTimeout(recheck, Math.min(Math.max(at - now, 0) + 50, MAX_TIMER_MS));
    }

    async function recheck() {
      if (!active || !alive()) return;
      try {
        const now = Date.now();
        const stored = await load(now);
        if (!active) return;
        emit(stored, now);
        schedule(stored, now);
      } catch { /* extension context invalidated or storage unavailable */ }
    }

    const listener = (changes, area) => {
      if (!active || area !== 'local' || !changes[KEY]) return;
      const now = Date.now();
      const stored = parse(changes[KEY].newValue, now);
      emit(stored, now);
      schedule(stored, now);
    };

    const onVisible = () => { if (!document.hidden) recheck(); };

    try {
      chrome.storage.onChanged.addListener(listener);
    } catch { return () => {}; }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);

    // State that existed before subscribing: remember it silently and set the timer.
    load(Date.now()).then((stored) => {
      if (!active) return;
      const now = Date.now();
      if (last === null) last = signature(view(stored, now), L.canConfirm(stored, now));
      schedule(stored, now);
    }).catch(() => {});

    return () => {
      active = false;
      clearTimeout(timer);
      try { chrome.storage.onChanged.removeListener(listener); } catch { /* invalidated */ }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisible);
      }
    };
  }

  SB.storage = {
    getSettings, onSettingsChanged, requestOff, cancelOff, confirmOff, turnOn, setLanguage,
  };
})();
