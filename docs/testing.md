# Manual testing

**English** | [Azərbaycanca](testing.az.md)

Test by hand in a normal Chrome window where you are logged in. Do one site at a time. No tools or scripts are needed.

## Load the extension and see errors
1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick this project folder.
4. After any code change, click the reload icon on the extension card, then reload the site tab.

To see errors:
- On `chrome://extensions`, click **Errors** on the extension card. It appears only when there are errors.
- Click **service worker** on the card to see the background console.
- Open DevTools on the site (F12) and look at the Console for errors from the extension.

## 10-minute check
Do these in order. Stop and note the step if one fails.

1. **Loads without errors.** Load the extension. Expected: no "Errors" button on the card, and no extension errors in a site's Console.
2. **Normal YouTube video.** Open any normal video at `youtube.com/watch?v=...`. Expected: it plays, with sound. Nothing is blocked.
3. **Shorts blocked.** Open `youtube.com/shorts/<any id>`. Expected: full-page "Blocked" message with no sound. Home, search and the video sidebar have no Shorts shelf.
4. **Instagram.** Open `/reels/` and look at the home feed. Expected: "Blocked" on Reels, and "Video blocked" boxes on videos. Photos and text stay.
5. **Facebook.** Open `facebook.com/watch` and the home feed. Expected: "Blocked" on Watch, "Video blocked" on videos.
6. **LinkedIn.** Open the feed. Expected: video posts show "Video blocked". Text and images stay.
7. **X.** Open the home timeline. Expected: video posts show "Video blocked". Tweet text stays.
8. **Messages still work.** Open a chat on each site and send or play a video if you can. Expected: videos in messages play, and you can type and send.
9. **Popup after one minute.** Stay on a feed on Instagram, Facebook, LinkedIn or X (not YouTube) for about one minute with the tab in focus. Expected: the "Go back to work" popup appears. It shows today's time and the buttons Leave, Dismiss and Earn 3 minutes.
10. **Dismiss gives an effect.** Click **Dismiss**. Expected: one page effect starts on the feed.
11. **Typing pauses effects.** Click a text box, such as a comment box, and type a few words. Expected: effects pause while you type, and your text stays. They return after you stop.
12. **Questionnaire.** At the next popup click **Earn 3 minutes** and finish the 5 questions. Expected: 3 quiet minutes with no popup and no effects. Video blocking stays on.
13. **No popup or effects on YouTube.** Stay on YouTube (home page and a normal video) for over a minute. Expected: no popup and no page effects. Today's time in the extension popup does not grow.
14. **Switching on is easy.** In the menu, check each site shows "On" and has no off switch. Expected: only status and a Settings link. (The full off flow is in "Switching off", below. It takes over 10 minutes.)

## Checks for every site
- **Direct visit:** type a blocked address in the address bar. You should see the full-page "Blocked" message. The link should open the home page.
- **In-site click:** from the home page, click something that leads to a blocked page. The "Blocked" message should appear without a reload.
- **Back / forward:** go from a blocked page to an allowed one and back. The message appears and disappears correctly. Sound from the allowed page still works.
- **Long scroll:** scroll the feed for a couple of minutes. No video shows or plays. Blocked videos show a small "Video blocked" box. Post text stays visible.
- **Sound:** no sound from any blocked video, even for a moment. Open a blocked page with sound on.
- **Switched off (after the off flow):** the site is not blocked. Normal playback works with sound. Nothing needs a reload.
- **Back on:** when you turn it on, or after 1 hour, blocking returns without a reload.
- **Normal use:** you can still write a post, write a comment, search, and send and read messages.
- **Messages:** videos inside private messages still play.
- **Other sites:** turning one site off does not change the others.
- **Extension reload:** reload the extension while a tab is open. The tab keeps working and the Console stays quiet.

