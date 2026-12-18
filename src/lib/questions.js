// Popup messages and questionnaire questions, in English ('en') and Azerbaijani ('az').
// Pure: randomness and time are passed in; no dependency on the i18n layer.
// {minutes} becomes "1 minute" / "N minutes" (en) or "N dəqiqə" (az); the unit is included.
// purpose: 'earn' (extra 3 minutes), 'off' (switching blocking off) or 'both' (the default).
// Every question has the same id, type and purpose in both languages.
(function () {
  const SB = (globalThis.SB ??= {});

  const messages = {
    en: [
      'You have spent {minutes} here today. Your to-do list is still waiting.',
      'Still scrolling? That is {minutes} today. The real work did not do itself.',
      '{minutes} gone. Nobody will give them back.',
      'Hello. Remember the thing you were going to do? It misses you.',
      'This is {minutes} of your day. Was it a good deal?',
      'Short videos are short. {minutes} of them is not.',
      'Your future self is looking at the clock. {minutes} today.',
      'Plot twist: the feed never ends. You can.',
      'Just one more video? That was {minutes} ago.',
      'Your tasks called. They are not angry, just disappointed.',
      'Great news: you can stop now. {minutes} is already plenty.',
      'You came for one quick look. That was a while ago.',
      'Time check: {minutes} today. Something useful is still undone.',
      'The scroll is easy. The task is waiting. Go and do the task.',
      'Careful, {minutes} can disappear very fast here.',
    ],
    az: [
      'Bu gün burada {minutes} keçirmisən. Görüləcək işlərin siyahısı hələ gözləyir.',
      'Hələ də sürüşdürürsən? Bu gün {minutes} oldu. Əsl iş özü-özünə görülməyəcək.',
      '{minutes} getdi. Heç kim geri qaytarmayacaq.',
      'Salam. Görəcəyin o iş yadındadır? Sənin üçün darıxıb.',
      'Günündən {minutes} burada qaldı. Dəydi?',
      'Videolar qısadır. Amma {minutes} qısa deyil.',
      'Gələcəkdəki sən saata baxır. Bu gün {minutes}.',
      'Sürpriz: lent heç vaxt bitmir. Sən isə dayana bilərsən.',
      'Yalnız bir video daha? Bunu artıq {minutes} əvvəl demişdin.',
      'İşlərin zəng etdi. Hirslənməyiblər, sadəcə inciyiblər.',
      'Əla xəbər: indi dayana bilərsən. {minutes} artıq kifayətdir.',
      'Bircə dəfə baxıb çıxacaqdın. Bu, çoxdan idi.',
      'Saata bax: bu gün {minutes}. Faydalı iş isə hələ yarımçıqdır.',
      'Sürüşdürmək asandır. İş isə gözləyir. Get, işini gör.',
      'Diqqətli ol, burada {minutes} çox tez əriyir.',
    ],
  };

  const list = {
    en: [
      { id: 't1', type: 'text', minLength: 15, prompt: 'What were you supposed to be doing right now?' },
      { id: 't2', type: 'text', minLength: 20, prompt: 'You have spent {minutes} here today. Name one useful thing you got from it.' },
      { id: 't3', type: 'text', minLength: 15, prompt: 'What could you have finished in {minutes}?' },
      { id: 't4', type: 'text', minLength: 20, prompt: 'Explain to your boss, teacher or future self why you are here instead of working.' },
      { id: 't5', type: 'text', minLength: 15, prompt: 'Which task are you avoiding? Be honest, nobody is watching.' },
      { id: 't6', type: 'text', minLength: 20, prompt: 'Describe the last video you saw. Was it worth {minutes} of your day?' },
      { id: 't7', type: 'text', minLength: 15, prompt: 'Write one thing you will do right after you close this tab.' },
      { id: 't8', type: 'text', minLength: 20, purpose: 'earn', prompt: 'Why do you need 3 more minutes? Make it a good reason.' },
      { id: 't9', type: 'text', minLength: 15, prompt: 'What is the smallest first step of the work you are skipping?' },

      { id: 'c1', type: 'copy', purpose: 'earn', prompt: 'Type this sentence exactly:', text: 'I am choosing to waste 3 more minutes.' },
      { id: 'c2', type: 'copy', prompt: 'Type this, slowly:', text: 'I have already wasted {minutes} today.' },
      { id: 'c3', type: 'copy', prompt: 'Please type:', text: 'My work can wait, said nobody ever.' },
      { id: 'c4', type: 'copy', prompt: 'Type this to continue:', text: 'The feed will still be here after my work.' },
      { id: 'c5', type: 'copy', prompt: 'Copy this line by hand:', text: 'I had a plan today, and this was not it.' },
      { id: 'c6', type: 'copy', prompt: 'Type this out:', text: 'Just one more video is never just one.' },
      { id: 'c7', type: 'copy', prompt: 'Retype this, no copy and paste:', text: 'I could be doing something useful right now.' },
      { id: 'c8', type: 'copy', prompt: 'Type this honest sentence:', text: 'These {minutes} were not my best idea.' },

      { id: 'o1', type: 'choice', prompt: 'How productive do you feel right now?',
        options: ['Very productive (I am lying)', 'Not at all', 'I prefer not to answer'] },
      { id: 'o2', type: 'choice', prompt: 'What is the main reason you are here?',
        options: ['I was bored', 'I was avoiding something', 'My thumb did it, not me'] },
      { id: 'o3', type: 'choice', prompt: 'You have spent {minutes} here. How does that feel?',
        options: ['Fine, I guess', 'Slightly guilty', 'What minutes?'] },
      { id: 'o4', type: 'choice', prompt: 'What is waiting for you?',
        options: ['An important task', 'An email I fear', 'Something I will do tomorrow (again)'] },
      { id: 'o5', type: 'choice', purpose: 'earn', prompt: 'How many videos will you watch in these 3 minutes?',
        options: ['Only one', 'About ten', 'I will lose count'] },
      { id: 'o6', type: 'choice', purpose: 'earn', prompt: 'Will you really use the next 3 minutes well?',
        options: ['Yes, I promise', 'No, but I want them anyway', 'Ask me later'] },
      { id: 'o7', type: 'choice', prompt: 'What would you tell a friend who is doing this?',
        options: ['Go and do your work', 'Nothing, I would join them', 'Send me the link'] },
      { id: 'o8', type: 'choice', prompt: 'Pick the best excuse:',
        options: ['I am just resting my brain', 'It is research', 'I will start in five minutes'] },

      // Only when the user wants to switch blocking off.
      { id: 'f1', type: 'text', minLength: 20, purpose: 'off', prompt: 'What do you need to see that is worth an hour without blocking?' },
      { id: 'f2', type: 'text', minLength: 15, purpose: 'off', prompt: 'What exactly will you do once blocking is off?' },
      { id: 'f3', type: 'text', minLength: 15, purpose: 'off', prompt: 'Why did you turn blocking on in the first place?' },
      { id: 'f4', type: 'text', minLength: 20, purpose: 'off', prompt: 'Is there a way to do this without switching blocking off? Describe it.' },
      { id: 'f5', type: 'text', minLength: 10, purpose: 'off', prompt: 'When will you switch blocking back on? Write a time.' },
      { id: 'f6', type: 'copy', purpose: 'off', prompt: 'Type this, and mean it:', text: 'I am turning off the help I asked for.' },
      { id: 'f7', type: 'copy', purpose: 'off', prompt: 'Type this sentence:', text: 'I turned this on for a good reason, and I know it.' },
      { id: 'f8', type: 'copy', purpose: 'off', prompt: 'Copy this line by hand:', text: 'Blocking was my own idea, and now I am undoing it.' },
      { id: 'f9', type: 'choice', purpose: 'off', prompt: 'How will you feel one hour from now?',
        options: ['Fine, nothing changed', 'Sorry I switched it off', 'Too busy scrolling to notice'] },
      { id: 'f10', type: 'choice', purpose: 'off', prompt: 'Why are you switching it off?',
        options: ['I really need it', 'I am bored', 'I am tired of the reminders'] },
      { id: 'f11', type: 'choice', purpose: 'off', prompt: 'Who set up this blocker?',
        options: ['Past me, who was wiser', 'Past me, who was firmer', 'Nobody, it switched on by itself'] },
    ],
    az: [
      { id: 't1', type: 'text', minLength: 15, prompt: 'İndi əslində nə etməli idin?' },
      { id: 't2', type: 'text', minLength: 20, prompt: 'Bu gün burada {minutes} keçirmisən. Burada öyrəndiyin bir faydalı şeyi yaz.' },
      { id: 't3', type: 'text', minLength: 15, prompt: 'Bu {minutes} ərzində nəyi bitirə bilərdin?' },
      { id: 't4', type: 'text', minLength: 20, prompt: 'Müdirinə, müəlliminə və ya gələcəkdəki özünə izah et: niyə işləmək əvəzinə buradasan?' },
      { id: 't5', type: 'text', minLength: 15, prompt: 'Hansı işdən qaçırsan? Dürüst yaz, heç kim baxmır.' },
      { id: 't6', type: 'text', minLength: 20, prompt: 'Son baxdığın videonu təsvir et. Günündən {minutes} buna dəyərdi?' },
      { id: 't7', type: 'text', minLength: 15, prompt: 'Bu tabı bağlayan kimi edəcəyin bir şeyi yaz.' },
      { id: 't8', type: 'text', minLength: 20, purpose: 'earn', prompt: 'Niyə sənə daha 3 dəqiqə lazımdır? Yaxşı səbəb yaz.' },
      { id: 't9', type: 'text', minLength: 15, prompt: 'Qaçdığın işin ən kiçik ilk addımı nədir?' },

      { id: 'c1', type: 'copy', purpose: 'earn', prompt: 'Bu cümləni olduğu kimi yaz:', text: 'Mən daha 3 dəqiqə itirməyi seçirəm.' },
      { id: 'c2', type: 'copy', prompt: 'Bunu yavaş-yavaş yaz:', text: 'Bu gün artıq {minutes} itirmişəm.' },
      { id: 'c3', type: 'copy', prompt: 'Zəhmət olmasa, yaz:', text: 'Hələ heç kim işim gözləyər deməyib.' },
      { id: 'c4', type: 'copy', prompt: 'Davam etmək üçün yaz:', text: 'Lent işimdən sonra da burada olacaq.' },
      { id: 'c5', type: 'copy', prompt: 'Bu sətri əllə köçür:', text: 'Bu gün planım vardı, amma bu deyildi.' },
      { id: 'c6', type: 'copy', prompt: 'Bunu yaz:', text: 'Bir video daha heç vaxt bir video ilə bitmir.' },
      { id: 'c7', type: 'copy', prompt: 'Bunu özün yaz, kopyala-yapışdır olmaz:', text: 'İndi faydalı bir iş görə bilərdim.' },
      { id: 'c8', type: 'copy', prompt: 'Bu dürüst cümləni yaz:', text: 'Bu {minutes} ən yaxşı fikrim deyildi.' },

      { id: 'o1', type: 'choice', prompt: 'İndi özünü nə qədər məhsuldar hiss edirsən?',
        options: ['Çox məhsuldar (yalan deyirəm)', 'Heç də yox', 'Cavab verməmək istəyirəm'] },
      { id: 'o2', type: 'choice', prompt: 'Burada olmağının əsas səbəbi nədir?',
        options: ['Darıxırdım', 'Nədənsə qaçırdım', 'Mən yox, barmağım elədi'] },
      { id: 'o3', type: 'choice', prompt: 'Burada {minutes} keçirmisən. Özünü necə hiss edirsən?',
        options: ['Yaxşı, deyəsən', 'Bir az günahkar', 'Hansı dəqiqələr?'] },
      { id: 'o4', type: 'choice', prompt: 'Səni nə gözləyir?',
        options: ['Vacib bir iş', 'Açmağa qorxduğum e-məktub', 'Sabaha saxladığım iş (yenə)'] },
      { id: 'o5', type: 'choice', purpose: 'earn', prompt: 'Bu 3 dəqiqədə neçə video izləyəcəksən?',
        options: ['Cəmi bir', 'Təxminən on', 'Sayını itirəcəyəm'] },
      { id: 'o6', type: 'choice', purpose: 'earn', prompt: 'Növbəti 3 dəqiqədən doğrudan yaxşı istifadə edəcəksən?',
        options: ['Bəli, söz verirəm', 'Xeyr, amma yenə də istəyirəm', 'Sonra soruş'] },
      { id: 'o7', type: 'choice', prompt: 'Bunu edən dostuna nə deyərdin?',
        options: ['Get, işini gör', 'Heç nə, mən də qoşulardım', 'Linki mənə göndər'] },
      { id: 'o8', type: 'choice', prompt: 'Ən yaxşı bəhanəni seç:',
        options: ['Sadəcə beynimi dincəldirəm', 'Bu araşdırmadır', 'Beş dəqiqədən sonra başlayacağam'] },

      { id: 'f1', type: 'text', minLength: 20, purpose: 'off', prompt: 'Nəyi görmək lazımdır ki, bir saat bloksuz qalmağa dəysin?' },
      { id: 'f2', type: 'text', minLength: 15, purpose: 'off', prompt: 'Bloklama söndürüləndən sonra tam olaraq nə edəcəksən?' },
      { id: 'f3', type: 'text', minLength: 15, purpose: 'off', prompt: 'Bloklamanı ilk dəfə niyə yandırmışdın?' },
      { id: 'f4', type: 'text', minLength: 20, purpose: 'off', prompt: 'Bloklamanı söndürmədən bunu etməyin yolu varmı? Yaz.' },
      { id: 'f5', type: 'text', minLength: 10, purpose: 'off', prompt: 'Bloklamanı nə vaxt yenidən yandıracaqsan? Konkret vaxt yaz.' },
      { id: 'f6', type: 'copy', purpose: 'off', prompt: 'Bunu ürəkdən yaz:', text: 'Özüm istədiyim köməyi söndürürəm.' },
      { id: 'f7', type: 'copy', purpose: 'off', prompt: 'Bu cümləni yaz:', text: 'Bunu yandırmağımın yaxşı səbəbi vardı və bunu bilirəm.' },
      { id: 'f8', type: 'copy', purpose: 'off', prompt: 'Bu sətri əllə köçür:', text: 'Bloklama mənim öz fikrim idi, indi onu ləğv edirəm.' },
      { id: 'f9', type: 'choice', purpose: 'off', prompt: 'Bir saat sonra özünü necə hiss edəcəksən?',
        options: ['Yaxşı, heç nə dəyişməyib', 'Söndürdüyümə peşman', 'Hiss etməyə vaxtım olmayacaq, sürüşdürəcəyəm'] },
      { id: 'f10', type: 'choice', purpose: 'off', prompt: 'Niyə söndürürsən?',
        options: ['Həqiqətən lazımdır', 'Darıxıram', 'Xatırlatmalardan bezmişəm'] },
      { id: 'f11', type: 'choice', purpose: 'off', prompt: 'Bu bloklamanı kim qurub?',
        options: ['Keçmişdəki ağıllı mən', 'Keçmişdəki qətiyyətli mən', 'Heç kim, özü yanıb'] },
    ],
  };
  for (const qs of Object.values(list)) for (const q of qs) q.purpose ??= 'both';

  const langOf = (lang) => (lang === 'az' ? 'az' : 'en');

  function fill(text, totalMs, lang) {
    const m = Math.floor(Math.max(0, totalMs || 0) / 60000);
    const words = lang === 'az' ? `${m} dəqiqə` : `${m} ${m === 1 ? 'minute' : 'minutes'}`;
    return text.replaceAll('{minutes}', words);
  }

  function shuffle(items, random) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(random() * (i + 1)));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickMessage(random, totalMs, lang = 'en') {
    const l = langOf(lang);
    const i = Math.min(messages[l].length - 1, Math.floor(random() * messages[l].length));
    return fill(messages[l][i], totalMs, l);
  }

  // purpose 'earn' = extra time, 'off' = switching blocking off. Each also gets the general questions.
  function pick({ count, random, totalMs, lang = 'en', purpose = 'earn' }) {
    const l = langOf(lang);
    const want = purpose === 'off' ? 'off' : 'earn';
    // Under a minute, "0 minutes" would read oddly, so questions that mention the total are left out.
    const pool = list[l].filter((q) => (q.purpose === 'both' || q.purpose === want) &&
      !((totalMs || 0) < 60000 && (q.prompt + (q.text || '')).includes('{minutes}')));
    return shuffle(pool, random).slice(0, Math.max(0, count)).map((q) => {
      const out = { ...q, prompt: fill(q.prompt, totalMs, l) };
      if (q.text) out.text = fill(q.text, totalMs, l);
      if (q.options) out.options = [...q.options];
      return out;
    });
  }

  // For comparing typed text: Azerbaijani-aware lower case, plain Latin letters accepted for
  // the Azerbaijani ones, repeated spaces and curly quotes ignored.
  const PLAIN = { ə: 'e', ä: 'e', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g' };
  function fold(s) {
    return s.normalize('NFC')
      .replace(/[İIı]/g, 'i')
      .toLowerCase()
      .replace(/[əäöüşçğ]/g, (c) => PLAIN[c])
      .replace(/[\u2018\u2019\u201B\u02BC\u02BB\u0060\u00B4]/g, "'")
      .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // `question` is a picked question (placeholders already filled).
  function isValidAnswer(question, answer) {
    if (typeof answer !== 'string') return false;
    const a = answer.trim();
    if (question.type === 'copy') return fold(a) === fold(question.text);
    if (question.type === 'choice') return question.options.includes(answer);
    if (question.type === 'text') {
      const chars = new Set(a.replace(/\s/g, ''));
      return a.length >= question.minLength && chars.size > 1;
    }
    return false;
  }

  SB.questions = { messages, list, pickMessage, pick, isValidAnswer };
})();
