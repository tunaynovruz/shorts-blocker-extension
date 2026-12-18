# Contributing

**English** | [Azərbaycanca](CONTRIBUTING.az.md)

## Layout
- `manifest.json`: Chrome extension manifest (version 3).
- `src/background.js`: service worker. It owns the daily numbers.
- `src/content/`: one file per site (`youtube.js`, `instagram.js`, ...), plus `nudge.js` (popup and questionnaire) and `effects.js` (page effects).
- `src/lib/`: shared code. `lock.js` holds the pure rules for switching off (no browser calls, tested). `i18n.js` is the small translation helper. `timer.js`, `escalation.js` and `questions.js` are pure and have tests. `storage.js` keeps settings. `blocker.js` is the shared blocking engine.
- `src/styles/`: `blocker.css` and `effects.css`.
- `src/popup/`: the toolbar menu. It shows status only.
- `src/settings/`: the Settings page, where the slow switch-off flow lives.
- `src/i18n/`: strings. `ui.js` is for the menu and Settings, `page.js` is for the Blocked page, effects and page texts. Questions and reminder messages are in `src/lib/questions.js`.
- `tests/`: unit tests. `docs/`: plans and the manual test list.

It is plain JavaScript. There is no build step and no dependencies. Edit a file, reload the extension, reload the tab.

## Load order
In each content script list in `manifest.json`, the order is: `lock.js`, `storage.js`, `i18n.js`, `src/i18n/page.js`, `questions.js`, then the other files. `lock.js` must come first, and `i18n.js` must come before any file that adds strings. Settings and the menu load `lock.js`, `storage.js`, `i18n.js` and `src/i18n/ui.js`.

## Strings and languages
- Every shown text comes from the string tables (`SB.i18n.t(key)`, or `SB.page` in content scripts). Do not write text directly in code.
- Add a string to both `en` and `az`, with the same key.
- Use placeholders like `{minutes}`. Never attach a case suffix to a placeholder. Write the sentence so the placeholder stands alone.
- To add a language: add its code to `LANGS` in `src/lib/i18n.js`, fill every key, add a button next to EN and AZ in the menu and in Settings, and add it to `LANGUAGES` in `src/lib/storage.js`.
- Keep the Azerbaijani natural and informal (sən). It is Azerbaijani, not Turkish.

## Friction rules
- There must be no direct way to switch a site or the effects off. All off paths go through `lock.js` (request, wait, confirm).
- Switching on and cancelling must stay one click.
- Friction must stay honest. No hidden controls, no fake buttons, no trick that stops the user from disabling the extension at `chrome://extensions`.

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
4. Add it to the effects list in `README.md`, `README.az.md`, `docs/testing.md` and `docs/testing.az.md`.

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
- If you change a document that has an `.az.md` version, update both in the same change. If you cannot write Azerbaijani, say so in the pull request.
