// Shared blocker. Site files call SB.blocker.start(config).
// config: { id, homeUrl, isBlockedPage(url), hideSelectors[], blockVideos,
//           isExempt?(el), getVideoContainer?(video), videoSelectors?[], navEvents?[],
//           pageHideSelectors?[], shouldHide?(url) }
// hideSelectors always apply. pageHideSelectors apply only while shouldHide(url) is true
// for the current URL (they never apply without shouldHide).
// We only add our own elements and attributes. We never remove or move the site's.
(() => {
  const SB = (globalThis.SB ??= {});
  const MEDIA_EVENTS = ['play', 'playing', 'volumechange'];
  const MAX_PENDING = 300; // beyond this, do one full scan instead
  const MAX_CLIMB = 5;

  const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };
  const alive = () => safe(() => !!chrome.runtime.id, false);
  // Texts and language of our own elements. Falls back to English if the i18n layer is unavailable.
  const tr = (key, fallback) => safe(() => SB.page.t(key), fallback);
  const pageLang = () => safe(() => SB.page.lang(), 'en');
  const isMedia = (el) => el && (el.localName === 'video' || el.localName === 'audio');

  function start(config) {
    const pageSelectors = config.pageHideSelectors || [];
    let enabled = false;
    let style = null;
    let pageStyle = null;  // only when config.pageHideSelectors is non-empty
    let hiding = false;
    let overlay = null;
    let observer = null;
    let href = '';
    let pageBlocked = false;
    let scheduled = false;
    let fullScan = false;
    const pending = new Set();
    const blocked = new Map();   // video -> its hidden container
    const holders = new Map();   // container -> { placeholder, videos:Set }
    const mutedBefore = new WeakMap(); // media -> muted value before we touched it
    const pageMedia = new Set(); // media silenced because the whole page is blocked
    const navTargets = [];       // [target, eventName] pairs we listen on

    // ---------- helpers ----------
    function silence(el) {
      if (!mutedBefore.has(el)) mutedBefore.set(el, el.muted);
      if (!el.muted) el.muted = true;
      if (!el.paused) el.pause();
    }

    function restoreMuted(el) {
      if (!mutedBefore.has(el)) return;
      const was = mutedBefore.get(el);
      mutedBefore.delete(el);
      if (!was && el.muted) el.muted = false;
    }

    function silencePage(root) {
      const list = isMedia(root) ? [root] : [];
      if (root.querySelectorAll) list.push(...root.querySelectorAll('video,audio'));
      for (const el of list) { silence(el); pageMedia.add(el); }
    }

    // ---------- hiding by CSS ----------
    // One rule per selector: one invalid selector cannot break the others.
    function makeStyle(selectors) {
      const el = document.createElement('style');
      el.setAttribute('data-sb', 'style');
      el.textContent = selectors.map((s) => `${s}{display:none !important}`).join('\n');
      return el;
    }

    function addStyle() {
      if (!style || !style.isConnected) {
        style = makeStyle(config.hideSelectors);
        document.documentElement.appendChild(style);
      }
      if (pageSelectors.length && (!pageStyle || !pageStyle.isConnected)) {
        pageStyle = makeStyle(pageSelectors);
        pageStyle.media = hiding ? '' : 'not all';
        document.documentElement.appendChild(pageStyle);
      }
    }

    // Turn pageHideSelectors on or off for the current URL without recreating the style.
    function applyHiding(url) {
      hiding = !!config.shouldHide && safe(() => !!config.shouldHide(url), false);
      if (!pageStyle) return;
      if (hiding) pageStyle.removeAttribute('media');
      else pageStyle.media = 'not all';
    }

    // ---------- videos ----------
    // blocked: item -> { container, kind, depth }. An item is a <video> or an element
    // matching config.videoSelectors. kind: 'sel' | 'custom' | 'default'.
    const vsels = (config.videoSelectors || []).filter((s) =>
      safe(() => { document.documentElement.matches(s); return true; }, false));
    const watching = !!config.blockVideos || vsels.length > 0;
    const climbLimit = new WeakMap(); // video -> max climb after a container turned out too big

    // One combined selector, built once from the individually valid ones.
    const joined = vsels.join(',');

    const matchesSel = (el) => !!joined && safe(() => el.matches(joined), false);

    // Outermost ancestor-or-self matching any videoSelector. closest() hops straight
    // to the next match, so we never test every ancestor against every selector.
    function outermostMatch(el) {
      if (!joined) return null;
      let top = null;
      let n = el;
      while (n && n !== document.documentElement) {
        const m = safe(() => n.closest(joined), null);
        if (!m || m === document.documentElement) break;
        top = m;
        n = m.parentElement;
      }
      return top;
    }

    // True if the element holds any non-blank text. Stops at the first hit instead of
    // building the whole textContent string.
    function hasText(el) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) if (walker.currentNode.data.trim() !== '') return true;
      return false;
    }

    // Climb through wrappers that hold only this video: no text, no inputs.
    function defaultContainer(video, max) {
      let node = video;
      let depth = 0;
      for (; depth < max; depth++) {
        const parent = node.parentElement;
        if (!parent || parent === document.body || parent === document.documentElement) break;
        if (parent.querySelectorAll('video').length > 1) break;
        if (hasText(parent)) break;
        if (parent.querySelector('input,textarea,[contenteditable]')) break;
        node = parent;
      }
      return { container: node, kind: 'default', depth };
    }

    // Priority: videoSelectors match, then getVideoContainer, then the default climb.
    function pickContainer(video) {
      const m = vsels.length ? outermostMatch(video) : null;
      if (m) return { container: m, kind: 'sel', depth: 0 };
      const c = safe(() => config.getVideoContainer && config.getVideoContainer(video), null);
      if (c && c.nodeType === 1 && c.contains(video) &&
          c !== document.body && c !== document.documentElement) {
        return { container: c, kind: 'custom', depth: 0 };
      }
      return defaultContainer(video, climbLimit.has(video) ? climbLimit.get(video) : MAX_CLIMB);
    }

    function makePlaceholder() {
      const el = document.createElement('div');
      el.className = 'sb-placeholder';
      el.setAttribute('data-sb', 'placeholder');
      el.textContent = tr('page.placeholder', 'Video blocked');
      el.lang = pageLang();
      return el;
    }

    function placePlaceholder(container, holder) {
      const ph = holder.placeholder;
      if (ph.isConnected && ph.parentNode === container.parentNode) return;
      container.insertAdjacentElement('afterend', ph);
    }

    function blockItem(item, info) {
      const prev = blocked.get(item);
      if (prev && prev.container !== info.container) unblockItem(item);
      if (item.localName === 'video') {
        silence(item);
        item.setAttribute('data-sb-blocked', '');
      }
      blocked.set(item, info);
      let holder = holders.get(info.container);
      if (!holder) {
        holder = { placeholder: makePlaceholder(), items: new Set() };
        holders.set(info.container, holder);
        info.container.setAttribute('data-sb-hidden', '');
      }
      holder.items.add(item);
      placePlaceholder(info.container, holder);
    }

    function unblockItem(item) {
      const info = blocked.get(item);
      if (!info) return;
      blocked.delete(item);
      item.removeAttribute('data-sb-blocked');
      restoreMuted(item);
      const holder = holders.get(info.container);
      if (!holder) return;
      holder.items.delete(item);
      if (holder.items.size === 0) {
        info.container.removeAttribute('data-sb-hidden');
        holder.placeholder.remove();
        holders.delete(info.container);
      }
    }

    function exempt(el) {
      return safe(() => !!(config.isExempt && config.isExempt(el)), false);
    }

    function processVideo(video) {
      const info = pickContainer(video);
      const item = info.kind === 'sel' ? info.container : null;
      if (exempt(video) || (item && exempt(item))) {
        if (blocked.has(video)) unblockItem(video);
        return;
      }
      blockItem(video, info);
    }

    function processMatch(el) {
      if (exempt(el)) { if (blocked.has(el)) unblockItem(el); return; }
      blockItem(el, { container: el, kind: 'sel', depth: 0 });
    }

    // With blockVideos off, only videos inside a videoSelectors match are blocked.
    const wantsVideo = (v) => config.blockVideos || (vsels.length > 0 && !!outermostMatch(v));

    function scanVideos(root) {
      if (vsels.length) {
        const top = outermostMatch(root);
        if (top) processMatch(top);
        const found = safe(() => [...root.querySelectorAll(joined)], []);
        const seen = new Set();
        for (const el of found) {
          const t = outermostMatch(el);
          if (t && !seen.has(t)) { seen.add(t); processMatch(t); }
        }
      }
      if (root.localName === 'video' && wantsVideo(root)) processVideo(root);
      if (root.querySelectorAll) {
        for (const v of root.querySelectorAll('video')) if (wantsVideo(v)) processVideo(v);
      }
    }

    function wrapperGotContent(c) {
      return hasText(c) || !!c.querySelector('input,textarea,[contenteditable]');
    }

    // Undo damage from feeds that recycle or remove nodes, and from wrappers that
    // were empty when chosen but later got text or an input.
    function repair() {
      for (const [item, info] of [...blocked]) {
        if (!item.isConnected) { unblockItem(item); continue; }
        if (item.localName !== 'video') {
          // A selector match: still matching, and still the outermost one?
          if (!matchesSel(item) || outermostMatch(item) !== item) {
            unblockItem(item);
            const top = outermostMatch(item);
            if (top) processMatch(top);
          }
          continue;
        }
        if (!info.container.contains(item)) { unblockItem(item); processVideo(item); continue; }
        if (info.kind === 'sel') {
          if (!matchesSel(info.container) || outermostMatch(item) !== info.container) {
            unblockItem(item);
            processVideo(item);
          }
        } else if (vsels.length && outermostMatch(item)) {
          unblockItem(item);
          processVideo(item);
        } else if (info.kind === 'default' && info.container !== item &&
                   wrapperGotContent(info.container)) {
          // Shrink once and never grow again, so this cannot flap.
          climbLimit.set(item, Math.max(0, info.depth - 1));
          unblockItem(item);
          processVideo(item);
        }
      }
      for (const [container, holder] of holders) {
        if (!container.isConnected) { holder.placeholder.remove(); holders.delete(container); }
        else placePlaceholder(container, holder);
      }
    }

    // ---------- blocked page ----------
    function onKeydown(e) {
      // Keep keyboard focus on the overlay link while the page is blocked.
      if (e.key === 'Tab' && overlay) {
        e.preventDefault();
        overlay.querySelector('a').focus({ preventScroll: true });
      }
    }

    function focusOverlay() {
      if (overlay && overlay.isConnected) overlay.focus({ preventScroll: true });
    }

    // The overlay appears before the stored language is known, and the language can change later.
    function refreshTexts() {
      const lang = pageLang();
      if (overlay) {
        const [h, p, a] = overlay.children;
        h.textContent = tr('page.blocked.title', 'Blocked');
        p.textContent = tr('page.blocked.text', 'This page is blocked. Go back to what you were doing.');
        a.textContent = tr('page.blocked.home', 'Go to the home page');
        overlay.lang = lang;
      }
      for (const holder of holders.values()) {
        holder.placeholder.textContent = tr('page.placeholder', 'Video blocked');
        holder.placeholder.lang = lang;
      }
    }

    function showOverlay() {
      if (overlay && overlay.isConnected) return;
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sb-overlay';
        overlay.setAttribute('data-sb', 'overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'sb-overlay-title');
        overlay.tabIndex = -1;
        const h = document.createElement('h1');
        h.id = 'sb-overlay-title';
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.href = config.homeUrl;
        overlay.append(h, p, a);
        refreshTexts();
      }
      document.documentElement.appendChild(overlay);
      document.documentElement.setAttribute('data-sb-locked', '');
      document.addEventListener('keydown', onKeydown, true);
      focusOverlay();
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', focusOverlay, { once: true });
      }
    }

    function hideOverlay() {
      document.removeEventListener('keydown', onKeydown, true);
      document.documentElement.removeAttribute('data-sb-locked');
      if (overlay) { overlay.remove(); overlay = null; }
    }

    // ---------- URL / page state ----------
    function checkUrl() {
      if (location.href === href) return false;
      href = location.href;
      applyHiding(safe(() => new URL(href), null));
      const now = safe(() => !!config.isBlockedPage(new URL(href)), false);
      if (now) {
        pageBlocked = true;
        showOverlay();
      } else if (pageBlocked) {
        pageBlocked = false;
        hideOverlay();
        // The site may reuse its player element, so give the sound back.
        for (const el of pageMedia) restoreMuted(el);
        pageMedia.clear();
      }
      return true;
    }

    // ---------- work loop ----------
    function tick() {
      if (!alive()) { disable(); return; }
      if (!enabled) return;
      // Skip nodes that were removed again, or sit inside another pending node
      // (scanning the outer one already covers them).
      const nodes = [...pending].filter((n) => {
        if (!n.isConnected) return false;
        for (let a = n.parentElement; a; a = a.parentElement) if (pending.has(a)) return false;
        return true;
      });
      pending.clear();
      const full = fullScan;
      fullScan = false;
      const urlChanged = checkUrl();
      const roots = full || urlChanged ? [document.documentElement] : nodes;

      if (pageBlocked) {
        if (overlay && !overlay.isConnected) showOverlay();
        for (const el of pageMedia) if (!el.isConnected) pageMedia.delete(el);
        for (const n of roots) if (n.isConnected) silencePage(n);
      } else if (watching) {
        repair();
        for (const n of roots) if (n.isConnected) scanVideos(n);
      }
    }

    function schedule() {
      if (scheduled) return;
      scheduled = true;
      let done = false;
      let timer = 0;
      const run = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        scheduled = false;
        safe(tick);
      };
      requestAnimationFrame(run);
      timer = setTimeout(run, 150); // rAF does not run in background tabs
    }

    function onMutations(records) {
      let relevant = false;
      for (const r of records) {
        if (r.removedNodes.length) relevant = true;
        for (const n of r.addedNodes) {
          if (n.nodeType !== 1 || n.hasAttribute('data-sb')) continue; // ignore our own
          pending.add(n);
          relevant = true;
        }
      }
      if (pending.size > MAX_PENDING) { pending.clear(); fullScan = true; }
      if (relevant) schedule();
    }

    function onMediaEvent(e) {
      if (!enabled) return;
      const el = e.target;
      if (!isMedia(el)) return;
      if (pageBlocked) {
        if (!el.muted || !el.paused) { silence(el); pageMedia.add(el); }
        return;
      }
      if (el.localName !== 'video') return;
      if (blocked.has(el)) { if (!el.muted || !el.paused) silence(el); }
      else if (wantsVideo(el)) processVideo(el); // a video we had not seen yet
    }

    // ---------- on / off ----------
    function listen(target, name) {
      target.addEventListener(name, schedule);
      navTargets.push([target, name]);
    }

    function enable() {
      if (enabled) return;
      enabled = true;
      href = '';
      addStyle();
      checkUrl();
      if (!pageBlocked && watching) safe(() => scanVideos(document.documentElement));
      if (pageBlocked) safe(() => silencePage(document.documentElement));
      observer = new MutationObserver(onMutations);
      observer.observe(document.documentElement, { childList: true, subtree: true });
      for (const name of MEDIA_EVENTS) document.addEventListener(name, onMediaEvent, true);
      const nav = globalThis.navigation;
      if (nav && nav.addEventListener) {
        listen(nav, 'currententrychange');
        listen(nav, 'navigatesuccess');
      }
      listen(window, 'popstate');
      listen(window, 'hashchange');
      for (const name of config.navEvents || []) listen(document, name);
    }

    function disable() {
      if (!enabled) return;
      enabled = false;
      if (observer) { observer.disconnect(); observer = null; }
      for (const name of MEDIA_EVENTS) document.removeEventListener(name, onMediaEvent, true);
      for (const [target, name] of navTargets) target.removeEventListener(name, schedule);
      navTargets.length = 0;
      pending.clear();
      fullScan = false;
      if (style) { style.remove(); style = null; }
      if (pageStyle) { pageStyle.remove(); pageStyle = null; }
      hiding = false;
      for (const item of [...blocked.keys()]) unblockItem(item);
      for (const [container, holder] of holders) {
        container.removeAttribute('data-sb-hidden');
        holder.placeholder.remove();
      }
      holders.clear();
      hideOverlay();
      for (const el of pageMedia) restoreMuted(el);
      pageMedia.clear();
      pageBlocked = false;
      href = '';
    }

    const apply = (settings) => (settings.sites[config.id] !== false ? enable() : disable());

    // Hide first, then undo if the site turns out to be switched off.
    safe(enable);
    let gotChange = false;
    safe(() => SB.storage.onSettingsChanged((s) => { gotChange = true; safe(() => apply(s)); }));
    safe(() => SB.page.ready().then(() => safe(refreshTexts)));
    safe(() => SB.page.onChange(() => safe(refreshTexts)));
    safe(() => SB.storage.getSettings()
      .then((s) => { if (!gotChange) apply(s); })
      .catch(() => {}));
  }

  SB.blocker = { start };
})();
