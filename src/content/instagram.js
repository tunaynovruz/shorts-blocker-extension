// Instagram: block Reels, Stories and every feed/post video. Matches hrefs, roles
// and element structure only, never visible text or Instagram's generated classes.
try { globalThis.SB.nudge.start('instagram'); } catch (e) { /* the blocker must work without the nudge */ }
try { globalThis.SB.effects.start('instagram'); } catch (e) { /* the blocker must work without effects */ }
(() => {
  const SB = globalThis.SB;

  // ---------- blocked pages ----------
  // Compare whole path segments, so a user named "reelsfan" or "storyteller" is safe.
  //   /reel/<id>  /reels/  /stories/...  /<user>/reels/  /<user>/reel/<id>
  const TOP_BLOCKED = new Set(['reel', 'reels', 'stories']);
  const USER_BLOCKED = new Set(['reel', 'reels']);
  // First segments that are never a user name, so "/p/reel/" style paths cannot match.
  const NOT_A_USER = new Set(['p', 'tv', 'explore', 'direct', 'accounts', 'api', 'graphql']);

  function isBlockedPage(url) {
    const seg = url.pathname.toLowerCase().split('/').filter(Boolean);
    if (!seg.length) return false;
    if (TOP_BLOCKED.has(seg[0])) return true;
    return seg.length >= 2 && !NOT_A_USER.has(seg[0]) && USER_BLOCKED.has(seg[1]);
  }

  // ---------- hiding by CSS ----------
  // Only leaf elements are hidden: a link itself, or a grid cell that holds nothing
  // but a reel thumbnail. CSS cannot see text nodes, so we never hide wrappers around
  // links that may sit next to text (nav items leave a small gap, which is fine).
  // The DM flag lets reel preview cards in message threads stay visible.
  const NOT_DM = 'html:not([data-sb-dm]) ';
  const REEL_HREF = 'a[href*="/reel/"]';

  const hideSelectors = [
    // Reels nav link (side bar, bottom bar) and profile Reels tab: /reels/ or /<user>/reels/.
    // Links inside a post (article) are text links, so leave them alone.
    'a[href$="/reels/"]:not(article a)',
    // Reel tiles in Explore and profile grids: only links that hold a picture or video,
    // never a timestamp, "view comments" or text link. The grid cell goes with it.
    `${NOT_DM}${REEL_HREF}:has(img, video):not(article a)`,
    `${NOT_DM}div:has(> ${REEL_HREF}:only-child :is(img, video)):not(article div)`,
    // Profile Highlights are stories. Other /stories/ links are left alone (the page
    // they open is blocked), so avatars and usernames in posts never get hidden.
    'a[href^="/stories/highlights/"]',
    // Stories tray on home. Its items may be buttons with a canvas ring, not links.
    // Instagram's own marker, if still there:
    '[data-pagelet="story_tray"]',
    // Menu-style tray (a visible tray is an acceptable failure; hidden comments are not,
    // so plain ul/list rules are deliberately not used):
    '[role="menu"]:has(> :first-child canvas):has(> :last-child canvas)',
    'li:has(> [role="menuitem"] canvas)',
    'li:has(> a[href^="/stories/"] canvas)',
  ];

  // Mark the page when it is a DM page, so the rules above can skip it.
  function syncDmFlag() {
    const dm = /^\/direct(\/|$)/.test(location.pathname);
    document.documentElement.toggleAttribute('data-sb-dm', dm);
  }
  syncDmFlag();
  for (const [t, n] of [[globalThis.navigation, 'currententrychange'], [window, 'popstate']]) {
    if (t && t.addEventListener) t.addEventListener(n, syncDmFlag);
  }

  // ---------- videos ----------
  // Tags that appear in a post but never inside its media area.
  const POST_PARTS = 'header,section,time,form,textarea';
  const MAX_CLIMB = 10;

  // Hide only the media area: keep author, caption, likes and comments.
  function getVideoContainer(video) {
    // Carousel: the video's slide is an <li> next to other slides. Hide the slide's
    // content (the child of the <li>), so photos and the arrows keep working.
    const slide = video.closest('li');
    if (slide && slide.parentElement && slide.parentElement.localName === 'ul' &&
        slide.parentElement.children.length > 1) {
      let node = video;
      while (node.parentElement && node.parentElement !== slide) node = node.parentElement;
      if (node.parentElement === slide) return node;
    }
    // Single video: climb while the parent holds nothing from the rest of the post.
    let node = video;
    for (let i = 0; i < MAX_CLIMB; i++) {
      const parent = node.parentElement;
      if (!parent || parent === document.body || parent.localName === 'article') return node;
      if (parent.querySelector(POST_PARTS)) return node;
      node = parent;
    }
    return video; // no post structure found: hide just the video
  }

  // Direct messages stay viewable: the /direct/ pages, and the floating messages
  // panel, which is the nearest block around the video that holds the message box
  // (a contenteditable textbox) but no post or page content.
  function isExempt(el) {
    if (/^\/direct(\/|$)/.test(location.pathname)) return true;
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (n.querySelector('[contenteditable="true"][role="textbox"]')) {
        return !(n.matches('article, main') || n.querySelector('article, main')); // a post or page content means a shared ancestor
      }
    }
    return false;
  }

  SB.blocker.start({
    id: 'instagram',
    homeUrl: 'https://www.instagram.com/',
    isBlockedPage,
    hideSelectors,
    blockVideos: true,
    getVideoContainer,
    isExempt,
  });
})();
