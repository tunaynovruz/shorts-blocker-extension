// Settings page: language, the list of targets, and the slow way to turn one off.
// Turning on and cancelling are always one click. Answers to the questions are never stored or logged.
(function () {
  const t = (key, params) => SB.i18n.t(key, params);
  const ui = SB.ui;
  const $ = (id) => document.getElementById(id);

  const QUESTIONS = 5;
  const QUESTION_WAIT_MS = 10000;
  const MAX_STEP_MS = 2000; // a longer gap between ticks (computer asleep) does not count as waiting

  const targetsList = $('targets');
  const statusBox = $('status');
  const errorBox = $('error');
  const rows = {};
  const panels = { wait: $('view-wait'), confirm: $('view-confirm'), expired: $('view-expired'), intro: $('view-intro'), quiz: $('view-quiz') };
  const headings = { wait: $('wait-title'), confirm: $('confirm-title'), expired: $('expired-title'), intro: $('intro-title'), quiz: $('quiz-title'), list: $('sites-heading') };

  let settings = null;
  let view = 'list';          // 'list', 'intro' or 'quiz': the flow this tab is in
  let flowTarget = null;      // target of that flow
  let quiz = null;            // { questions, index, q, read, remaining, last }
  let lastReq = null;         // last active request seen, to notice when it expires
  let ackedReadyAt = 0;       // the expired request the user has already seen
  let shown = null;           // which panel is on screen
  let firstRender = true;
  let introSteps = [];

  const setText = (e, text) => { if (e.textContent !== text) e.textContent = text; };
  const showError = (key) => { errorBox.textContent = t(key || 'ui.error'); };
  const clearMessages = () => { errorBox.textContent = ''; statusBox.textContent = ''; };

  // ---------- list ----------
  function buildRow(target) {
    const li = document.createElement('li');
    if (target === 'effects') li.className = 'extra';
    const row = document.createElement('div');
    row.className = 'row';

    const text = document.createElement('div');
    text.className = 'row-text';
    const name = document.createElement('span');
    name.className = 'row-name';
    const status = document.createElement('span');
    status.className = 'row-status';
    text.append(name, status);
    let desc = null;
    if (target === 'effects') {
      desc = document.createElement('span');
      desc.className = 'row-note';
      text.append(desc);
    }
    const busy = document.createElement('span');
    busy.className = 'row-note';
    text.append(busy);

    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => onRowClick(target));

    row.append(text, button);
    li.append(row);
    targetsList.append(li);
    rows[target] = { name, status, desc, busy, button };
  }

  async function onRowClick(target) {
    clearMessages();
    const s = ui.offState(settings, target, Date.now());
    if (s.off) {
      try {
        settings = await SB.storage.turnOn(target);
        statusBox.textContent = t('ui.done.on', { name: ui.name(target) });
        render();
      } catch (err) { showError('ui.saveError'); }
      return;
    }
    flowTarget = target;
    view = 'intro';
    render();
  }

  function renderList(now, requestActive) {
    for (const target of SB.lock.TARGETS) {
      const r = rows[target];
      const s = ui.offState(settings, target, now);
      const name = ui.name(target);
      setText(r.name, name);
      setText(r.status, !s.off ? t('ui.status.on')
        : s.until ? t('ui.status.offUntil', { time: ui.timeOfDay(s.until) }) : t('ui.status.off'));
      if (r.desc) setText(r.desc, t('ui.effectsDesc'));
      const blocked = !s.off && requestActive;
      setText(r.busy, blocked ? t('ui.busy') : '');
      r.button.disabled = blocked;
      setText(r.button, s.off ? t('ui.turnOn') : t('ui.turnOff'));
      r.button.setAttribute('aria-label', s.off ? t('ui.turnOnAria', { name }) : t('ui.turnOffAria', { name }));
    }
  }

  // ---------- intro ----------
  function renderIntro() {
    setText(headings.intro, t('ui.intro.title', { name: ui.name(flowTarget) }));
    const texts = [
      t('ui.intro.step1', { n: QUESTIONS }),
      t('ui.intro.step2', { wait: ui.duration(SB.lock.WAIT_MS) }),
      t('ui.intro.step3', { confirm: ui.duration(SB.lock.CONFIRM_MS) }),
      t('ui.intro.step4', { off: ui.duration(SB.lock.OFF_MS) }),
    ];
    texts.forEach((x, i) => setText(introSteps[i], x));
  }

  // ---------- questions ----------
  async function startQuiz() {
    let totalMs = 0;
    try {
      const raw = (await chrome.storage.local.get('usage')).usage;
      totalMs = SB.timer.normalize(raw, Date.now()).totalMs;
    } catch (err) { /* the numbers in the questions are optional */ }
    const questions = SB.questions.pick({
      count: QUESTIONS, random: Math.random, totalMs, lang: SB.i18n.lang(), purpose: 'off',
    });
    if (!questions.length) { showError('ui.quiz.error'); return; }
    view = 'quiz';
    render(); // shows the panel first, so the answer field can take focus
    showQuestion(questions, 0);
  }

  function missingHint(q, answer) {
    const a = answer.trim();
    if (q.type === 'choice') return t('ui.hint.choice');
    if (q.type === 'copy') return t('ui.hint.copy');
    if (a.length < q.minLength) return t('ui.hint.minLength', { min: q.minLength, n: a.length });
    return t('ui.hint.real');
  }

  function blockPaste(e) { e.preventDefault(); }

  function showQuestion(questions, index) {
    const q = questions[index];
    const body = $('quiz-body');
    let read;
    if (q.type === 'choice') {
      const radios = q.options.map((o) => {
        const r = document.createElement('input');
        r.type = 'radio';
        r.name = 'answer';
        r.value = o;
        return r;
      });
      const set = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = q.prompt;
      set.append(legend);
      radios.forEach((r, i) => {
        const label = document.createElement('label');
        label.className = 'choice';
        const span = document.createElement('span');
        span.textContent = q.options[i];
        label.append(r, span);
        set.append(label);
      });
      body.replaceChildren(set);
      read = () => { const c = radios.find((r) => r.checked); return c ? c.value : ''; };
    } else {
      const input = q.type === 'text' ? document.createElement('textarea') : document.createElement('input');
      input.id = 'quiz-answer';
      input.autocomplete = 'off';
      input.setAttribute('aria-describedby', 'quiz-hint');
      if (q.type === 'text') { input.rows = 3; input.spellcheck = true; }
      else { input.type = 'text'; input.spellcheck = false; input.setAttribute('autocapitalize', 'off'); }
      for (const ev of ['paste', 'drop', 'dragover']) input.addEventListener(ev, blockPaste);
      input.addEventListener('beforeinput', (e) => {
        if (/^insertFrom(Paste|Drop|Yank)/.test(e.inputType || '')) e.preventDefault();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && input.tagName === 'INPUT') { e.preventDefault(); next(); }
      });
      const label = document.createElement('label');
      label.htmlFor = 'quiz-answer';
      label.textContent = q.prompt;
      const parts = [label];
      if (q.type === 'copy') {
        const quote = document.createElement('p');
        quote.className = 'quote';
        quote.textContent = q.text;
        parts.push(quote);
      }
      parts.push(input);
      body.replaceChildren(...parts);
      read = () => input.value;
    }
    body.oninput = () => updateQuiz();
    body.onchange = () => updateQuiz();
    quiz = { questions, index, q, read, remaining: QUESTION_WAIT_MS, last: Date.now() };
    updateQuiz();
    const first = body.querySelector('#quiz-answer, input[type="radio"]');
    if (first) first.focus();
  }

  const quizValid = () => SB.questions.isValidAnswer(quiz.q, quiz.read());
  const quizReady = () => quizValid() && quiz.remaining <= 0;

  // The wait only runs while this tab is visible and focused. Timestamps, not counters.
  function updateQuiz() {
    if (!quiz) return;
    const now = Date.now();
    if (document.visibilityState === 'visible' && document.hasFocus()) {
      quiz.remaining -= Math.min(MAX_STEP_MS, Math.max(0, now - quiz.last));
    }
    quiz.last = now;
    const secs = Math.max(0, Math.ceil(quiz.remaining / 1000));
    const last = quiz.index === quiz.questions.length - 1;
    setText($('quiz-wait'), secs > 0 ? t('ui.quiz.wait', { s: secs }) : '');
    setText($('quiz-next'), t(last ? 'ui.quiz.finish' : 'ui.quiz.next'));
    $('quiz-next').setAttribute('aria-disabled', quizReady() ? 'false' : 'true');
    setText(headings.quiz, t('ui.quiz.title', { n: quiz.index + 1, total: quiz.questions.length }));
    setText($('quiz-hint'), !quizValid() ? missingHint(quiz.q, quiz.read()) : secs > 0 ? t('ui.hint.almost') : t('ui.hint.ready'));
  }

  async function next() {
    if (!quiz || !quizReady()) return;
    if (quiz.index + 1 < quiz.questions.length) { showQuestion(quiz.questions, quiz.index + 1); return; }
    const target = flowTarget;
    clearMessages();
    quiz = null;
    try {
      settings = await SB.storage.requestOff(target);
      view = 'list';
    } catch (err) {
      view = 'intro';
      showError();
    }
    render();
  }

  function endFlow() {
    view = 'list';
    quiz = null;
    $('quiz-body').replaceChildren();
  }

  // ---------- render ----------
  // Runs often and only updates text in place, so focus is kept.
  function render() {
    if (!settings) return;
    const now = Date.now();
    const req = ui.requestState(settings, now);
    const active = req && req.phase !== 'expired' ? req : null;
    let expired = null;
    if (active) {
      lastReq = active;
      if (view !== 'list') endFlow();
    } else {
      const old = req || lastReq;
      if (old && old.readyAt !== ackedReadyAt && (req || now >= old.expiresAt)) expired = old;
      if (!req && lastReq && now < lastReq.expiresAt) lastReq = null; // ended before it expired: cancelled or confirmed
    }

    let panel = null;
    if (view === 'intro' || view === 'quiz') panel = view;
    else if (active) panel = active.phase;
    else if (expired) panel = 'expired';

    for (const [key, el] of Object.entries(panels)) el.hidden = key !== panel;
    $('view-list').hidden = view !== 'list';
    renderList(now, !!active);

    if (panel === 'intro') renderIntro();
    if (panel === 'quiz') updateQuiz();
    if (panel === 'wait') setText($('wait-body'), t('ui.wait.body', { name: ui.name(active.target), time: ui.clock(active.readyAt - now) }));
    if (panel === 'confirm') {
      setText(headings.confirm, t('ui.confirm.title', { name: ui.name(active.target), off: ui.duration(SB.lock.OFF_MS) }));
      setText($('confirm-left'), t('ui.confirm.left', { time: ui.clock(active.expiresAt - now) }));
    }
    if (panel === 'expired') setText($('expired-body'), t('ui.expired.body', { name: ui.name(expired.target) }));

    if (panel !== shown) {
      shown = panel;
      if (!firstRender && panel !== 'quiz') headings[panel || 'list'].focus(); // the quiz focuses its answer field
    }
    firstRender = false;
  }

  function bind() {
    $('intro-keep').addEventListener('click', () => { endFlow(); clearMessages(); render(); });
    $('intro-continue').addEventListener('click', () => { clearMessages(); startQuiz(); });
    $('quiz-cancel').addEventListener('click', () => { endFlow(); render(); });
    $('quiz-next').addEventListener('click', next);

    const cancel = async () => {
      clearMessages();
      try { lastReq = null; settings = await SB.storage.cancelOff(); render(); } catch (err) { showError('ui.saveError'); }
    };
    $('wait-cancel').addEventListener('click', cancel);
    $('confirm-no').addEventListener('click', cancel);
    $('confirm-yes').addEventListener('click', async () => {
      clearMessages();
      const req = ui.requestState(settings, Date.now());
      try {
        settings = await SB.storage.confirmOff();
        if (req && ui.offState(settings, req.target, Date.now()).off) statusBox.textContent = t('ui.done.off', { name: ui.name(req.target) });
        render();
      } catch (err) { showError('ui.saveError'); }
    });
    $('expired-ok').addEventListener('click', () => {
      if (lastReq) ackedReadyAt = lastReq.readyAt;
      if (settings && settings.request) ackedReadyAt = settings.request.readyAt;
      lastReq = null;
      render();
    });
  }

  async function init() {
    await SB.i18n.ready;
    for (const h of Object.values(headings)) h.tabIndex = -1;
    introSteps = [1, 2, 3, 4].map(() => document.createElement('li'));
    $('intro-steps').append(...introSteps);
    SB.lock.TARGETS.forEach(buildRow);
    ui.apply(document);
    document.title = t('ui.settingsTitle');
    const markLang = ui.bindLanguage($('lang'), () => showError('ui.saveError'));
    bind();

    SB.i18n.onChange(() => {
      ui.apply(document);
      document.title = t('ui.settingsTitle');
      markLang();
      if (view === 'quiz') { endFlow(); view = 'intro'; } // the questions were in the old language
      render();
    });

    try {
      settings = await SB.storage.getSettings();
    } catch (err) {
      setText($('loading'), t('ui.loadError'));
      return;
    }
    $('loading').hidden = true;
    targetsList.hidden = false;
    render();
    SB.storage.onSettingsChanged((s) => { settings = s; render(); });
    setInterval(render, 250); // countdowns come from timestamps, so sleep and slow timers cannot make them wrong
  }

  init();
})();