## YouTube
Shorts shelves and items are hidden on the home page, in search and beside videos. The Shorts menu link is hidden everywhere. Shorts pages are blocked. Everything else must work as usual. YouTube has no time counting, no popup and no page effects.
- `youtube.com/shorts/<any id>` shows "Blocked".
- A channel's Shorts tab (`/@name/shorts`) shows "Blocked". The tab itself may stay visible on the channel page (it has no stable address to match), but clicking it must show "Blocked" and Back must work.
- Home page, search results and the watch page's related list: no Shorts shelf and no single Shorts items. Normal videos are still there.
- Left sidebar, the small sidebar and (mobile) the bottom bar: no Shorts link on any page.
- Subscriptions and channel pages: Shorts items are not hidden. Shorts may show there, but opening one shows "Blocked".
- Go from the home page to subscriptions and back, without a reload. Shorts items are hidden only on home, search and watch pages.
- Try another interface language. Blocking must still work.
- Mobile (`m.youtube.com`, or device mode in DevTools): no Shorts in the bottom bar or home feed.
- Play a normal video after visiting a Shorts link: it has sound.

## Instagram
Videos, Reels (`/reel/`, `/reels/`) and Stories (`/stories/`) are blocked.
- `instagram.com/reels/`, a `/reel/<id>/` link and `/stories/<name>/` show "Blocked".
- Home feed: video posts show "Video blocked". Photos and post text stay visible.
- Explore and profile grids: video items are blocked. Photos open normally.
- The Reels and Stories links and the stories tray at the top are hidden.
- Messages (`/direct/`): a video sent in a chat still plays, with sound.

## Facebook
Videos, Reels (`/reel/`), Watch (`/watch`) and Stories (`/stories/`) are blocked.
- `facebook.com/watch`, `/reel/<id>` and `/stories/` show "Blocked".
- Home feed: video posts show "Video blocked". The post text stays.
- Reels, Watch and Stories shortcuts and the stories tray are hidden.
- Groups and pages: video posts are blocked. Photo posts are not.
- Also try `web.facebook.com` and `m.facebook.com`.
- Messenger (chat window and `/messages`): a video sent in a chat still plays.

## LinkedIn
Feed videos and the video tab are blocked.
- Feed: video posts show "Video blocked". Text and images stay.
- The video tab or video page shows "Blocked".
- A video on someone's profile or in a company post is blocked.
- Messaging: a video sent in a chat still plays.

## X
Timeline and post videos are blocked on `x.com` and `twitter.com`. X has no stories.
- Home timeline and "For you": video posts show "Video blocked". Tweet text stays.
- Open a single post with a video: the video is blocked, replies still load.
- Profile "Media" tab and search results: videos are blocked.
- Also try `twitter.com` (it redirects to `x.com`).
- Direct messages: a video sent in a chat still plays.

## v2: time, popup and questionnaire
- **Totals:** the extension popup shows today's total and the time for each site. They grow only while a tab on that site is visible and in focus.
- **Hidden or unfocused tab:** switch to another window or tab for a minute. The total does not grow.
- **Switching sites:** go from one site to another. The total keeps growing, and both site times are correct.
- **Two tabs:** open two tabs on the same site. Time counts once, not twice.
- **Popup:** it appears after each counted minute, with today's total and a short message. Leave closes the tab. Dismiss closes the popup.
- **Typing:** while you type in a text box, the popup waits. Your text is never cleared or covered.
- **Questionnaire:** 5 questions, 5 seconds wait on each. A too-short answer is refused. Closing it early earns nothing. Answers are not kept after you close it.
- **Safe time:** after you finish, there are 3 minutes with no popup. Blocking stays on and time still counts.
- **Limit:** after 3 questionnaires in one day, the popup says you cannot earn more. The extension popup shows "Questionnaires left: 0".
- **Site switched off:** its time does not count and it gets no popup (needs the off flow below).
- **YouTube:** no page on YouTube is counted or gets a popup, not even `/watch`.
- **Midnight:** change the computer clock to just before midnight and wait. After midnight the totals and questionnaires left reset. Set the clock back to normal afterward. Moving the clock may reset the day.
- **Popup over a site's own window:** if the site has its own dialog open (for example a post or photo viewer), the popup still shows on top and can be used. Pressing Tab stays inside the popup.
- **Browser restart:** restart Chrome during safe time. Safe time and totals are still right.

