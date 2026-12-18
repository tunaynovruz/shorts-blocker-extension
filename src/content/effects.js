// Page effects (v3). Called from each site file: SB.effects.start(siteId).
// The background decides WHICH effects are on (each nudge reply carries `effects`).
// This file only shows them, and takes every one back without a reload.
//
// Rules: CSS only. Site elements get data-sb-fx-* attributes, nothing else: no moved,
// removed or created elements, no inline styles. See src/styles/effects.css.
//
// To add an effect: add one object to EFFECT_LIST (and its name to EFFECTS in
// src/lib/escalation.js), then its CSS keyed on html[data-sb-fx~="name"].
//   isAvailable(ctx)  can it work on this page right now?
//   apply(ctx)        runs when the effect starts and again after every feed change,
//                     so it must be safe to repeat and must cover new posts
//   revert(ctx)       takes the effect away completely
// ctx: { posts, images, live(), rules(name, css), settling(), later() }
(function () {
  const SB = (globalThis.SB ??= {});
  if (SB.effects) return;

  const cfg = {
    debounceMs: 300, maxWaitMs: 2000, settleMs: 450, maxPosts: 150,
    vanishMs: 4000, lockMs: 10000, freeMs: 20000,
  };

  // ---------- per-site feed posts ----------
  // Stable hooks only: element names, roles, data attributes. The outermost match wins,
  // so a post never contains another post (comments, quoted posts, wrapper + inner).
  const SITES = {
    youtube: {
      posts: [
        'ytd-rich-item-renderer', 'ytd-video-renderer', 'ytd-compact-video-renderer',
        'ytd-grid-video-renderer', 'yt-lockup-view-model',
        'ytm-rich-item-renderer', 'ytm-video-with-context-renderer', 'ytm-compact-video-renderer',
      ].join(','),
      skip: /^\/(?:watch|shorts|live_chat|embed)(?:\/|$)/i,   // never beside a video being watched
    },
    instagram: { posts: 'main article' },
    facebook: { posts: '[role="main"] [role="article"], [data-pagelet^="FeedUnit"]' },
    linkedin: {
      posts: [
        '[data-urn^="urn:li:activity"]', '[data-id^="urn:li:activity"]', 'div.feed-shared-update-v2',
        'main [role="listitem"]:has(a[href*="/feed/update/"])',
      ].join(','),
      skip: /\/apply(?:\/|$)|^\/(?:learning|jobs\/application)(?:\/|$)/i,
    },
    // X positions each row with `transform`, so a row is the unit (not the article in it).
    x: { posts: '[data-testid="cellInnerDiv"]:has(article[data-testid="tweet"]), article[data-testid="tweet"]' },
  };

  // Pages where nothing is ever touched.
  const SKIP_PAGE = /^\/(?:messages?|messaging|direct|inbox|chat|settings|login|logout|signin|signup|accounts?|checkpoint|payments?|checkout|billing|i\/(?:chat|flow))(?:\/|$)/i;

  const EDITOR = [
    'textarea', '[role="textbox"]', '[contenteditable]:not([contenteditable="false"])',
    'input:not([type="checkbox"],[type="radio"],[type="button"],[type="submit"],[type="hidden"],[type="file"],[type="image"],[type="range"],[type="color"],[type="reset"])',
  ].join(',');
  // Never affected, and never part of a post: our own UI, dialogs, messages, editors.
  const ZONES = [
    '[data-sb]', 'dialog', '[role="dialog"]', '[aria-modal="true"]', EDITOR,
    '[data-testid="DMDrawer"]', '[data-testid="DmActivityContainer"]', '[class*="msg-overlay"]',
    '#player', 'ytd-player',
  ].join(',');
  const INTERACTIVE = EDITOR + ',button,a[href],select,summary,video,audio,[role="button"],[role="link"],' +
    '[role="menuitem"],[role="option"],[role="tab"],[role="slider"],[role="combobox"],[role="listbox"],' +
    '[role="checkbox"],[role="radio"],[role="switch"],[role="searchbox"],[role="spinbutton"]';

  const A = (n) => 'data-sb-fx-' + n;
  const POST = A('post'), IMG = A('img'), ROT = A('rot'), ID = A('id'), GONE = A('gone'), COVER = A('cover');
  const ELEMENT_ATTRS = [POST, IMG, ROT, ID, GONE, COVER];
  const ON = 'data-sb-fx-on';     // on <html>: effects are showing (removed while typing)
  const TOKENS = 'data-sb-fx';    // on <html>: names of the active effects
  const LANG = 'data-sb-lang';    // on <html>: language of the "Back to work" cover (CSS picks the text)

  const root = document.documentElement;
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  const stripAttr = (attr) => document.querySelectorAll(`[${attr}]`).forEach((el) => el.removeAttribute(attr));
  const stripEl = (el) => ELEMENT_ATTRS.forEach((a) => el.removeAttribute(a));
  const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } };

  // ---------- engine state ----------
  let site = null;
  let started = false;
  let enabled = null;            // site on AND effects on; null until settings are read
  let requested = [];            // names from the background
  let active = [];               // names actually applied (after substitution)
  let suspended = false;         // the user is typing
  let ctx = null;
  let changedAt = 0;
  let observer = null;
  let timer = 0;
  let firstAt = 0;
  let lastHref = '';
  const unsubs = [];
  const listeners = [];
  const live = () => !!(enabled && !suspended && active.length);

  // ---------- one adopted style sheet for computed rules (no inline styles, CSP safe) ----------
  const rules = {};
  let sheet = null;
  function setRules(name, css) {
    if (!css && !(name in rules)) return;
    if (css) rules[name] = css; else delete rules[name];
    const text = Object.values(rules).join('\n');
    if (!sheet && text) {
      sheet = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    if (sheet) sheet.replaceSync(text);
  }
  function dropSheet() {
    for (const k of Object.keys(rules)) delete rules[k];
    if (!sheet) return;
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
    sheet = null;
  }

  // ---------- finding posts and images ----------
  const hasText = (ed) => ('value' in ed ? ed.value : ed.textContent).trim() !== '';

  function eligible(post) {
    if (post.closest(ZONES)) return false;
    const focus = document.activeElement;
    if (focus && post.contains(focus) && focus.matches(EDITOR)) return false;
    for (const ed of post.querySelectorAll(EDITOR)) if (hasText(ed)) return false;
    return true;
  }

  function findPosts() {
    const out = [];
    for (const el of document.querySelectorAll(site.posts)) {
      const parent = el.parentElement;
      if (parent && parent.closest(site.posts)) continue; // nested: the outer one is the post
      if (eligible(el)) out.push(el);
      if (out.length >= cfg.maxPosts) break;
    }
    return out;
  }

  // Measure an image once per source. Small ones (avatars, icons, emoji) are not "post images".
  const sizes = new WeakMap();
  function isBigImage(img) {
    if (!img.complete || !img.naturalWidth) return false;
    const src = img.currentSrc || img.src;
    const known = sizes.get(img);
    if (known && known.src === src) return known.big;
    const w = img.offsetWidth, h = img.offsetHeight;   // layout size: ignores scale and rotate
    if (!w || !h) return false;                         // not laid out yet: ask again later
    const big = w >= 120 && h >= 80;
    sizes.set(img, { src, big });
    return big;
  }

  function findImages(posts) {
    const out = [];
    for (const post of posts) {
      for (const img of post.querySelectorAll('img')) {
        if (!img.closest(EDITOR) && isBigImage(img)) out.push(img);
      }
    }
    return out;
  }

  function buildCtx() {
    const posts = findPosts();
    const images = findImages(posts);
    // Marks follow the current list. Recycled nodes that no longer qualify lose theirs.
    const postSet = new Set(posts), imgSet = new Set(images);
    document.querySelectorAll(`[${POST}]`).forEach((el) => { if (!postSet.has(el)) stripEl(el); });
    document.querySelectorAll(`[${IMG}]`).forEach((el) => { if (!imgSet.has(el)) stripEl(el); });
    for (const p of posts) if (!p.hasAttribute(POST)) p.setAttribute(POST, '');
    for (const i of images) if (!i.hasAttribute(IMG)) i.setAttribute(IMG, '');
    return { posts, images, live, rules: setRules, settling, later: schedule };
  }
  const settling = () => Date.now() - changedAt < cfg.settleMs;

  // ---------- the effects ----------
  const lock = { on: false, blocking: false, timer: 0, note: null };
  const gone = { timer: 0 };
  const applied = new WeakMap(); // shuffled post -> {x, y} currently applied
  let shuffled = new Set();
  let shuffleId = 0;
  let shuffledAt = 0;
  const idOf = new WeakMap();
  const covers = new WeakMap();  // image -> {src, wrapper}

  // Where a pair of neighbouring posts must go to trade places. a comes first. Because the
  // pair keeps the same total space, heights may differ and still nothing overlaps.
  function swapDeltas(a, b) {
    // A gap bigger than normal (e.g. shrunk posts) is fine; a big one means something sits between.
    const maxGap = (size) => Math.max(48, 0.8 * size);
    const gapY = b.top - a.bottom;
    const overX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    if (overX > 0.6 * Math.min(a.width, b.width) && gapY > -4 && gapY < maxGap(Math.min(a.height, b.height))) {
      return [{ x: 0, y: b.height + gapY }, { x: 0, y: -(a.height + gapY) }];
    }
    const gapX = b.left - a.right;
    const overY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    const ratio = a.width / b.width;
    if (overY > 0.6 * Math.min(a.height, b.height) && gapX > -4 && gapX < maxGap(Math.min(a.width, b.width)) && ratio > 0.8 && ratio < 1.25) {
      return [{ x: b.width + gapX, y: 0 }, { x: -(a.width + gapX), y: 0 }];
    }
    return null;
  }

  function baseRect(el) {
    const r = el.getBoundingClientRect(), p = applied.get(el) || { x: 0, y: 0 };
    return { left: r.left - p.x, right: r.right - p.x, top: r.top - p.y, bottom: r.bottom - p.y, width: r.width, height: r.height };
  }

  function planShuffle(c) {
    // Wait for other effects' transitions (and our own) to end before measuring.
    if (c.settling() || Date.now() - shuffledAt < cfg.settleMs) { c.later(); return; }
    const vh = innerHeight, next = new Map();
    for (let i = 0; i + 1 < c.posts.length; i += 2) {
      let a = c.posts[i], b = c.posts[i + 1];
      let ra = baseRect(a), rb = baseRect(b);
      if (ra.bottom < -vh || ra.top > 2 * vh) continue;  // off-screen posts can wait
      if (rb.top < ra.top - 4 || (Math.abs(rb.top - ra.top) < 4 && rb.left < ra.left)) { [a, b, ra, rb] = [b, a, rb, ra]; }
      const d = swapDeltas(ra, rb);
      if (d) { next.set(a, d[0]); next.set(b, d[1]); }
    }
    const same = next.size === shuffled.size && [...next].every(([el, d]) => {
      const p = applied.get(el);
      return p && Math.abs(p.x - d.x) < 1 && Math.abs(p.y - d.y) < 1;
    });
    if (same) return;
    for (const el of shuffled) if (!next.has(el)) { el.removeAttribute(ID); applied.delete(el); }
    let css = '';
    for (const [el, d] of next) {
      if (!idOf.has(el)) idOf.set(el, ++shuffleId);
      const id = idOf.get(el), x = Math.round(d.x), y = Math.round(d.y);
      applied.set(el, { x, y });
      el.setAttribute(ID, id);
      css += `html[${ON}][${TOKENS}~="shuffle"] [${ID}="${id}"]{translate:${x}px ${y}px !important}\n`;
    }
    shuffled = new Set(next.keys());
    shuffledAt = Date.now();
    c.rules('shuffle', css);
  }

  function vanishOne() {
    if (!live() || document.hidden || !ctx) return;
    const vh = innerHeight;
    const inView = ctx.posts.filter((p) => {
      const r = p.getBoundingClientRect();
      return r.bottom > 0 && r.top < vh && r.height > 40;
    });
    const hidden = inView.filter((p) => p.hasAttribute(GONE)).length;
    if (inView.length < 2 || hidden >= Math.floor(inView.length / 2)) return;  // never an empty screen
    const candidates = inView.filter((p) =>
      !p.hasAttribute(GONE) && !p.contains(document.activeElement) && !p.matches(':hover,:focus-within'));
    if (candidates.length) candidates[Math.floor(Math.random() * candidates.length)].setAttribute(GONE, '');
  }

  // Scroll lock: wheel, touch and scroll keys are stopped on the page (never overflow
  // changes). Typing, text boxes, dialogs, messages and our own UI keep working.
  const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);
  const exempt = (e) => {
    const t = e.target;
    return !(t instanceof Element) ? false : !!t.closest(ZONES) || !!document.querySelector('dialog[open],[aria-modal="true"]');
  };
  const blocking = () => lock.blocking && live();
  function onWheel(e) { if (blocking() && !e.ctrlKey && !exempt(e)) e.preventDefault(); }
  function onTouch(e) { if (blocking() && e.touches.length < 2 && !exempt(e)) e.preventDefault(); }
  function onKey(e) {
    if (!blocking() || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !SCROLL_KEYS.has(e.key)) return;
    const t = e.target;
    if (t instanceof Element && (t.closest(INTERACTIVE) || t.closest(ZONES))) return;
    if (!exempt(e)) e.preventDefault();
  }
  function showNote(on) {
    if (!on) { if (lock.note) lock.note.remove(); lock.note = null; return; }
    if (lock.note) return;
    const n = document.createElement('div');
    n.setAttribute('data-sb', 'fx-note');
    n.setAttribute('role', 'status');
    n.textContent = noteText();
    n.lang = pageLang();
    lock.note = n;
    root.append(n);
  }
  function lockPhase() {
    lock.blocking = !lock.blocking;
    showNote(lock.blocking);
    lock.timer = setTimeout(lockPhase, lock.blocking ? cfg.lockMs : cfg.freeMs);
  }

  const imageEffect = (name, apply = () => {}, revert = () => {}) =>
    ({ name, isAvailable: (c) => c.images.length > 0, apply, revert });

  // Wrapper to put the cover on: the nearest ancestor that is about the image's own size.
  function coverWrapper(img, post) {
    const src = img.currentSrc || img.src, known = covers.get(img);
    if (known && known.src === src) return known.wrapper;
    const iw = img.offsetWidth, ih = img.offsetHeight;
    if (!iw || !ih) return null;                        // not laid out yet: do not cache
    let wrapper = null;
    for (let p = img.parentElement, i = 0; p && p !== post && i < 3 && !wrapper; p = p.parentElement, i++) {
      const w = p.offsetWidth, h = p.offsetHeight;
      if (getComputedStyle(p).display !== 'inline' && w <= iw * 1.2 && h <= ih * 1.2 &&
          w >= iw * 0.9 && h >= ih * 0.9) wrapper = p;
    }
    covers.set(img, { src, wrapper });
    return wrapper;
  }

  const EFFECT_LIST = [
    imageEffect('rotate',
      (c) => c.images.forEach((img) => {
        const b = String(hash(img.currentSrc || img.src) % 8);
        if (img.getAttribute(ROT) !== b) img.setAttribute(ROT, b);
      }),
      () => stripAttr(ROT)),
    {
      name: 'shuffle',
      isAvailable: (c) => c.posts.length >= 2,
      apply: planShuffle,
      revert(c) {
        stripAttr(ID);
        for (const el of shuffled) applied.delete(el);
        shuffled = new Set();
        c.rules('shuffle', '');
      },
    },
    {
      name: 'vanish',
      isAvailable: (c) => c.posts.length >= 2,
      apply() { if (!gone.timer) gone.timer = setInterval(vanishOne, cfg.vanishMs); },
      revert() { clearInterval(gone.timer); gone.timer = 0; stripAttr(GONE); },
    },
    {
      name: 'scroll-lock',
      isAvailable: () => true,
      apply() {
        if (lock.on) return;
        lock.on = true;
        addEventListener('wheel', onWheel, { capture: true, passive: false });
        addEventListener('touchmove', onTouch, { capture: true, passive: false });
        addEventListener('keydown', onKey, true);
        lock.blocking = false;
        lockPhase();
      },
      revert() {
        if (!lock.on) return;
        lock.on = false;
        clearTimeout(lock.timer);
        lock.blocking = false;
        showNote(false);
        removeEventListener('wheel', onWheel, true);
        removeEventListener('touchmove', onTouch, true);
        removeEventListener('keydown', onKey, true);
      },
    },
    imageEffect('grayscale'),
    imageEffect('blur'),
    { name: 'shrink', isAvailable: (c) => c.posts.length > 0, apply() {}, revert() {} },
    imageEffect('cover',
      (c) => {
        const wrappers = new Set();
        for (const img of c.images) {
          const post = img.closest(`[${POST}]`);
          const w = coverWrapper(img, post);
          if (!w) continue;
          wrappers.add(w);
          if (!w.hasAttribute(COVER)) w.setAttribute(COVER, getComputedStyle(w).position === 'static' ? 'rel' : '');
        }
        document.querySelectorAll(`[${COVER}]`).forEach((el) => { if (!wrappers.has(el)) el.removeAttribute(COVER); });
      },
      () => stripAttr(COVER)),
  ];
  const byName = Object.fromEntries(EFFECT_LIST.map((e) => [e.name, e]));

  // ---------- choosing what to apply ----------
  // An unavailable effect is replaced by another available one that is not already used.
  // The search starts at a spot picked from the name, so the answer is the same every time.
  function resolve(names, c) {
    const out = [], used = new Set(names);
    for (const name of names) {
      if (byName[name].isAvailable(c)) { out.push(name); continue; }
      const start = hash(name) % EFFECT_LIST.length;
      for (let i = 0; i < EFFECT_LIST.length; i++) {
        const e = EFFECT_LIST[(start + i) % EFFECT_LIST.length];
        if (!used.has(e.name) && e.isAvailable(c)) { out.push(e.name); used.add(e.name); break; }
      }
    }
    return out;
  }

  const pageExcluded = () =>
    SKIP_PAGE.test(location.pathname) || (site.skip && site.skip.test(location.pathname)) ||
    !!document.querySelector('input[type="password"]');

  function schedule() {
    if (!firstAt) firstAt = Date.now();
    clearTimeout(timer);
    timer = setTimeout(refresh, Date.now() - firstAt > cfg.maxWaitMs ? 0 : cfg.debounceMs);
  }

  function observe(on) {
    if (on && !observer) {
      observer = new MutationObserver(schedule);   // childList only: our attribute changes never loop
      observer.observe(document.body || root, { childList: true, subtree: true });
      addEventListener('scroll', onScroll, { passive: true, capture: true });  // inner scrollers too
      addEventListener('resize', schedule, { passive: true });
    } else if (!on && observer) {
      observer.disconnect();
      observer = null;
      removeEventListener('scroll', onScroll, true);
      removeEventListener('resize', schedule);
    }
  }
  function onScroll() { if (active.includes('shuffle')) schedule(); }

  // Take everything away at once.
  function deactivate() {
    clearTimeout(timer); timer = 0; firstAt = 0;
    observe(false);
    const c = ctx || { posts: [], images: [], live, rules: setRules, settling, later() {} };
    for (const name of active) { try { byName[name].revert(c); } catch (e) { /* keep going */ } }
    active = [];
    ctx = null;
    document.querySelectorAll(ELEMENT_ATTRS.map((a) => `[${a}]`).join(',')).forEach(stripEl);
    dropSheet();
    root.removeAttribute(ON);
    root.removeAttribute(TOKENS);
    root.removeAttribute(LANG);
  }

  // Language of our own texts: the cover (a CSS attribute) and the "Scrolling paused" note.
  const pageLang = () => { try { return SB.page.lang(); } catch (e) { return 'en'; } };
  const noteText = () => { try { return SB.page.t('page.note'); } catch (e) { return 'Scrolling paused'; } };
  function refreshLang() {
    if (root.hasAttribute(TOKENS)) root.setAttribute(LANG, pageLang());   // only while effects are active
    if (lock.note) { lock.note.textContent = noteText(); lock.note.lang = pageLang(); }
  }

  function refresh() {
    timer = 0; firstAt = 0;
    lastHref = location.href;
    if (!enabled || requested.length === 0 || pageExcluded()) { if (active.length || root.hasAttribute(ON)) deactivate(); return; }
    if (suspended) return;                       // restored when typing stops
    ctx = buildCtx();
    const next = resolve(requested, ctx);
    const before = active.join();
    for (const name of active) if (!next.includes(name)) byName[name].revert(ctx);
    active = next;
    if (active.join() !== before) changedAt = Date.now();
    root.setAttribute(TOKENS, active.join(' '));
    root.setAttribute(LANG, pageLang());
    root.setAttribute(ON, '');
    for (const name of active) byName[name].apply(ctx);
    observe(true);
  }

  // ---------- typing ----------
  function checkTyping() {
    const typing = !!(SB.nudge && typeof SB.nudge.isTyping === 'function' && SB.nudge.isTyping());
    if (typing === suspended) return;
    suspended = typing;
    if (typing) { root.removeAttribute(ON); showNote(false); }   // the next phase brings the note back
    else { changedAt = Date.now(); refresh(); }
  }

  // ---------- public ----------
  const sameList = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);

  function set(names) {
    const next = [...new Set(Array.isArray(names) ? names : [])].filter((n) => byName[n]);
    if (sameList(next, requested)) return;   // the usual case, once a second: nothing to do
    requested = next;
    refresh();
  }

  function clear() {
    requested = [];
    deactivate();
  }

  function shutdown() {
    started = false;
    unsubs.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
    listeners.splice(0).forEach(([t, n, f, o]) => t.removeEventListener(n, f, o));
    clear();
  }

  function onState(reply) {
    if (!alive()) { shutdown(); return; }
    try {
      checkTyping();
      if (location.href !== lastHref) schedule();
      set(reply && reply.effects);
    } catch (e) {
      if (!alive()) shutdown();
    }
  }

  function onSettings(s) {
    enabled = s.sites[site.id] !== false && s.effectsEnabled !== false;
    if (!enabled) deactivate(); else refresh();
  }

  function start(siteId) {
    if (started || window.top !== window || !SITES[siteId]) return;
    started = true;
    site = { id: siteId, ...SITES[siteId] };
    lastHref = location.href;

    if (SB.storage) {
      SB.storage.getSettings().then(onSettings, () => onSettings({ sites: {}, effectsEnabled: true }));
      try { unsubs.push(SB.storage.onSettingsChanged(onSettings)); } catch (e) { /* ignore */ }
    } else {
      enabled = true;
    }
    try {
      unsubs.push(SB.page.onChange(refreshLang));
      SB.page.ready().then(() => { if (started) refreshLang(); });
    } catch (e) { /* the language stays English */ }
    if (SB.nudge && typeof SB.nudge.onState === 'function') unsubs.push(SB.nudge.onState(onState));
    // Heartbeats (so onState) stop on some pages, so notice navigation ourselves:
    // YouTube's own event, back/forward, and a cheap URL check once a second.
    const nav = () => { if (location.href !== lastHref) schedule(); };
    for (const [t, n] of [[document, 'yt-navigate-finish'], [window, 'popstate']]) {
      t.addEventListener(n, nav);
      listeners.push([t, n, nav, false]);
    }
    const poll = setInterval(nav, 1000);
    unsubs.push(() => clearInterval(poll));
    // Typing starts: suspend before the next frame, not at the next heartbeat.
    for (const n of ['keydown', 'compositionstart']) {
      const f = () => setTimeout(checkTyping, 0);
      addEventListener(n, f, true);
      listeners.push([window, n, f, true]);
    }
  }

  SB.effects = { start, set, clear, config: cfg, names: EFFECT_LIST.map((e) => e.name) };
})();
