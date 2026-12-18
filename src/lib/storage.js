// Settings stored in chrome.storage.local. Safe to load in content scripts,
// the popup and a service worker (no DOM access at load time).
(() => {
  const SB = (globalThis.SB ??= {});
  const KEY = 'settings';

  SB.SITES = ['youtube', 'instagram', 'facebook', 'linkedin', 'x'];

  function defaults() {
    return {
      sites: Object.fromEntries(SB.SITES.map((id) => [id, true])),
      effectsEnabled: true,
    };
  }

  // Merge stored (possibly partial or odd) data over the defaults.
  function merge(raw) {
    const out = defaults();
    if (raw && typeof raw === 'object') {
      if (raw.sites && typeof raw.sites === 'object') {
        for (const id of SB.SITES) {
          if (typeof raw.sites[id] === 'boolean') out.sites[id] = raw.sites[id];
        }
      }
      if (typeof raw.effectsEnabled === 'boolean') out.effectsEnabled = raw.effectsEnabled;
    }
    return out;
  }

  async function getSettings() {
    const data = await chrome.storage.local.get(KEY);
    return merge(data[KEY]);
  }

  // Writes run one after another so two quick toggles cannot lose one.
  let queue = Promise.resolve();
  function update(change) {
    const run = async () => {
      const settings = await getSettings();
      change(settings);
      await chrome.storage.local.set({ [KEY]: settings });
    };
    const result = queue.then(run);
    queue = result.catch(() => {});
    return result;
  }

  function setSiteEnabled(siteId, enabled) {
    if (!SB.SITES.includes(siteId)) return Promise.reject(new Error('Unknown site: ' + siteId));
    return update((s) => { s.sites[siteId] = !!enabled; });
  }

  function setEffectsEnabled(enabled) {
    return update((s) => { s.effectsEnabled = !!enabled; });
  }

  function onSettingsChanged(callback) {
    const listener = (changes, area) => {
      if (area !== 'local' || !changes[KEY]) return;
      callback(merge(changes[KEY].newValue));
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  SB.storage = { getSettings, setSiteEnabled, setEffectsEnabled, onSettingsChanged };
})();
