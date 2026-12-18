// Popup: today's usage (read only) and one switch per site, kept in sync with stored data.
(function () {
  const SITE_INFO = {
    youtube:   { name: 'YouTube',   blocks: 'Shorts' },
    instagram: { name: 'Instagram', blocks: 'Videos, Reels, Stories' },
    facebook:  { name: 'Facebook',  blocks: 'Videos, Reels, Watch, Stories' },
    linkedin:  { name: 'LinkedIn',  blocks: 'Videos' },
    x:         { name: 'X',         blocks: 'Videos' },
  };

  const list = document.getElementById('sites');
  const loading = document.getElementById('loading');
  const errorBox = document.getElementById('error');
  const switches = {};
  const times = {};
  const saving = {}; // siteId -> saves in flight (the switch stays enabled so focus is kept)
  const today = document.getElementById('today');
  const todayTotal = document.getElementById('today-total');
  const todayLeft = document.getElementById('today-left');
  const extras = document.getElementById('extras');
  const effectsSwitch = document.getElementById('effects-switch');
  let effectsSaving = 0;
  let rawUsage;
  let errorTimer;

  function showError(message) {
    errorBox.textContent = message;
    clearTimeout(errorTimer);
    errorTimer = setTimeout(() => { errorBox.textContent = ''; }, 4000);
  }

  function buildRow(siteId) {
    const info = SITE_INFO[siteId] || { name: siteId, blocks: '' };
    const li = document.createElement('li');
    const label = document.createElement('label');
    label.className = 'site';

    const text = document.createElement('span');
    text.className = 'site-text';
    const name = document.createElement('span');
    name.className = 'site-name';
    name.textContent = info.name;
    const desc = document.createElement('span');
    desc.className = 'site-desc';
    desc.textContent = info.blocks;
    text.append(name, desc);

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'switch';
    input.setAttribute('role', 'switch');
    input.addEventListener('change', () => onToggle(siteId, input));

    const time = document.createElement('span');
    time.className = 'site-time';
    times[siteId] = time;

    label.append(text, time, input);
    li.append(label);
    list.append(li);
    switches[siteId] = input;
  }

  async function onToggle(siteId, input) {
    const wanted = input.checked;
    saving[siteId] = (saving[siteId] || 0) + 1;
    try {
      await SB.storage.setSiteEnabled(siteId, wanted);
      errorBox.textContent = '';
    } catch (err) {
      showError('Could not save the change. Try again.');
      try { input.checked = (await SB.storage.getSettings()).sites[siteId] !== false; } catch (e) { input.checked = !wanted; }
    } finally {
      saving[siteId]--;
    }
  }

  async function onEffectsToggle() {
    const wanted = effectsSwitch.checked;
    effectsSaving++;
    try {
      await SB.storage.setEffectsEnabled(wanted);
      errorBox.textContent = '';
    } catch (err) {
      showError('Could not save the change. Try again.');
      try { effectsSwitch.checked = (await SB.storage.getSettings()).effectsEnabled !== false; } catch (e) { effectsSwitch.checked = !wanted; }
    } finally {
      effectsSaving--;
    }
  }

  function render(settings) {
    effectsSwitch.checked = settings.effectsEnabled !== false;
    for (const siteId of SB.SITES) {
      switches[siteId].checked = settings.sites[siteId] !== false;
    }
  }

  function formatTime(ms) {
    const m = Math.floor(ms / 60000);
    if (m < 1) return ms > 0 ? '<1 min' : '0 min';
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
  }

  // Usage is only read here. SB.timer.normalize gives a clean state for today.
  function renderUsage() {
    const usage = SB.timer.normalize(rawUsage, Date.now());
    todayTotal.textContent = formatTime(usage.totalMs);
    todayLeft.textContent = String(SB.timer.questionnairesLeft(usage));
    for (const siteId of SB.SITES) {
      const ms = usage.perSite[siteId] || 0;
      times[siteId].textContent = ms > 0 ? formatTime(ms) : '';
    }
    today.hidden = false;
  }

  async function initUsage() {
    try {
      rawUsage = (await chrome.storage.local.get('usage')).usage;
      renderUsage();
    } catch (err) {
      return; // the list of switches still works without the numbers
    }
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.usage) { rawUsage = changes.usage.newValue; renderUsage(); }
    });
    setInterval(renderUsage, 30000); // picks up midnight while the popup stays open
  }

  async function init() {
    SB.SITES.forEach(buildRow);
    initUsage();
    try {
      render(await SB.storage.getSettings());
    } catch (err) {
      loading.textContent = 'Could not load settings.';
      return;
    }
    loading.hidden = true;
    list.hidden = false;
    extras.hidden = false;
    effectsSwitch.addEventListener('change', onEffectsToggle);
    SB.storage.onSettingsChanged((settings) => {
      // Don't overwrite a switch while its save is in flight.
      if (!effectsSaving) effectsSwitch.checked = settings.effectsEnabled !== false;
      for (const siteId of SB.SITES) {
        if (!saving[siteId]) {
          switches[siteId].checked = settings.sites[siteId] !== false;
        }
      }
    });
  }

  init();
})();
