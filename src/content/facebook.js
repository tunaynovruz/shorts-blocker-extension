// Facebook (www, web, m): block all videos, Reels, Watch and Stories. Messages stay viewable.
// Matches hrefs, roles, data-pagelet and element structure. Never visible text, aria-labels
// or generated class names (they change with language and with every deploy).
try { globalThis.SB.nudge.start('facebook'); } catch (e) { /* the blocker must work without the nudge */ }
try { globalThis.SB.effects.start('facebook'); } catch (e) { /* the blocker must work without effects */ }
(() => {
  const SB = globalThis.SB;

  // ---------- pages ----------
  // Compare whole path segments, so /watchparty or /reelsfan (usernames) never match.
  const ROOT_BLOCKED = new Set(['reel', 'reels', 'stories', 'watch', 'videos', 'video.php']);
  const PAGE_BLOCKED = new Set(['videos', 'reels', 'reel']); // /<page>/videos, /<page>/reels
  function isBlockedPage(url) {
    const sk = url.searchParams.get('sk'); // profile.php?id=1&sk=videos, /<user>?sk=reels_tab
    if (sk === 'videos' || sk === 'reels_tab') return true;
    const seg = url.pathname.toLowerCase().split('/').filter(Boolean);
    if (!seg.length) return false;
    if (ROOT_BLOCKED.has(seg[0])) return true;
    const i = seg[0] === 'pg' ? 2 : 1; // old style /pg/<page>/videos
    return seg.length > i && PAGE_BLOCKED.has(seg[i]);
  }

  // ---------- hiding links (nav, menus, profile tabs) ----------
  // Only inside bars, menus and tab lists, so links in posts and comments are untouched.
  const BARS = ':is([role="banner"], [role="navigation"], [role="tablist"], [role="menu"])';
  const WATCH = ['[href$="/watch"]', '[href$="/watch/"]', '[href*="/watch/?"]', '[href*="/watch?"]'];
  const REELS = ['[href*="/reel/"]', '[href*="/reels/"]', '[href$="/reels"]', '[href$="/reel"]',
    '[href*="/reels?"]', '[href*="sk=reels_tab"]'];
  const VIDEOS = ['[href$="/videos"]', '[href$="/videos/"]', '[href*="/videos?"]', '[href*="sk=videos"]'];

  // The link itself, plus its own <li> (one menu item each) so no empty gap is left.
  const links = (list) => list.flatMap((l) => [
    `${BARS} a${l}`,
    `${BARS} li:has(> a${l})`,
    `${BARS} li:has(> :is(div, span) > a${l})`,
  ]);

  const REEL_LINK = 'a[href*="/reel/"]';

  const hideSelectors = [
    ...links(WATCH), ...links(REELS), ...links(VIDEOS),
    // Stories tray on the home page. A named pagelet is one block, never the feed.
    '[data-pagelet*="Stories"]',
    // "Reels and short videos" shelf: ONE feed unit that has reel cards but no post
    // ([role=article]), so a normal post that shares a reel is not hidden here.
    `[data-pagelet^="FeedUnit"]:has(${REEL_LINK}):not(:has([role="article"]))`,
    '[data-pagelet*="Reels"]',
  ];

  // ---------- feed videos ----------
  // Video thumbnails that may not have a <video> yet: a link to a video/reel that
  // wraps a picture. The timestamp link has the same href but only text, so it is skipped.
  const THUMB = ['a[href*="/reel/"]', 'a[href*="/videos/"]', 'a[href*="/watch/?v="]',
    'a[href*="/watch?v="]', 'a[href*="video.php"]'];
  const PICTURE = ':is(img, [style*="background-image"])';
  const videoSelectors = THUMB.map((s) => `${s}:has(${PICTURE})`);

  // Things that belong to the post, not to the media area. If a wrapper holds one of
  // them outside our current node, we have climbed too far and stop.
  const POST_PARTS = 'video, h2, h3, h4, [dir="auto"], [role="toolbar"], [role="textbox"], ' +
    '[contenteditable], input, textarea, [data-ad-rendering-role], [data-ad-comet-preview], ' +
    'a[href*="/photo"]';
  const MAX_CLIMB = 10;

  const hasOutside = (parent, node) => {
    for (const part of parent.querySelectorAll(POST_PARTS)) if (!node.contains(part)) return true;
    return false;
  };

  // Grow from the video to the biggest wrapper that is still only media: stop below the
  // post/comment ([role=article]) and before text, buttons, photos or another video.
  // That keeps author, text, reactions, comments and sibling photos, and hides one tile.
  function getVideoContainer(el) {
    let node = el; // (a <video> inside a thumbnail link never gets here: the blocker uses the link)
    for (let i = 0; i < MAX_CLIMB; i++) {
      const parent = node.parentElement;
      if (!parent || parent === document.body || parent.getAttribute('role') === 'article') break;
      if (parent.matches('[role="main"], [data-pagelet], form, [role="dialog"]')) break;
      if (hasOutside(parent, node)) break;
      node = parent;
    }
    return node;
  }

  // ---------- exemptions ----------
  const PATH_EXEMPT = /^\/(messages|t|marketplace|settings|notifications|login|checkpoint|recover)(\/|$)/;
  const MAX_UP = 12;

  // Floating chat windows. Known pagelet first; otherwise structure: a block that has a
  // message list (grid) and a text box, sits outside the main feed/posts, and is small
  // enough not to contain the page's main area or banner.
  function inChat(el) {
    if (el.closest('[data-pagelet*="Chat"], [data-pagelet*="Messenger"]')) return true;
    if (el.closest('[role="main"], [role="article"]')) return false;
    let node = el.parentElement;
    for (let i = 0; node && node !== document.body && i < MAX_UP; i++, node = node.parentElement) {
      if (node.querySelector('[role="main"], [role="banner"], [data-pagelet^="FeedUnit"]')) break;
      if (node.querySelector('[role="grid"]') && node.querySelector('[role="textbox"]')) return true;
    }
    return false;
  }

  function isExempt(el) {
    if (PATH_EXEMPT.test(location.pathname)) return true;
    if (el.closest('form')) return true; // composer and comment box previews
    if (el.localName !== 'video') {
      // Links/thumbnails (not <video>) in bars, menus, popups: notifications, nav, tabs.
      if (el.closest('[role="banner"], [role="navigation"], [role="tablist"], [role="menu"], ' +
        '[role="dialog"], [role="complementary"]')) return true;
    }
    return inChat(el);
  }

  SB.blocker.start({
    id: 'facebook',
    homeUrl: location.origin + '/',
    isBlockedPage,
    hideSelectors,
    videoSelectors,
    blockVideos: true,
    isExempt,
    getVideoContainer,
  });
})();
