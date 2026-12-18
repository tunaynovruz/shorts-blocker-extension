// "Go back to work" popup and questionnaire. Called from each site file: SB.nudge.start(siteId).
// Heartbeats go to the background worker, which owns all time. Nothing here is stored.
// The UI lives in a shadow root and is built without innerHTML (Trusted Types safe).
(function () {
  const SB = (globalThis.SB ??= {});
  if (SB.nudge) return;

  const cfg = { tickMs: 1000, typingIdleMs: 10000, waitMs: 5000, questions: 5, toastMs: 4000 };
  const BLOCKED_OVERLAY = '[data-sb="overlay"]'; // the full-page "Blocked" overlay from blocker.js
  const GUARDED = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'drop',
    'dragover', 'copy', 'cut', 'compositionstart', 'compositionupdate', 'compositionend',
    'focus', 'blur', 'focusin', 'focusout',
    'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu',
    'touchstart', 'touchend', 'touchcancel'];
  const SCROLLERS = ['wheel', 'touchmove']; // listened to non-passively so they can be cancelled
  const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);

  const MAX_RAISES = 5; // per popup

  let snoozeUntil = 0;       // after giving up on a stubborn page, wait before showing again

  let siteId = null;
  let started = false;
  let dead = false;
  let enabled = null;        // null until settings are read
  let counting = false;      // did we send a tick that no stop has followed yet
  let busy = false;          // a tick is in flight
  let state = null;          // last reply from the background
  let ui = null;             // the open popup, if any
  let opening = false;
  let lastKeyAt = 0;
  let composingAt = 0;
  let composing = false;
  let intervalId = 0;
  let toastTimer = 0;
  let toastHost = null;
  const listeners = new Set();
  const cleanups = [];

  // ---------- small helpers ----------
  const isBlockedPageShown = () => !!document.querySelector(BLOCKED_OVERLAY);

  function el(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === false || v == null) continue;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k === 'onclick') e.addEventListener('sb-activate', v); // see guard(): clicks are re-sent
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kids);
    return e;
  }

  // Texts come from src/i18n/page.js. An open popup uses ui.lang, so a questionnaire keeps its language.
  const tt = (key, params) => SB.page.t(key, params, ui ? ui.lang : undefined);

  function deepActive() {
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  const TEXT_INPUTS = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number', '']);
  function isEditable(e) {
    if (!e || (ui && ui.host.contains(e))) return false;
    if (e.tagName === 'TEXTAREA') return true;
    if (e.tagName === 'INPUT') return TEXT_INPUTS.has((e.getAttribute('type') || '').toLowerCase());
    return e.isContentEditable || e.getAttribute('role') === 'textbox';
  }

  // True while the user is in the middle of writing something. Hook for v3 effects too.
  function isTyping() {
    const now = Date.now();
    if (composing && now - composingAt < 30000) return true;
    return isEditable(deepActive()) && now - lastKeyAt < cfg.typingIdleMs;
  }

  // ---------- talking to the background ----------
  function shutdown() {
    if (dead) return;
    dead = true;
    clearInterval(intervalId);
    for (const f of cleanups.splice(0)) { try { f(); } catch (e) { /* ignore */ } }
    closeUi(false);
    removeToast();
    listeners.clear();
  }

  async function send(message) {
    if (dead) return null;
    try {
      if (!chrome.runtime || !chrome.runtime.id) throw new Error('Extension context invalidated.');
      const r = await chrome.runtime.sendMessage(message);
      return r && typeof r === 'object' ? r : null;
    } catch (err) {
      if (!chrome.runtime || !chrome.runtime.id || /context invalidated/i.test(String(err && err.message))) shutdown();
      return null; // e.g. the worker was restarting: the next tick tries again
    }
  }

  function applyReply(r) {
    if (!r || dead || typeof r.nudgeDue !== 'boolean') return;
    state = r;
    for (const cb of [...listeners]) { try { cb(r); } catch (e) { /* ignore */ } }
    if (r.nudgeDue) {
      if (!ui) maybeShow();
    } else if (ui && (ui.view === 'nudge' || r.safeUntil > Date.now())) {
      // Resolved elsewhere. An open questionnaire stays unless safe time has begun.
      closeUi(true);
    }
  }

  // ---------- heartbeat ----------
  // A normal YouTube video page (www or m): no counting and no popup while it is open.
  const isYouTubeWatchPage = () => siteId === 'youtube' && location.pathname === '/watch';

  const isActive = () =>
    enabled === true && !isYouTubeWatchPage() && document.visibilityState === 'visible' && document.hasFocus() && !isBlockedPageShown();

  function stopCounting() {
    if (!counting) return;
    counting = false;
    send({ type: 'sb:stop' });
  }

  async function pulse() {
    if (dead) return;
    if (enabled === false || (ui && (isBlockedPageShown() || isYouTubeWatchPage()))) closeUi(false);
    if (!isActive()) { stopCounting(); return; }
    if (busy) return;
    busy = true;
    counting = true;
    try {
      applyReply(await send({ type: 'sb:tick', site: siteId, paused: !!ui }));
    } finally {
      busy = false;
    }
  }

  // ---------- popup ----------
  async function maybeShow() {
    if (opening || ui || dead || Date.now() < snoozeUntil || !state || !state.nudgeDue || !isActive() || isTyping()) return;
    opening = true;
    try {
      if (document.fullscreenElement) {
        try { await document.exitFullscreen(); } catch (e) { /* show anyway */ }
      }
      // Things may have changed while we waited.
      if (ui || dead || !state || !state.nudgeDue || !isActive() || isTyping()) return;
      openUi();
    } finally {
      opening = false;
    }
  }

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .root {
      --bg: #ffffff; --text: #1a1c20; --muted: #4b5060; --line: #c9ccd3;
      --accent: #1d4ed8; --on-accent: #ffffff; --focus: #1d4ed8; --error: #b42318;
      font: 16px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
      color: var(--text);
    }
    @media (prefers-color-scheme: dark) {
      .root {
        --bg: #1b1d22; --text: #eceef2; --muted: #b0b5c0; --line: #4a4e5a;
        --accent: #7ba3ff; --on-accent: #0b1220; --focus: #a9c3ff; --error: #ff9a90;
      }
    }
    dialog {
      position: fixed; inset: 0; margin: auto; box-sizing: border-box;
      width: min(440px, calc(100% - 32px)); max-width: none; height: fit-content; max-height: calc(100% - 32px);
      overflow: auto; overscroll-behavior: contain; pointer-events: auto;
      padding: 20px; border-radius: 12px; border: 1px solid var(--line);
      background: var(--bg); color: var(--text);
    }
    dialog::backdrop { background: rgba(0, 0, 0, 0.6); }
    dialog:focus { outline: none; }
    h2 { margin: 0 0 8px; font-size: 20px; line-height: 1.3; font-weight: 650; }
    p { margin: 0 0 12px; }
    .muted { color: var(--muted); font-size: 14px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; align-items: center; }
    button {
      font: inherit; font-weight: 600; min-height: 44px; padding: 8px 14px; flex: 1 1 auto; min-width: 0;
      border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--text); cursor: pointer;
    }
    button.primary { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
    button[aria-disabled="true"] { opacity: 0.55; cursor: not-allowed; }
    button:focus-visible, textarea:focus-visible, input:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
    textarea, input[type="text"] {
      display: block; width: 100%; margin-top: 8px; padding: 8px 10px; font: inherit;
      color: var(--text); background: transparent; border: 1px solid var(--line); border-radius: 8px;
    }
    textarea { min-height: 84px; resize: vertical; }
    .quote { margin: 8px 0 0; padding: 8px 10px; border-left: 4px solid var(--accent); font-weight: 600; }
    fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
    legend { padding: 0; margin-bottom: 8px; font-weight: 600; }
    .choice { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; }
    .choice input { margin: 4px 0 0; width: 18px; height: 18px; flex: none; }
    .wait { font-size: 14px; color: var(--muted); flex: 0 0 auto; }
    .error { color: var(--error); font-size: 14px; margin: 8px 0 0; }
    .error:empty { display: none; }
    .toast {
      position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); max-width: calc(100% - 32px);
      padding: 12px 18px; border-radius: 10px; border: 1px solid var(--line);
      background: var(--bg); color: var(--text); font-weight: 600; text-align: center;
    }
    @media (prefers-reduced-motion: no-preference) {
      .toast { animation: fade 0.2s ease-out; }
      @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
    }
    @media (forced-colors: active) {
      dialog, .toast, button, textarea, input[type="text"] { border: 1px solid CanvasText; }
      button.primary { background: ButtonFace; color: ButtonText; border: 2px solid Highlight; }
      button:focus-visible, textarea:focus-visible, input:focus-visible { outline-color: Highlight; }
    }
  `;

  function makeHost(kind) {
    const host = document.createElement('div');
    host.setAttribute('data-sb', kind);
    const set = (k, v) => host.style.setProperty(k, v, 'important');
    set('all', 'initial');
    set('position', 'fixed');
    set('z-index', '2147483647');
    set('display', 'block');
    set('inset', '0');
    set('pointer-events', 'none'); // the modal dialog lives in the top layer and takes its own events
    const shadow = host.attachShadow({ mode: 'open' });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      shadow.adoptedStyleSheets = [sheet];
    } catch (e) {
      const style = document.createElement('style');
      style.textContent = CSS;
      shadow.append(style);
    }
    const root = el('div', { class: 'root', lang: SB.page.lang() });
    shadow.append(root);
    return { host, shadow, root };
  }

  function openUi() {
    const { host, shadow, root } = makeHost('nudge');
    const dialog = el('dialog', { class: 'dialog', tabindex: '-1' });
    root.append(dialog);
    ui = {
      host, shadow, root, dialog, view: 'nudge', lang: SB.page.lang(), msgRandom: Math.random(), prevFocus: deepActive(), timer: 0, onInput: null, pending: false,
      closing: false, seen: new Set(), watch: 0, refocus: [], raises: 0,
    };
    // Escape (and Chrome's second Escape) must not close it. If it still closes, open it again.
    dialog.addEventListener('cancel', (e) => e.preventDefault());
    // The 'close' event arrives later than reopen() itself, so only a dialog that is really shut counts.
    dialog.addEventListener('close', () => { if (ui && ui.dialog === dialog && !ui.closing && !dialog.open) reopen(); });
    document.documentElement.append(host);
    try { dialog.showModal(); } catch (e) { giveUp(); return; }
    ui.watch = setInterval(checkTopLayer, 300);
    showNudge();
  }

  // Never leave `ui` set without a visible dialog: close everything and try again in a minute.
  function giveUp() {
    snoozeUntil = Date.now() + 60000;
    closeUi(false);
  }

  function reopen() {
    const u = ui;
    if (!u) return;
    // A site that keeps raising its own dialog: after a few tries stop fighting and leave the page usable.
    if (u.raises >= MAX_RAISES) { giveUp(); return; }
    u.raises++;
    const active = u.shadow.activeElement;
    u.closing = true;
    let failed = false;
    try { if (u.dialog.open) u.dialog.close(); u.dialog.showModal(); } catch (e) { failed = true; }
    u.closing = false;
    if (failed || !u.dialog.open) { giveUp(); return; }
    (active && active.isConnected ? active : u.dialog).focus({ preventScroll: true });
  }

  // A site may open its own modal dialog after ours. That would sit above us, so raise ours again.
  function checkTopLayer() {
    if (!ui) return;
    let found = [];
    try { found = [...document.querySelectorAll(':modal, :popover-open')].filter((n) => n !== ui.host); } catch (e) { /* old Chrome */ }
    const fresh = found.some((n) => !ui.seen.has(n));
    ui.seen = new Set(found);
    if (fresh || !ui.dialog.open) reopen();
  }

  function closeUi(restoreFocus) {
    if (!ui) return;
    const old = ui;
    ui = null;
    old.closing = true;
    clearInterval(old.timer);
    clearInterval(old.watch);
    try { old.dialog.close(); } catch (e) { /* ignore */ }
    old.host.remove();
    const prev = old.prevFocus;
    if (restoreFocus !== false && prev && prev.isConnected && typeof prev.focus === 'function') {
      try { prev.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function setView(view, title, ...content) {
    clearInterval(ui.timer);
    ui.view = view;
    ui.onInput = null;
    ui.root.lang = ui.lang;
    ui.dialog.setAttribute('aria-labelledby', title.id);
    ui.dialog.replaceChildren(title, ...content);
  }

  function showError(text) {
    const box = ui && ui.shadow.getElementById('sb-error');
    if (box) box.textContent = text;
  }

  // Runs a background request for a button. Ignores double clicks.
  async function act(message) {
    if (!ui || ui.pending) return null;
    ui.pending = true;
    const r = await send(message);
    if (ui) ui.pending = false;
    if (!r) showError(tt('page.error.reach'));
    return r;
  }

  function showNudge() {
    const s = state;
    ui.lang = SB.page.lang();   // the popup follows the language; only the questionnaire keeps its own
    const title = el('h2', { id: 'sb-title', text: tt('page.nudge.title') });
    const total = el('p', { id: 'sb-desc', text: tt('page.nudge.total', { time: SB.page.duration(s.totalMs, ui.lang) }) });
    const message = el('p', { text: SB.questions.pickMessage(() => ui.msgRandom, s.totalMs, ui.lang) });

    const leave = el('button', { class: 'primary', type: 'button', text: tt('page.nudge.leave'), onclick: onLeave });
    const dismiss = el('button', { type: 'button', text: tt('page.nudge.dismiss'), onclick: onDismiss });
    const canEarn = s.canEarn && s.questionnairesLeft > 0;
    const earn = el('button', {
      type: 'button',
      text: tt('page.nudge.earn', { n: s.questionnairesLeft }),
      'aria-disabled': canEarn ? false : 'true',
      'aria-describedby': canEarn ? false : 'sb-earn-note',
      onclick: () => { if (canEarn) showQuiz(); },
    });
    const actions = el('div', { class: 'actions' }, leave, dismiss, earn);
    const note = canEarn ? null : el('p', {
      id: 'sb-earn-note', class: 'muted',
      text: tt(s.questionnairesLeft > 0 ? 'page.nudge.earnUnavailable' : 'page.nudge.noneLeft'),
    });
    const error = el('p', { id: 'sb-error', class: 'error', role: 'alert' });
    setView('nudge', title, total, message, actions, ...(note ? [note] : []), error);
    ui.dialog.setAttribute('aria-describedby', 'sb-desc');
    ui.dialog.focus({ preventScroll: true });
  }

  async function onLeave() {
    const r = await act({ type: 'sb:leave' });
    if (r && ui) ui.pending = true; // the tab is closing
  }

  async function onDismiss() {
    const r = await act({ type: 'sb:dismiss', site: siteId });
    if (r) { applyReply(r); closeUi(true); }
  }

  // ---------- questionnaire ----------
  function missingHint(q, answer) {
    const a = answer.trim();
    if (q.type === 'choice') return tt('page.hint.choice');
    if (q.type === 'copy') return tt('page.hint.copy');
    if (a.length < q.minLength) return tt('page.hint.short', { min: q.minLength, n: a.length });
    return tt('page.hint.real');
  }

  function showQuiz() {
    ui.lang = SB.page.lang();   // fixed until the questionnaire closes, so nothing typed changes under the user
    const questions = SB.questions.pick({
      count: cfg.questions, random: Math.random, totalMs: state.totalMs, lang: ui.lang, purpose: 'earn',
    });
    if (!questions.length) return;
    showQuestion(questions, 0);
  }

  function backToNudge() {
    if (!ui || ui.view !== 'quiz') return;
    if (state && state.nudgeDue) showNudge();
    else closeUi(true); // resolved elsewhere while the questionnaire was open
  }

  function showQuestion(questions, index) {
    const q = questions[index];
    const last = index === questions.length - 1;
    const title = el('h2', { id: 'sb-title', text: tt('page.quiz.counter', { i: index + 1, n: questions.length }) });
    let body;
    let read;
    if (q.type === 'choice') {
      const name = 'sb-choice';
      const radios = q.options.map((o) => el('input', { type: 'radio', name, value: o, onchange: () => ui.onInput() }));
      body = el('fieldset', {}, el('legend', { text: q.prompt }),
        ...radios.map((r, i) => el('label', { class: 'choice' }, r, el('span', { text: q.options[i] }))));
      read = () => { const c = radios.find((r) => r.checked); return c ? c.value : ''; };
    } else {
      const input = q.type === 'text'
        ? el('textarea', { id: 'sb-answer', rows: '3', autocomplete: 'off', spellcheck: 'true', 'aria-describedby': 'sb-hint' })
        : el('input', { id: 'sb-answer', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'sb-hint' });
      body = el('div', {},
        el('label', { for: 'sb-answer', text: q.prompt }),
        ...(q.type === 'copy' ? [el('p', { class: 'quote', text: q.text })] : []),
        input);
      read = () => input.value;
    }

    const hint = el('p', { id: 'sb-hint', class: 'muted' });
    const wait = el('span', { class: 'wait', 'aria-hidden': 'true' });
    const next = el('button', {
      class: 'primary', type: 'button', text: tt(last ? 'page.quiz.finish' : 'page.quiz.next'), 'aria-disabled': 'true', 'aria-describedby': 'sb-hint',
      onclick: () => { if (canNext()) advance(); },
    });
    const cancel = el('button', { type: 'button', text: tt('page.quiz.cancel'), onclick: backToNudge });
    const error = el('p', { id: 'sb-error', class: 'error', role: 'alert' });
    const actions = el('div', { class: 'actions' }, cancel, wait, next);
    setView('quiz', title, body, hint, actions, error);

    const readyAt = Date.now() + cfg.waitMs;
    const valid = () => SB.questions.isValidAnswer(q, read());
    const canNext = () => valid() && Date.now() >= readyAt;
    const update = () => {
      const secs = Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));
      wait.textContent = secs > 0 ? tt('page.quiz.wait', { s: secs }) : '';
      const ok = canNext();
      next.setAttribute('aria-disabled', ok ? 'false' : 'true');
      hint.textContent = !valid() ? missingHint(q, read()) : secs > 0 ? tt('page.hint.almost') : tt('page.hint.ready');
    };
    ui.onInput = update;
    ui.timer = setInterval(update, 250);
    ui.canNext = canNext;
    ui.advance = () => advance();
    update();

    const advance = () => {
      if (index + 1 < questions.length) showQuestion(questions, index + 1);
      else finishQuiz();
    };
    const first = ui.shadow.querySelector('#sb-answer, input[type="radio"]');
    (first || ui.dialog).focus({ preventScroll: true });
  }

  async function finishQuiz() {
    const r = await act({ type: 'sb:earn', site: siteId });
    if (!r || !ui) return;
    applyReply(r);
    const granted = r.safeUntil > Date.now();
    closeUi(true);
    showToast(tt(granted ? 'page.toast.granted' : 'page.toast.handled'));
  }

  // ---------- toast ----------
  function removeToast() {
    clearTimeout(toastTimer);
    if (toastHost) { toastHost.remove(); toastHost = null; }
  }

  function showToast(text) {
    removeToast();
    const { host, root } = makeHost('toast');
    toastHost = host;
    document.documentElement.append(host);
    // Added a moment later so screen readers announce it.
    setTimeout(() => { if (toastHost === host) root.append(el('div', { class: 'toast', role: 'status', text })); }, 50);
    toastTimer = setTimeout(removeToast, cfg.toastMs);
  }

  // ---------- keyboard and focus guard ----------
  function tabbables() {
    const all = [...ui.dialog.querySelectorAll('button, textarea, input')];
    return all.filter((e) => {
      if (e.type === 'radio') {
        const group = all.filter((r) => r.type === 'radio' && r.name === e.name);
        const checked = group.find((r) => r.checked);
        return checked ? checked === e : group[0] === e;
      }
      return true;
    });
  }

  function trapTab(e) {
    const items = tabbables();
    if (!items.length) { e.preventDefault(); ui.dialog.focus(); return; }
    const i = items.indexOf(ui.shadow.activeElement);
    const step = e.shiftKey ? -1 : 1;
    const target = i === -1 ? (e.shiftKey ? items[items.length - 1] : items[0])
      : items[(i + step + items.length) % items.length];
    e.preventDefault();
    target.focus({ preventScroll: true });
  }

  // Can the dialog scroll, and would this wheel or touch move leave it at its edge?
  function dialogCanScroll(dy) {
    const d = ui.dialog;
    if (d.scrollHeight <= d.clientHeight) return false;
    if (dy < 0 && d.scrollTop <= 0) return false;
    if (dy > 0 && d.scrollTop + d.clientHeight >= d.scrollHeight - 1) return false;
    return true;
  }

  // Registered on window in capture phase at start, so it runs before the site's own listeners.
  function guard(e) {
    if (dead) return;
    if (e.isTrusted && e.type === 'keydown') lastKeyAt = Date.now();
    if (e.type === 'compositionstart' || e.type === 'compositionupdate') { composing = true; composingAt = Date.now(); }
    if (e.type === 'compositionend') composing = false;
    if (!ui) return;

    const inside = e.composedPath().includes(ui.host);

    // The page behind the popup must not scroll (wheel or touch). The dialog itself may scroll.
    if (e.type === 'wheel' || e.type === 'touchmove') {
      const canScroll = inside && (e.type === 'wheel'
        ? dialogCanScroll(e.deltaY)
        : ui.dialog.scrollHeight > ui.dialog.clientHeight);
      if (!canScroll && e.cancelable) e.preventDefault();
      if (inside) e.stopImmediatePropagation();
      return;
    }

    if (!inside) {
      // Keys must never reach the site while the popup is open.
      if (e.type === 'keydown' || e.type === 'keyup' || e.type === 'keypress') {
        e.stopImmediatePropagation();
        if (e.type === 'keydown') refocus();
      }
      return;
    }

    if (e.type === 'keydown') {
      if (e.key === 'Tab') trapTab(e);
      else if (e.key === 'Escape') { e.preventDefault(); if (ui.view === 'quiz') backToNudge(); }
      else if (e.key === 'Enter' && ui.view === 'quiz') {
        const t = ui.shadow.activeElement;
        if (t && t.tagName === 'INPUT' && t.type === 'text') { e.preventDefault(); if (ui.canNext()) ui.advance(); }
      } else if (SCROLL_KEYS.has(e.key)) {
        const t = ui.shadow.activeElement;
        const typing = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text'));
        const consumed = t && (t.tagName === 'BUTTON' || t.type === 'radio') && (e.key === ' ' || e.key.startsWith('Arrow'));
        if (!typing && !consumed && !(t === ui.dialog && ui.dialog.scrollHeight > ui.dialog.clientHeight)) e.preventDefault();
      }
    }
    const pasted = e.type === 'paste' || e.type === 'drop' || e.type === 'dragover'
      || (e.type === 'beforeinput' && /^insertFrom(Paste|Drop|Yank)/.test(e.inputType || ''));
    if (pasted && ui.view === 'quiz') e.preventDefault();
    if (e.type === 'input' && ui.onInput) ui.onInput();
    if (e.type === 'click') {
      // The site never sees the click. Buttons inside get it as their own "sb-activate" event instead.
      const t = e.composedPath()[0];
      const button = t && t.closest ? t.closest('button') : null;
      if (button && button.getAttribute('aria-disabled') !== 'true') button.dispatchEvent(new Event('sb-activate'));
    }
    e.stopImmediatePropagation();
  }

  // Sends focus back into the popup, at most 5 times a second and never re-entrantly.
  let refocusing = false;
  function refocus() {
    if (!ui || refocusing) return;
    const now = Date.now();
    ui.refocus = ui.refocus.filter((t) => now - t < 1000);
    if (ui.refocus.length >= 5) return;
    ui.refocus.push(now);
    refocusing = true;
    try { ui.dialog.focus({ preventScroll: true }); } finally { refocusing = false; }
  }

  // A site script that grabs focus is sent back into the popup.
  function onFocusIn(e) {
    if (ui && !e.composedPath().includes(ui.host)) refocus();
  }

  function listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    cleanups.push(() => target.removeEventListener(type, fn, opts));
  }

  // ---------- public ----------
  function start(id) {
    if (started || window.top !== window) return;
    if (!SB.SITES || !SB.SITES.includes(id)) return;
    started = true;
    siteId = id;

    for (const type of GUARDED) listen(window, type, guard, true);
    for (const type of SCROLLERS) listen(window, type, guard, { capture: true, passive: false });
    listen(window, 'focusin', onFocusIn, true);
    listen(document, 'visibilitychange', () => { if (document.visibilityState !== 'visible') stopCounting(); });
    listen(window, 'blur', stopCounting);
    listen(document, 'fullscreenchange', () => {
      if (ui && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    });
    listen(window, 'pagehide', stopCounting);

    SB.storage.getSettings().then(
      (s) => { enabled = s.sites[siteId] !== false; },
      () => { enabled = true; }
    );
    const off = SB.storage.onSettingsChanged((s) => {
      enabled = s.sites[siteId] !== false;
      if (!enabled) { closeUi(false); stopCounting(); }
    });
    cleanups.push(off);

    // A new language updates the open popup at once. An open questionnaire keeps its own until it closes.
    const redraw = () => { if (ui && ui.view === 'nudge' && state && state.nudgeDue) showNudge(); };
    cleanups.push(SB.page.onChange(redraw));

    intervalId = setInterval(pulse, cfg.tickMs);
  }

  function onState(cb) {
    if (typeof cb !== 'function') return () => {};
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  SB.nudge = { start, onState, isTyping, config: cfg };
})();
