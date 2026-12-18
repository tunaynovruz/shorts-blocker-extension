// Popup messages and questionnaire questions. Pure: randomness and time are passed in.
// {minutes} becomes "1 minute" or "N minutes" (the unit is included).
(function () {
  const SB = (globalThis.SB ??= {});

  const messages = [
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
  ];

  const list = [
    { id: 't1', type: 'text', minLength: 15, prompt: 'What were you supposed to be doing right now?' },
    { id: 't2', type: 'text', minLength: 20, prompt: 'You have spent {minutes} here today. Name one useful thing you got from it.' },
    { id: 't3', type: 'text', minLength: 15, prompt: 'What could you have finished in {minutes}?' },
    { id: 't4', type: 'text', minLength: 20, prompt: 'Explain to your boss, teacher or future self why you are here instead of working.' },
    { id: 't5', type: 'text', minLength: 15, prompt: 'Which task are you avoiding? Be honest, nobody is watching.' },
    { id: 't6', type: 'text', minLength: 20, prompt: 'Describe the last video you saw. Was it worth {minutes} of your day?' },
    { id: 't7', type: 'text', minLength: 15, prompt: 'Write one thing you will do right after you close this tab.' },
    { id: 't8', type: 'text', minLength: 20, prompt: 'Why do you need 3 more minutes? Make it a good reason.' },
    { id: 't9', type: 'text', minLength: 15, prompt: 'What is the smallest first step of the work you are skipping?' },

    { id: 'c1', type: 'copy', prompt: 'Type this sentence exactly:', text: 'I am choosing to waste 3 more minutes.' },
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
    { id: 'o5', type: 'choice', prompt: 'How many videos will you watch in these 3 minutes?',
      options: ['Only one', 'About ten', 'I will lose count'] },
    { id: 'o6', type: 'choice', prompt: 'Will you really use the next 3 minutes well?',
      options: ['Yes, I promise', 'No, but I want them anyway', 'Ask me later'] },
    { id: 'o7', type: 'choice', prompt: 'What would you tell a friend who is doing this?',
      options: ['Go and do your work', 'Nothing, I would join them', 'Send me the link'] },
    { id: 'o8', type: 'choice', prompt: 'Pick the best excuse:',
      options: ['I am just resting my brain', 'It is research', 'I will start in five minutes'] },
  ];

  function fill(text, totalMs) {
    const m = Math.floor(Math.max(0, totalMs || 0) / 60000);
    return text.replaceAll('{minutes}', `${m} ${m === 1 ? 'minute' : 'minutes'}`);
  }

  function shuffle(items, random) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(random() * (i + 1)));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickMessage(random, totalMs) {
    const i = Math.min(messages.length - 1, Math.floor(random() * messages.length));
    return fill(messages[i], totalMs);
  }

  function pick({ count, random, totalMs }) {
    return shuffle(list, random).slice(0, Math.max(0, count)).map((q) => {
      const out = { ...q, prompt: fill(q.prompt, totalMs) };
      if (q.text) out.text = fill(q.text, totalMs);
      if (q.options) out.options = [...q.options];
      return out;
    });
  }

  // `question` is a picked question (placeholders already filled).
  function isValidAnswer(question, answer) {
    if (typeof answer !== 'string') return false;
    const a = answer.trim();
    if (question.type === 'copy') return a.toLowerCase() === question.text.trim().toLowerCase();
    if (question.type === 'choice') return question.options.includes(answer);
    if (question.type === 'text') {
      const chars = new Set(a.replace(/\s/g, ''));
      return a.length >= question.minLength && chars.size > 1;
    }
    return false;
  }

  SB.questions = { messages, list, pickMessage, pick, isValidAnswer };
})();
