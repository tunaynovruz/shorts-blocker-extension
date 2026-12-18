// LinkedIn: block the video tab and feed videos (media area only).
// Matches hrefs, roles, data attributes and structure, never visible text.
// Messages and LinkedIn Learning stay viewable.
try { globalThis.SB.nudge.start('linkedin'); } catch (e) { /* the blocker must work without the nudge */ }
try { globalThis.SB.effects.start('linkedin'); } catch (e) { /* the blocker must work without effects */ }
(() => {
  const SB = globalThis.SB;

  // ---------- pages ----------
  // /video and everything under it (video tab, live pages).
  function isBlockedPage(url) {
    const path = url.pathname.toLowerCase();
    return path === '/video' || path.startsWith('/video/');
  }

  // ---------- links to the video tab ----------
  // Small leaf items only: a list item whose own link goes to the video tab.
  // Never a section, so a missing or changed link can't hide anything bigger.
  const VIDEO_TAB_HREFS = [
    '="/video"', '^="/video/"', '^="/video?"',
    '^="https://www.linkedin.com/video/"',
  ];
  const videoTabItems = VIDEO_TAB_HREFS.flatMap((h) => [
    `li:has(> a[href${h}])`,         // nav item, carousel card
    `li:has(> div > a[href${h}])`,   // same, link wrapped in a div
  ]);

  const hideSelectors = [
    ...videoTabItems,
    // "Videos" filter in profile activity (/recent-activity/videos/) and company pages (/videos/)
    'li:has(> a[href*="/recent-activity/videos"])',
    'a[href*="/recent-activity/videos"]',
    'li:has(> a[href*="/company/"][href*="/videos"])',
    'a[href*="/company/"][href$="/videos/"]',
  ];

  // ---------- video blocks that exist before any <video> does ----------
  // Poster + play button: the player is only created after a click.
  const EMBED_HOSTS = [
    'youtube.com/embed', 'youtube-nocookie.com/embed', 'player.vimeo.com',
    'dailymotion.com/embed', 'player.twitch.tv', 'wistia.net/embed',
    'loom.com/embed', 'streamable.com/e/', 'tiktok.com/embed',
  ];
  const videoSelectors = [
    // Known native player containers (old names; generated names fall back to <video>)
    '.update-components-linkedin-video',
    '.feed-shared-linkedin-video',
    '.update-components-video',
    '.feed-shared-external-video__meta',
    '.share-native-video',                         // logged-out / embed pages
    'a[data-test-id="feed-live-video-content"]',   // live video card
    // External players (YouTube etc.) inside posts. Host list keeps documents and
    // other iframes (ads, document viewer, LinkedIn's own embeds) untouched.
    ...EMBED_HOSTS.flatMap((h) => [`iframe[src*="${h}"]`, `iframe[data-src*="${h}"]`]),
  ];

  // ---------- exemptions ----------
  const PATH_EXEMPT = ['/messaging/', '/learning/'];
  // Floating messaging panel: stable ids/prefixes, plus a structural fallback below.
  const MESSAGING =
    '#msg-overlay, [class*="msg-overlay"], [class*="msg-convo"], [class*="msg-s-"], ' +
    '[data-view-name*="messag"]';
  const EDITABLE = '[contenteditable="true"], [role="textbox"], textarea';
  const POST = '[data-urn], [data-id^="urn:li:"], article, [role="article"]';

  function isExempt(el) {
    const path = location.pathname.toLowerCase();
    if (PATH_EXEMPT.some((p) => path === p.slice(0, -1) || path.startsWith(p))) return true;
    if (el.closest(MESSAGING)) return true;
    // Chat windows without known class names: an <aside> with a text box.
    const aside = el.closest('aside');
    if (aside && aside.querySelector(EDITABLE)) return true;
    // Post composer (a dialog with an editor) previews the user's own upload.
    // A post opened in a dialog still sits inside a post element, so it is not exempt.
    const dialog = el.closest('[role="dialog"], [role="alertdialog"]');
    if (dialog && dialog.querySelector(EDITABLE) && !el.closest(POST)) return true;
    return false;
  }

  // ---------- media area of a native video ----------
  // Climb from the <video> up to the biggest wrapper that is still only media:
  // stop below anything that holds the author, post text, comments box or actions,
  // or the post itself. If no such boundary is found nearby, use the blocker's default.
  const NOT_MEDIA =
    'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"], a[href*="/showcase/"], ' +
    'a[href*="/feed/update/"], a[href*="/posts/"], p, h1, h2, h3, h4, h5, h6, time, ' +
    'button[aria-pressed], [role="toolbar"], ' + EDITABLE;
  const BOUNDARY = `${POST}, li, ul, ol, main, section, form, body`;
  const MAX_UP = 8;

  function getVideoContainer(video) {
    let node = video;
    for (let i = 0; i < MAX_UP; i++) {
      const parent = node.parentElement;
      if (!parent) return null;
      const stop = parent.matches(BOUNDARY) ||
        parent.querySelectorAll('video').length > 1 ||
        parent.querySelector(NOT_MEDIA);
      if (stop) return node === video && i === 0 ? null : node;
      node = parent;
    }
    return null; // never found the edge: don't guess, use the default
  }

  SB.blocker.start({
    id: 'linkedin',
    homeUrl: 'https://www.linkedin.com/feed/',
    isBlockedPage,
    hideSelectors,
    videoSelectors,
    blockVideos: true,
    isExempt,
    getVideoContainer,
  });
})();