## v3: page effects
Use a feed with many photos. Dismiss the popup to start an effect. Each effect must also go away without a reload when you switch effects or the site off.
- **rotate:** images are turned by different angles. Links under them still click.
- **shuffle:** posts swap places on screen. Nothing overlaps.
- **vanish:** posts disappear one by one, and the space stays. They come back when the effect ends.
- **scroll-lock:** scrolling stops for 10 seconds, and a small note shows. Typing and the extension popup still work.
- **grayscale:** images are gray.
- **blur:** images are blurred. Hover over one to see it clearly.
- **shrink:** posts are smaller.
- **cover:** images are covered with "Back to work".

Also check:
- **One at a time:** under 10 minutes in a day, each dismissal replaces the effect with a different one.
- **Over 10 minutes:** when the daily total passes 10 minutes, two effects run at once. One more is added for each extra 5 minutes, up to four.
- **Messages:** on message pages (`/messages`, `/direct/`, a chat window) there are no effects, even with four active.
- **Other pages:** settings, login and payment pages have no effects.
- **Typing:** a half-written post or comment survives every effect.
- **Reload and navigation:** effects stay after a reload and after moving between pages.
- **Safe time:** effects stop during the 3 safe minutes and return after. They also stop at midnight.
- **Effects off:** after the off flow for "Mess with the page", all effects are removed at once. Switching the site off does too.
- **Extension popup:** it always opens and works, whatever effects are active.
- **Reduced motion:** turn on "reduce motion" in your system settings. Nothing should animate.

## Language
- **Automatic:** with a fresh profile or no saved choice, the menu uses the browser language (Azerbaijani if the browser is Azerbaijani, else English).
- **Menu:** click **AZ**. The menu changes at once. Click **EN** to go back.
- **Settings:** open Settings. The same choice is shown. Change it there. The menu follows.
- **Sites:** reload a site tab. The reminder, the questions and the "Blocked" page use the chosen language. Effect texts ("Back to work", the scroll note) too.
- **Copy questions in Azerbaijani:** type the sentence with plain letters (e for ə, o for ö, and so on). It is accepted.
- **Wording:** read a few Azerbaijani texts. They should be natural and informal, not Turkish.

## Switching off
This takes more than 20 minutes. Do it once for a site, and once for "Mess with the page". Use a site you do not mind having off for an hour.
1. **Menu only shows status:** open the toolbar menu. There is no way to switch off there. Settings is a link.
2. **Start:** in Settings, click **Turn off…** for a site. Expected: a page explains the steps (5 questions, the wait, the confirm time, 1 hour off).
3. **Keep it on:** click **Keep it on**. Nothing changes.
4. **Questions:** click **Continue**. Expected: 5 questions, one at a time. The Next button waits 10 seconds on each. Too-short or repeated-letter answers are refused.
5. **Leaving the tab only pauses:** answer 2 questions, then switch to another tab for a while. Come back. Expected: you are still on the same question. The 10-second timer was paused while you were away. Then close or reload Settings, or change the language. Expected: you start again from the steps page. Nothing is off.
6. **Wait:** finish all 5 questions. Expected: a waiting page with the time left. You can close it. The site is still on and blocked.
7. **One at a time:** while waiting, try **Turn off…** on another site. Expected: it is refused ("Another request is in progress").
8. **Cancel from the menu:** the menu shows the pending request with **Cancel**. Click it. Expected: the request is gone, with one click. Start the flow again.
9. **Early:** during the wait, the confirm button is not there. Nothing turns off by itself.
10. **Expired:** after the wait, do not confirm. Keep the Settings tab open for 10 more minutes. Expected: "The request expired". Repeat, but close the Settings tab and open it after 10 minutes. Expected: Settings opens with the normal list, with no message. In both cases the site is still on. You must start again.
11. **Confirm:** start again, finish the wait, and confirm within 10 minutes. Expected: the site is off. It is not blocked and gets no popup. The menu shows "Off until ...".
12. **Turn on:** click **Turn on**. Expected: on at once, with one click, no reload.
13. **Return after 1 hour:** turn a site off again, keep a tab of it open, and wait 1 hour. Expected: the site is on again by itself, and blocking returns in the open tab without a reload.
14. **Old settings:** if you have a profile that used version 1.0.0 with a site switched off, update. Expected: it is on.
15. **Effects:** repeat steps 2 to 12 for "Mess with the page". Expected: while it is off, no effects. After it, effects are possible again.
