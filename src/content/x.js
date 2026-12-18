// X (x.com, twitter.com): block every video, GIF and video page, keep the rest of
// each post. Matches data-testid, hrefs and structure, never visible text or X's
// generated css-/r- classes.
try { globalThis.SB.nudge.start('x'); } catch (e) { /* the blocker must work without the nudge */ }
try { globalThis.SB.effects.start('x'); } catch (e) { /* the blocker must work without effects */ }
(() => {
  const SB = globalThis.SB;

  // ---------- blocked pages ----------
  // Full-screen video:   /<user>/status/<id>/video/<n>   (also /i/status/<id>/video/<n>)
  // Video feed:          /i/videos, /i/videos/...        (routes found in X's own app bundle)
  // A normal post page /<user>/status/<id> and /i/status/<id> (which only redirects
  // to the post) stay open: their video is hidden in place instead.
  const VIDEO_PAGE = /^\/[^/]+\/status\/\d+(?:\/_media)?\/video\/\d+\/?$/i;
  const VIDEO_FEED = /^\/i\/videos(?:\/|$)/i;
  function isBlockedPage(url) {
    return VIDEO_PAGE.test(url.pathname) || VIDEO_FEED.test(url.pathname);
  }

  // ---------- hiding by CSS ----------
  const hideSelectors = [
    // Side bar "Video" item, if X shows one.
    'a[href="/i/videos"]',
    'a[href^="/i/videos/"]',
    // Profile Media tab: a tile is one list item. Video tiles link to .../video/<n>,
    // photo tiles to .../photo/<n>, so photos stay.
    'li[role="listitem"]:has(a[href*="/status/"][href*="/video/"])',
  ];

  // ---------- videos ----------
  // Parts of a post that are never part of its media area.
  const POST_PARTS = '[data-testid="tweetText"],[data-testid="User-Name"],[role="group"]';
  // Real photos: they link to /photo/<n> and load from twimg.com/media/ (video
  // posters use other folders). data-testid="tweetPhoto" is NOT proof of a photo:
  // X may also wrap videos and GIFs in it.
  const PHOTO = 'a[href*="/photo/"],img[src*="twimg.com/media/"]';

  // X reserves media height with an empty "spacer" (padding-bottom or aspect-ratio
  // in an inline style) next to the player. Hiding only the player would leave a
  // big empty gap, so the media box that holds both is the container. A box that
  // also holds a photo or post text is skipped, so photos are never hidden; the
  // player inside it is hidden alone instead (a gap is better than a lost photo).
  const BOX = [
    'div:has(> div[style*="padding-bottom"]):has([data-testid="videoPlayer"])',
    'div[style*="aspect-ratio"]:has([data-testid="videoPlayer"])',
  ].map((s) => `${s}:not(:has(${POST_PARTS},${PHOTO}))`);

  const videoSelectors = [
    ...BOX,
    '[data-testid="videoPlayer"]',                   // fallback if there is no box
    '[data-testid="card.wrapper"]:has(iframe)',      // embedded players in cards
  ];

  // A sibling that is only layout: a spacer, a play button, an empty overlay.
  const isFiller = (el) =>
    el.textContent.trim() === '' && !el.querySelector('img,video,a,iframe');

  // Is there a photo inside `parent` that is not `node` and does not hold it?
  // A tweetPhoto counts only if it has no video in it.
  const hasOtherPhoto = (parent, node) =>
    [...parent.querySelectorAll(`[data-testid="tweetPhoto"],${PHOTO}`)].some((p) =>
      !node.contains(p) && !p.contains(node) &&
      (p.matches(PHOTO) || !p.querySelector('video,[data-testid="videoPlayer"]')));

  // For a <video> that no selector above matched (GIFs, ads, quoted posts, cards):
  // climb while the parent holds this media and nothing but filler, so the reserved
  // height goes with it. Stop before a parent that also holds a photo or other media,
  // so only the video's own tile is hidden.
  function getVideoContainer(video) {
    let node = video;
    for (let i = 0; i < 10; i++) {
      const parent = node.parentElement;
      if (!parent || parent.localName === 'article' || parent.localName === 'li' ||
          parent.matches('[role="link"],[data-testid="cellInnerDiv"]') ||
          parent.querySelector(POST_PARTS) || hasOtherPhoto(parent, node)) break;
      if (![...parent.children].every((c) => c === node || isFiller(c))) break;
      node = parent;
    }
    return node;
  }

  // ---------- exempt ----------
  // Direct messages (page and floating drawer) and the composer's own upload preview.
  const DM_PAGE = /^\/(?:messages|i\/chat)(?:\/|$)/i;
  const EXEMPT_AREAS = [
    '[data-testid="DMDrawer"]', '[data-testid="DmActivityContainer"]',
    '[data-testid="attachments"]',
  ].join(',');
  function isExempt(el) {
    return DM_PAGE.test(location.pathname) || !!el.closest(EXEMPT_AREAS);
  }

  SB.blocker.start({
    id: 'x',
    homeUrl: location.origin + '/home',
    isBlockedPage,
    hideSelectors,
    blockVideos: true,
    videoSelectors,
    getVideoContainer,
    isExempt,
  });
})();
