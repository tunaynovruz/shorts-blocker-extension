// Texts for the popup and the settings page, plus a few helpers both pages share.
(function () {
  const SB = (globalThis.SB ??= {});

  SB.i18n.add({
    en: {
      'ui.title': 'Shorts Blocker',
      'ui.settingsTitle': 'Shorts Blocker settings',
      'ui.language': 'Language',
      'ui.today': 'Today',
      'ui.left': 'Questionnaires left',
      'ui.loading': 'Loading…',
      'ui.loadError': 'Could not load settings.',
      'ui.saveError': 'Could not save the change. Try again.',
      'ui.error': 'Something went wrong. Try again.',
      'ui.sitesHeading': 'Sites',
      'ui.target.effects': 'Mess with the page',
      'ui.effectsDesc': 'Random effects when you ignore the reminder',
      'ui.status.on': 'On',
      'ui.status.off': 'Off',
      'ui.status.offUntil': 'Off until {time}',
      'ui.dur.lessThanMin': '<1 min',
      'ui.dur.min': '{n} min',
      'ui.dur.hour': '{h} h',
      'ui.dur.hourMin': '{h} h {m} min',
      'ui.turnOn': 'Turn on',
      'ui.turnOnAria': 'Turn on {name}',
      'ui.turnOff': 'Turn off…',
      'ui.turnOffAria': 'Turn off {name}…',
      'ui.busy': 'Another request is in progress.',
      'ui.cancel': 'Cancel',
      'ui.pending.wait': '{name}: can be turned off in {time}',
      'ui.pending.confirm': '{name}: waiting for your confirmation',
      'ui.settings': 'Settings',

      'ui.intro.title': 'Turn off {name}?',
      'ui.intro.lead': 'Turning this off takes effort, on purpose. Here is what will happen:',
      'ui.intro.step1': 'Answer {n} questions, one at a time.',
      'ui.intro.step2': 'Wait {wait}.',
      'ui.intro.step3': 'Come back and confirm within {confirm}.',
      'ui.intro.step4': 'It stays off for {off}, then turns on again by itself.',
      'ui.keepOn': 'Keep it on',
      'ui.continue': 'Continue',

      'ui.quiz.title': 'Question {n} of {total}',
      'ui.quiz.wait': 'Wait {s}s',
      'ui.quiz.next': 'Next',
      'ui.quiz.finish': 'Finish',
      'ui.quiz.note': 'The timer only runs while this tab is open and in focus. Leaving this page starts over.',
      'ui.quiz.error': 'Could not load the questions.',
      'ui.hint.choice': 'Choose one option.',
      'ui.hint.copy': 'Type the sentence exactly as shown.',
      'ui.hint.minLength': 'Write at least {min} characters ({n} so far).',
      'ui.hint.real': 'Write a real answer, not one repeated character.',
      'ui.hint.almost': 'Good. Almost there.',
      'ui.hint.ready': 'Ready.',

      'ui.wait.title': 'Waiting period',
      'ui.wait.body': '{name} can be turned off in {time}.',
      'ui.wait.note': 'You can close this tab and come back when the wait is over.',
      'ui.cancelKeep': 'Cancel, keep it on',

      'ui.confirm.title': 'Still want to turn off {name} for {off}?',
      'ui.confirm.left': 'Time left to confirm: {time}',
      'ui.confirm.note': 'Nothing happens unless you press the button.',
      'ui.noKeepOn': 'No, keep it on',
      'ui.yesOff': 'Yes, turn it off',

      'ui.expired.title': 'The request expired',
      'ui.expired.body': 'No problem. If you still want to turn {name} off, you need to start again.',
      'ui.ok': 'OK',

      'ui.done.off': '{name} is off. It will turn on again by itself.',
      'ui.done.on': '{name} is on.',
      'ui.note': 'You can always remove or disable this extension in chrome://extensions.',
    },
    az: {
      'ui.title': 'Shorts Blocker',
      'ui.settingsTitle': 'Shorts Blocker: parametrlər',
      'ui.language': 'Dil',
      'ui.today': 'Bu gün',
      'ui.left': 'Qalan sorğu',
      'ui.loading': 'Yüklənir…',
      'ui.loadError': 'Parametrləri yükləmək alınmadı.',
      'ui.saveError': 'Dəyişikliyi yadda saxlamaq alınmadı. Yenidən cəhd et.',
      'ui.error': 'Nəsə alınmadı. Yenidən cəhd et.',
      'ui.sitesHeading': 'Saytlar',
      'ui.target.effects': 'Səhifəni qarışdır',
      'ui.effectsDesc': 'Xatırlatmanı nəzərə almayanda təsadüfi effektlər',
      'ui.status.on': 'Aktiv',
      'ui.status.off': 'Söndürülüb',
      'ui.status.offUntil': 'Söndürülüb (saat {time}-dək)',
      'ui.dur.lessThanMin': '<1 dəq',
      'ui.dur.min': '{n} dəq',
      'ui.dur.hour': '{h} saat',
      'ui.dur.hourMin': '{h} saat {m} dəq',
      'ui.turnOn': 'Yandır',
      'ui.turnOnAria': '{name}: yandır',
      'ui.turnOff': 'Söndür…',
      'ui.turnOffAria': '{name}: söndür…',
      'ui.busy': 'Başqa istək gözləyir.',
      'ui.cancel': 'Ləğv et',
      'ui.pending.wait': '{name}: {time} sonra söndürmək olar',
      'ui.pending.confirm': '{name}: təsdiqini gözləyir',
      'ui.settings': 'Parametrlər',

      'ui.intro.title': '{name} söndürülsün?',
      'ui.intro.lead': 'Söndürmək qəsdən çətinləşdirilib. Belə olacaq:',
      'ui.intro.step1': '{n} suala bir-bir cavab ver.',
      'ui.intro.step2': '{wait} gözlə.',
      'ui.intro.step3': 'Qayıt və {confirm} ərzində təsdiqlə.',
      'ui.intro.step4': '{off} söndürülmüş qalacaq, sonra özü yenidən aktiv olacaq.',
      'ui.keepOn': 'Aktiv qalsın',
      'ui.continue': 'Davam et',

      'ui.quiz.title': 'Sual {n} / {total}',
      'ui.quiz.wait': 'Gözlə: {s} san',
      'ui.quiz.next': 'Növbəti',
      'ui.quiz.finish': 'Bitir',
      'ui.quiz.note': 'Sayğac yalnız bu tab açıq və aktiv olanda işləyir. Səhifədən çıxsan, hər şey yenidən başlayacaq.',
      'ui.quiz.error': 'Suallar yüklənmədi.',
      'ui.hint.choice': 'Bir seçim et.',
      'ui.hint.copy': 'Cümləni göstərildiyi kimi yaz.',
      'ui.hint.minLength': 'Ən azı {min} simvol yaz (hələlik: {n}).',
      'ui.hint.real': 'Həqiqi cavab yaz, eyni simvolu təkrarlama.',
      'ui.hint.almost': 'Yaxşı. Az qaldı.',
      'ui.hint.ready': 'Hazırdır.',

      'ui.wait.title': 'Gözləmə vaxtı',
      'ui.wait.body': '{name}: {time} sonra söndürmək olar.',
      'ui.wait.note': 'Bu tabı bağlaya bilərsən. Gözləmə bitəndə qayıt.',
      'ui.cancelKeep': 'Ləğv et, aktiv qalsın',

      'ui.confirm.title': '{name} {off} müddətinə söndürülsün?',
      'ui.confirm.left': 'Təsdiq üçün qalan vaxt: {time}',
      'ui.confirm.note': 'Düyməni basmasan, heç nə olmur.',
      'ui.noKeepOn': 'Xeyr, aktiv qalsın',
      'ui.yesOff': 'Bəli, söndür',

      'ui.expired.title': 'İstəyin vaxtı bitdi',
      'ui.expired.body': 'Eybi yoxdur. Yenə də söndürmək istəyirsənsə ({name}), yenidən başlamalısan.',
      'ui.ok': 'Oldu',

      'ui.done.off': '{name} söndürüldü. Özü yenidən aktiv olacaq.',
      'ui.done.on': '{name} aktivdir.',
      'ui.note': 'Bu əlavəni istənilən vaxt chrome://extensions səhifəsində silə və ya söndürə bilərsən.',
    },
  });

  const t = (key, params) => SB.i18n.t(key, params);

  // Name shown for a target: a site's own name, or the translated "Mess with the page".
  const NAMES = { youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', x: 'X' };
  const name = (target) => NAMES[target] || t('ui.target.' + target);

  // "5 min", "1 h", "1 h 30 min". Rounds up so "0" is never shown while time is left.
  function duration(ms) {
    const m = Math.ceil(Math.max(0, ms) / 60000);
    if (m < 1) return t('ui.dur.lessThanMin');
    if (m < 60) return t('ui.dur.min', { n: m });
    const h = Math.floor(m / 60);
    return m % 60 ? t('ui.dur.hourMin', { h, m: m % 60 }) : t('ui.dur.hour', { h });
  }

  // "9:41" for a countdown.
  function clock(ms) {
    const s = Math.ceil(Math.max(0, ms) / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // Local time of day, e.g. "15:40".
  function timeOfDay(ts) {
    return new Date(ts).toLocaleTimeString(SB.i18n.lang() === 'az' ? 'az' : undefined, { hour: '2-digit', minute: '2-digit' });
  }

  // { off, until } for a target. `until` is 0 when there is no end time.
  function offState(settings, target, now) {
    const until = (settings.offUntil && settings.offUntil[target]) || 0;
    if (until > now) return { off: true, until };
    const flag = target === 'effects' ? settings.effectsEnabled : settings.sites[target];
    return { off: flag === false, until: 0 };
  }

  // null, or { target, phase: 'wait' | 'confirm' | 'expired', readyAt, expiresAt }.
  function requestState(settings, now) {
    const r = settings.request;
    if (!r) return null;
    const expiresAt = r.readyAt + SB.lock.CONFIRM_MS;
    let phase = 'wait';
    if (now >= expiresAt) phase = 'expired';
    else if (now >= r.readyAt) phase = 'confirm';
    return { target: r.target, phase, readyAt: r.readyAt, expiresAt };
  }

  // Fills static texts: data-i18n (text), data-i18n-aria (aria-label).
  function apply(root) {
    document.documentElement.lang = SB.i18n.lang();
    for (const e of root.querySelectorAll('[data-i18n]')) e.textContent = t(e.dataset.i18n);
    for (const e of root.querySelectorAll('[data-i18n-aria]')) e.setAttribute('aria-label', t(e.dataset.i18nAria));
  }

  // Wires the "EN | AZ" buttons (aria-pressed). `onError` is called if saving fails.
  function bindLanguage(group, onError) {
    const buttons = [...group.querySelectorAll('button[data-lang]')];
    const mark = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === SB.i18n.lang())));
    for (const b of buttons) {
      b.addEventListener('click', () => {
        SB.storage.setLanguage(b.dataset.lang).catch(onError);
      });
    }
    mark();
    return mark;
  }

  SB.ui = { name, duration, clock, timeOfDay, offState, requestState, apply, bindLanguage };
})();
