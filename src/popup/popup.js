// Popup: today's usage and a read-only list of sites with a quiet status. Turning on is one click.
// Turning off lives on the settings page.
(function () {
  const t = (key, params) => SB.i18n.t(key, params);
  const ui = SB.ui;

  const list = document.getElementById('sites');
  const loading = document.getElementById('loading');
  const errorBox = document.getElementById('error');
  const today = document.getElementById('today');
  const todayTotal = document.getElementById('today-total');
  const todayLeft = document.getElementById('today-left');
  const pending = document.getElementById('pending');
  const pendingText = document.getElementById('pending-text');
  const rows = {};
  let settings = null;
  let rawUsage;
  let usageLoaded = false;
  let errorTimer;

  function showError(message) {
    errorBox.textContent = message;
    clearTimeout(errorTimer);
    errorTimer = setTimeout(() => { errorBox.textContent = ''; }, 4000);
  }

  function buildRow(target) {
    const li = document.createElement('li');
    if (target === 'effects') li.className = 'extra';
    const row = document.createElement('div');
    row.className = 'site';

    const text = document.createElement('span');
    text.className = 'site-text';
    const name = document.createElement('span');
    name.className = 'site-name';
    const status = document.createElement('span');
    status.className = 'site-status';
    text.append(name, status);

    const time = document.createElement('span');
    time.className = 'site-time';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'turn-on';
    button.addEventListener('click', async () => {
      try {
        settings = await SB.storage.turnOn(target);
        errorBox.textContent = '';
        render();
      } catch (err) {
        showError(t('ui.saveError'));
      }
    });

    row.append(text, time, button);
    li.append(row);
    list.append(li);
    rows[target] = { name, status, time, button };
  }

  function formatUsage(ms) {
    const m = Math.floor(ms / 60000);
    if (m >= 1) return ui.duration(m * 60000);
    return ms > 0 ? t('ui.dur.lessThanMin') : t('ui.dur.min', { n: 0 });
  }

  function render() {
    if (!settings) return;
    const now = Date.now();
    for (const target of SB.lock.TARGETS) {
      const r = rows[target];
      const s = ui.offState(settings, target, now);
      const name = ui.name(target);
      r.name.textContent = name;
      r.status.textContent = !s.off ? t('ui.status.on')
        : s.until ? t('ui.status.offUntil', { time: ui.timeOfDay(s.until) }) : t('ui.status.off');
      r.button.hidden = !s.off;
      r.button.textContent = t('ui.turnOn');
      r.button.setAttribute('aria-label', t('ui.turnOnAria', { name }));
    }

    const req = ui.requestState(settings, now);
    pending.hidden = !req || req.phase === 'expired';
    if (!pending.hidden) {
      const name = ui.name(req.target);
      pendingText.textContent = req.phase === 'wait'
        ? t('ui.pending.wait', { name, time: ui.duration(req.readyAt - now) })
        : t('ui.pending.confirm', { name });
    }
    renderUsage();
  }

  // Usage is only read here. SB.timer.normalize gives a clean state for today.
  function renderUsage() {
    if (!usageLoaded) return;
    const usage = SB.timer.normalize(rawUsage, Date.now());
    todayTotal.textContent = formatUsage(usage.totalMs);
    todayLeft.textContent = String(SB.timer.questionnairesLeft(usage));
    for (const target of SB.lock.TARGETS) {
      if (target === 'effects') continue;
      const ms = usage.perSite[target] || 0;
      rows[target].time.textContent = ms > 0 ? formatUsage(ms) : '';
    }
    today.hidden = false;
  }

  async function initUsage() {
    try {
      rawUsage = (await chrome.storage.local.get('usage')).usage;
      usageLoaded = true;
      renderUsage();
    } catch (err) {
      return; // the list still works without the numbers
    }
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.usage) { rawUsage = changes.usage.newValue; renderUsage(); }
    });
  }

  async function init() {
    await SB.i18n.ready;
    ui.apply(document);
    document.title = t('ui.title');
    const markLang = ui.bindLanguage(document.getElementById('lang'), () => showError(t('ui.saveError')));
    SB.lock.TARGETS.forEach(buildRow);

    document.getElementById('open-settings').addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
    document.getElementById('pending-cancel').addEventListener('click', async () => {
      try { settings = await SB.storage.cancelOff(); render(); } catch (err) { showError(t('ui.saveError')); }
    });

    SB.i18n.onChange(() => { ui.apply(document); document.title = t('ui.title'); markLang(); render(); });
    initUsage();
    try {
      settings = await SB.storage.getSettings();
    } catch (err) {
      loading.textContent = t('ui.loadError');
      return;
    }
    loading.hidden = true;
    list.hidden = false;
    render();
    SB.storage.onSettingsChanged((s) => { settings = s; render(); });
    setInterval(render, 15000); // time moves the status on its own (waits end, offs expire, midnight)
  }

  init();
})();
