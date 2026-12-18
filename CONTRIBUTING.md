# Contributing

## Layout
- `manifest.json`: Chrome extension manifest (version 3).
- `src/background.js`: service worker. It owns the daily numbers.
- `src/content/`: one file per site (`youtube.js`, `instagram.js`, ...), plus `nudge.js` (popup and questionnaire) and `effects.js` (page effects).
- `src/lib/`: shared code. `timer.js`, `escalation.js` and `questions.js` are pure and have tests. `storage.js` keeps settings. `blocker.js` is the shared blocking engine.
- `src/styles/`: `blocker.css` and `effects.css`.
- `src/popup/`: the toolbar popup.
- `tests/`: unit tests. `docs/`: plans and the manual test list.

It is plain JavaScript. There is no build step and no dependencies. Edit a file, reload the extension, reload the tab.

## Selector rules
- Never match visible text. Sites show different languages.
- Never use generated class names (random letters and numbers). They change often.
- Use stable hooks: element names, `href` patterns, `role`, `data-*` attributes.
- Never hide a container that may hold a feed. Hide the small item only.
- Use `:has` only on small items, not on large containers. It can be slow.

## Fix a broken selector
1. Open the site and reproduce the problem. Open DevTools and inspect the element that should be blocked.
2. Find a stable hook for it (see the rules above).
3. Change the selector in the site file in `src/content/`.
4. Reload the extension and the tab. Test with [docs/testing.md](docs/testing.md).
5. Check that messages and normal use of the site still work.

## Add an effect
1. Add one object to `EFFECT_LIST` in `src/content/effects.js`: `name`, `isAvailable(ctx)`, `apply(ctx)`, `revert(ctx)`. `apply` runs again after feed changes, so it must be safe to repeat. `revert` must remove everything.
2. Add the name to `EFFECTS` in `src/lib/escalation.js`.
3. Add its CSS in `src/styles/effects.css`, keyed on `html[data-sb-fx~="name"]`.
4. Add it to the effects list in the README and in `docs/testing.md`.

## Safety rules for effects
- Use CSS only. Never move, delete or add site elements. Marks are `data-sb-fx-*` attributes.
- Touch only the feed. Never text boxes, editors, messages, settings, login or payment pages.
- Pause while the user types.
- If the effect cannot find the feed, skip it.
- No flashing or constant motion. Respect `prefers-reduced-motion`.
- The effect must fully revert without a page reload.

## Before a pull request
- Run `node --test tests/`. All tests pass.
- Load the extension and check the Console has no errors.
- Do the "10-minute check" in [docs/testing.md](docs/testing.md), and the list for any site you changed.
- Check that videos in messages still play and that typing is never blocked.
- Keep the change small. Do not add dependencies or network requests.
