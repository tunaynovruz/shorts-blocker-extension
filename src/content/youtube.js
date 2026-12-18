// YouTube: block Shorts only. Matches hrefs and element names, never visible text.
try { globalThis.SB.nudge.start('youtube'); } catch (e) { /* the blocker must work without the nudge */ }
try { globalThis.SB.effects.start('youtube'); } catch (e) { /* the blocker must work without effects */ }
(() => {
  const SB = globalThis.SB;
  const SHORTS_LINK = 'a[href*="/shorts/"]';

  // Pages: /shorts, /shorts/<id>, and a channel's Shorts tab.
  const CHANNEL_SHORTS = /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/shorts\/?$/;
  function isBlockedPage(url) {
    const path = url.pathname;
    return path === '/shorts' || path.startsWith('/shorts/') || CHANNEL_SHORTS.test(path);
  }

  // Each item is a small leaf (one video, one shelf, one link, one tab), so :has()
  // can never hide a whole section that also holds normal videos.
  const ITEMS = [
    'ytd-video-renderer', 'ytd-compact-video-renderer', 'ytd-grid-video-renderer',
    'ytd-rich-item-renderer', 'yt-lockup-view-model',
    'ytm-video-with-context-renderer', 'ytm-compact-video-renderer', 'ytm-rich-item-renderer',
  ].map((tag) => `${tag}:has(${SHORTS_LINK})`);

  const hideSelectors = [
    // Shelves (home, search, subscriptions, channel home)
    'ytd-reel-shelf-renderer',
    'ytm-reel-shelf-renderer',
    'ytd-rich-shelf-renderer[is-shorts]',
    'ytd-rich-section-renderer:has(> #content > ytd-rich-shelf-renderer[is-shorts])',
    'grid-shelf-view-model:has(ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2)',
    'ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model)',
    // Single Shorts items
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    'ytd-reel-item-renderer',
    'ytm-reel-item-renderer',
    ...ITEMS,
    // Sidebar, mini sidebar, mobile bottom bar
    'ytd-guide-entry-renderer:has(a[href^="/shorts"])',
    'ytd-mini-guide-entry-renderer:has(a[href^="/shorts"])',
    'ytm-pivot-bar-item-renderer:has(a[href^="/shorts"])',
    'ytm-pivot-bar-item-renderer:has(.pivot-shorts)',
    // Old-style channel tab with a link. The current tab (<yt-tab-shape>) has no href
    // or other stable attribute, only a translated title, so it cannot be hidden
    // without matching text. Clicking it opens /@name/shorts, which is blocked.
    'tp-yt-paper-tab:has(a[href$="/shorts"])',
  ];

  SB.blocker.start({
    id: 'youtube',
    homeUrl: location.origin + '/',
    isBlockedPage,
    hideSelectors,
    blockVideos: false,
    navEvents: ['yt-navigate-finish'],
  });
})();
