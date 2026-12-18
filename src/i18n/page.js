// Texts shown inside web pages (blocked overlay, placeholders, popup, toasts, notes), English and
// Azerbaijani. SB.page.t() reads from this table directly, so it works even if the i18n layer is
// missing. Keys are also registered with SB.i18n (when present) so other scripts can share them.
(function () {
  const SB = (globalThis.SB ??= {});

  const strings = {
    en: {
      'page.placeholder': 'Video blocked',
      'page.blocked.title': 'Blocked',
      'page.blocked.text': 'This page is blocked. Go back to what you were doing.',
      'page.blocked.home': 'Go to the home page',
      'page.note': 'Scrolling paused',

      'page.unit.minute.one': '{n} minute',
      'page.unit.minute.other': '{n} minutes',
      'page.unit.hour.one': '{n} hour',
      'page.unit.hour.other': '{n} hours',
      'page.nudge.title': 'Go back to work',
      'page.nudge.total': 'Today so far: {time} on these sites.',
      'page.nudge.leave': 'Leave',
      'page.nudge.dismiss': 'Dismiss',
      'page.nudge.earn': 'Earn 3 minutes ({n} left)',
      'page.nudge.earnUnavailable': 'Extra time is not available right now.',
      'page.nudge.noneLeft': 'No questionnaires left today. They reset at midnight.',
      'page.error.reach': 'Could not reach the extension. Try again.',

      'page.quiz.counter': 'Question {i} of {n}',
      'page.quiz.next': 'Next',
      'page.quiz.finish': 'Finish',
      'page.quiz.cancel': 'Cancel',
      'page.quiz.wait': 'Wait {s}s',
      'page.hint.choice': 'Choose one option.',
      'page.hint.copy': 'Type the sentence exactly as shown.',
      'page.hint.short': 'Write at least {min} characters ({n} so far).',
      'page.hint.real': 'Write a real answer, not one repeated character.',
      'page.hint.almost': 'Good. Almost there.',
      'page.hint.ready': 'Ready.',

      'page.toast.granted': '3 minutes. Make them count.',
      'page.toast.handled': 'This was already handled in another tab.',
    },
    az: {
      'page.placeholder': 'Video bloklanıb',
      'page.blocked.title': 'Bloklanıb',
      'page.blocked.text': 'Bu səhifə bloklanıb. Öz işinə qayıt.',
      'page.blocked.home': 'Ana səhifəyə keç',
      'page.note': 'Sürüşdürmə dayandırılıb',

      'page.unit.minute.one': '{n} dəqiqə',
      'page.unit.minute.other': '{n} dəqiqə',
      'page.unit.hour.one': '{n} saat',
      'page.unit.hour.other': '{n} saat',
      'page.nudge.title': 'İşinə qayıt',
      'page.nudge.total': 'Bu gün bu saytlarda: {time}.',
      'page.nudge.leave': 'Çıx',
      'page.nudge.dismiss': 'Bağla',
      'page.nudge.earn': '3 dəqiqə qazan ({n} qalıb)',
      'page.nudge.earnUnavailable': 'Əlavə vaxt hazırda mümkün deyil.',
      'page.nudge.noneLeft': 'Bu gün üçün sorğular bitib. Gecə yarısı yenilənəcək.',
      'page.error.reach': 'Əlavə ilə əlaqə alınmadı. Yenidən cəhd et.',

      'page.quiz.counter': 'Sual {i}/{n}',
      'page.quiz.next': 'Növbəti',
      'page.quiz.finish': 'Bitir',
      'page.quiz.cancel': 'Ləğv et',
      'page.quiz.wait': 'Gözlə: {s} san',
      'page.hint.choice': 'Variantlardan birini seç.',
      'page.hint.copy': 'Cümləni göstərildiyi kimi yaz.',
      'page.hint.short': 'Ən azı {min} simvol yaz (hələlik {n}).',
      'page.hint.real': 'Həqiqi cavab yaz, eyni simvolu təkrarlama.',
      'page.hint.almost': 'Yaxşıdır. Az qalıb.',
      'page.hint.ready': 'Hazırdır.',

      'page.toast.granted': '3 dəqiqən var. Səmərəli keçir.',
      'page.toast.handled': 'Bu, artıq başqa tabda həll olunub.',
    },
  };

  const guard = (fn, fallback) => { try { return fn(); } catch (e) { return fallback; } };

  function lang() {
    return guard(() => SB.i18n.lang(), 'en') === 'az' ? 'az' : 'en';
  }

  // t(key, params, lang): `lang` pins a language (e.g. an open questionnaire); default is the current one.
  function t(key, params, forLang) {
    const l = forLang === 'az' || forLang === 'en' ? forLang : lang();
    const text = strings[l][key] ?? strings.en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (m, name) => (params && name in params ? String(params[name]) : m));
  }

  // "1 minute", "5 minutes", "2 hours 5 minutes"; Azerbaijani has no plural after a number.
  function duration(ms, forLang) {
    const m = Math.floor(Math.max(0, ms || 0) / 60000);
    const unit = (kind, n) => t(`page.unit.${kind}.${n === 1 ? 'one' : 'other'}`, { n }, forLang);
    return m < 60 ? unit('minute', m) : `${unit('hour', Math.floor(m / 60))} ${unit('minute', m % 60)}`;
  }

  // Resolves once the stored language is known (also when i18n is missing or fails).
  const ready = () => guard(() => Promise.resolve(SB.i18n.ready).catch(() => {}), Promise.resolve());

  // Returns an unsubscribe function.
  const onChange = (cb) => guard(() => SB.i18n.onChange(cb), () => {});

  guard(() => SB.i18n.add(strings));

  SB.page = { strings, t, lang, duration, ready, onChange };
})();
