# Shorts Blocker

A Chrome extension that blocks short videos, feed videos and stories. It also counts your time on these sites. If you keep scrolling, it gets in your way on purpose.

It adds friction. It is not a lock. Switching it off is slow on purpose, but anyone can disable or remove it at `chrome://extensions` at any time.

## What it blocks
- **YouTube:** Shorts only.
- **Instagram:** videos, Reels and Stories.
- **Facebook:** videos, Reels, Watch and Stories.
- **LinkedIn:** videos.
- **X:** videos.

A blocked page shows a "Blocked" message. A blocked video in a feed shows a small "Video blocked" box. Post text stays visible.

Videos in private messages stay viewable.

Normal YouTube videos are not blocked. They are not counted and they are never interrupted.

## The reminder after each minute
The extension counts the time you spend on the five sites. It counts only while a tab is visible and in focus. There is one total for the day, shared by all five sites. The total starts again at midnight (your local time).

After every minute of counted time, a popup shows:
- today's total time,
- a short, random message,
- three choices: **Leave** (closes the tab), **Dismiss** (closes the popup) and **Earn 3 minutes**.

If you are typing, the popup waits until you stop. It never clears or covers your text.

A site that is switched off (see "Switching off is slow on purpose") is not counted and not interrupted.

## The questionnaire
**Earn 3 minutes** opens a questionnaire.
- It has 5 random questions, one at a time.
- You must wait 5 seconds on each question.
- Some questions need a typed answer, some ask you to copy a sentence, some are multiple choice.
- Your answers are never saved or sent.
- If you close it early, you earn nothing.

If you finish, you get 3 safe minutes. During safe minutes there are no popups and no page effects. Video blocking stays on. The time still counts toward the daily total.

You can do this 3 times a day, so 9 safe minutes at most.

## Page effects (please read before you install)
This extension deliberately messes with the feeds of the five sites when you keep scrolling. This is the main idea. It is meant to be annoying. It is also safe and reversible.

**When effects start**
- When you dismiss the popup, one random effect starts. The next dismissal replaces it with another one.
- After 10 minutes in one day (all five sites together), two effects run at once. After that, one more effect is added for every extra 5 minutes, up to four.

**The effects**
- **rotate:** images turn by a fixed random angle.
- **shuffle:** feed posts swap places on screen (only the look changes).
- **vanish:** posts disappear one by one. They keep their space.
- **scroll-lock:** scrolling is locked for 10 seconds at a time. A small note tells you.
- **grayscale:** images turn gray.
- **blur:** images are blurred until you hover over them or focus them.
- **shrink:** feed posts become smaller.
- **cover:** images are covered with the words "Back to work".

**Safety**
- Effects use CSS only. The extension does not move or delete the site's elements.
- Effects touch only the feed. Messages, settings, login and payment pages, text boxes and open dialogs are left alone.
- Effects pause while you type. Your half-written posts and comments are not lost.
- No flashing and no constant motion. Animations are off if your system asks for reduced motion.
- Effects stop during safe minutes and at the daily reset.

**How to switch effects off**
- It is slow on purpose. See the next section.

## Switching off is slow on purpose
The extension makes it hard to switch things off. This is part of the idea. It applies to each of the five sites and to "Mess with the page" (the effects).

- The toolbar menu only shows the status. It has no off switch.
- To switch something off, open **Settings** and choose **Turn off…**.
- Then you answer 5 questions. You wait 10 seconds on each one.
- Then you wait 10 minutes.
- Then you come back and confirm within 10 minutes.
- It is then off for 1 hour. After that it turns on again by itself.
- Only one request can run at a time.
- Switching on again, and cancelling a request, take one click.

If you close or reload Settings halfway through the questions, you start over. Nothing turns off by itself.

You can always disable or remove the extension at `chrome://extensions`. The extension cannot stop that, and it does not try.

Settings from version 1.0.0 that said "off" are reset to "on".

## Languages
The extension speaks English and Azerbaijani. On first use it follows your browser language. Use **EN | AZ** in the toolbar menu or in Settings to choose. Your choice wins. It covers the menu, Settings, the reminder, the questions, the "Blocked" page and the effects. When you copy a sentence in Azerbaijani, plain Latin letters are accepted (for example e for ə).

Azərbaycanca: Shorts Blocker YouTube, Instagram, Facebook, LinkedIn və X saytlarında qısa videoları, lent videolarını və hekayələri bloklayır. Orada keçirdiyin vaxtı sayır, hər dəqiqədən sonra xatırladır və sən davam etsən, lenti qəsdən qarışdırır. Menyuda EN | AZ düyməsi var, dili oradan seçə bilərsən. Söndürmək qəsdən çətinləşdirilib, amma `chrome://extensions` səhifəsində əlavəni istənilən vaxt söndürə və ya silə bilərsən.

## Install from GitHub
1. Get the files from this repository. Either:
   - choose **Code**, then **Download ZIP**, and unzip it, or
   - clone it with `git clone`.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the project folder (the one that contains `manifest.json`).
5. Optional: pin the extension from the puzzle icon in the toolbar.

Open a tab on one of the five sites again after you install. Tabs that were already open need a reload.

## Update
1. Get the new files from this repository. Replace the old folder, or run `git pull`.
2. Open `chrome://extensions` and click the reload icon on the extension card.
3. Reload the site tabs.

## Remove
Open `chrome://extensions` and click **Remove** on the extension card. This also deletes everything it stored. Then you can delete the folder.

## Permissions
- **storage:** keeps your settings (language, off times) and today's numbers in this browser.
- **Running on the five sites:** the extension runs on YouTube, Instagram, Facebook, LinkedIn and X (including twitter.com). It does this to block videos, count time and show the popup.

It asks for nothing else. No tabs, history, cookies or web requests. It makes no network requests. See [PRIVACY.md](PRIVACY.md).

## Known limits
- This is friction, not a lock. You can disable or remove it at `chrome://extensions`.
- Sites change their pages often. Blocking can break and need a fix. See [CONTRIBUTING.md](CONTRIBUTING.md).
- On a YouTube channel page, the Shorts tab stays visible. If you click it, the page shows "Blocked".
- If you change the computer clock, the day may reset.
- The logged-in pages of each site still need wider testing.

## Run the unit tests
You need Node.js. In the project folder:

```
node --test tests/
```

## More documents
- [Manual testing](docs/testing.md)
- [Privacy](PRIVACY.md)
- [Contributing](CONTRIBUTING.md)
- Plans: [v1](docs/plans/v1.md) (blocking), [v2](docs/plans/v2.md) (time, popup, questionnaire), [v3](docs/plans/v3.md) (page effects), [v1.1](docs/plans/v1.1.md) (languages and slow switching off)
- [License](LICENSE) (MIT)
