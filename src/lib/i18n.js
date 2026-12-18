// Translations: English and Azerbaijani. Safe without chrome (tests) and in a service worker.
// Strings are added by other files with SB.i18n.add({ en: {key: text}, az: {...} }).
(() => {
  const SB = (globalThis.SB ??= {});
  const LANGS = ['en', 'az'];
  const strings = { en: {}, az: {} };

  // An explicit choice wins, else Azerbaijani if the browser is, else English.
  function resolve(language, uiLanguage) {
    if (LANGS.includes(language)) return language;
    return typeof uiLanguage === 'string' && uiLanguage.toLowerCase().startsWith('az') ? 'az' : 'en';
  }

  function browserLanguage() {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
        return chrome.i18n.getUILanguage();
      }
    } catch { /* invalidated */ }
    return typeof navigator !== 'undefined' ? navigator.language : '';
  }

  let current = resolve(null, browserLanguage());
  const listeners = new Set();

  function add(byLang) {
    for (const lang of LANGS) Object.assign(strings[lang], byLang && byLang[lang]);
  }

  function t(key, params) {
    const text = strings[current][key] ?? strings.en[key] ?? key;
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name]) : m));
  }

  // Sets the language from a stored choice (null = automatic); calls listeners on change.
  function use(language) {
    const next = resolve(language, browserLanguage());
    if (next === current) return;
    current = next;
    for (const cb of [...listeners]) cb(current);
  }

  function onChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  let ready = Promise.resolve();
  const storage = SB.storage;
  if (storage && typeof chrome !== 'undefined' && chrome.storage) {
    ready = storage.getSettings().then((s) => use(s.language), () => {});
    try { storage.onSettingsChanged((s) => use(s.language)); } catch { /* invalidated */ }
  }

  SB.i18n = { LANGS, add, t, lang: () => current, resolve, use, ready, onChange };
})();
