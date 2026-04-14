// content.js — runs on every LinkedIn page
// Watches for analytics panels and scrapes metrics automatically

(function () {
  'use strict';

  let lastScrapedUrl = '';
  let scrapeTimeout = null;

  // ── Helpers ────────────────────────────────────────────────────────────────

  function parseNum(str) {
    if (!str) return 0;
    const clean = str.replace(/,/g, '').trim();
    if (clean.endsWith('K') || clean.endsWith('k')) return Math.round(parseFloat(clean) * 1000);
    if (clean.endsWith('M') || clean.endsWith('m')) return Math.round(parseFloat(clean) * 1000000);
    return parseInt(clean, 10) || 0;
  }

  function getText(el) {
    return el ? el.textContent.trim() : '';
  }

  function findByText(root, tag, text) {
    const els = root.querySelectorAll(tag);
    for (const el of els) {
      if (el.textContent.toLowerCase().includes(text.toLowerCase())) return el;
    }
    return null;
  }

  // ── Scrape the analytics panel ─────────────────────────────────────────────

  function scrapeAnalytics() {
    // LinkedIn renders analytics in a modal/panel with these class patterns
    // We look for the numeric stat containers

    const data = {
      impressions: 0,
      reactions: 0,
      comments: 0,
      reposts: 0,
      clicks: 0,
      follows: 0,
      postUrl: '',
      title: '',
      author: '',
      datePosted: '',
      type: 'Text',
    };

    // Try to find the analytics panel
    const panel =
      document.querySelector('[data-test-analytics-panel]') ||
      document.querySelector('.analytics-panel') ||
      document.querySelector('[class*="analytics"]') ||
      document.querySelector('[class*="update-analytics"]') ||
      document.body;

    // ── Impressions ──
    // LinkedIn shows "X impressions" — find it
    const allSpans = document.querySelectorAll('span, p, h2, h3, li, div');
    for (const el of allSpans) {
      const text = el.textContent.trim();

      if (/^\d[\d,\.KkMm]*\s*$/.test(text)) continue; // bare number, skip

      // Impressions
      if (/impression/i.test(text)) {
        const num = text.match(/([\d,\.]+[KkMm]?)/);
        if (num && !data.impressions) data.impressions = parseNum(num[1]);
      }

      // Reactions
      if (/reaction/i.test(text)) {
        const num = text.match(/([\d,\.]+[KkMm]?)/);
        if (num && !data.reactions) data.reactions = parseNum(num[1]);
      }

      // Comments
      if (/comment/i.test(text) && !/uncomment/i.test(text)) {
        const num = text.match(/([\d,\.]+[KkMm]?)/);
        if (num && !data.comments) data.comments = parseNum(num[1]);
      }

      // Reposts / shares
      if (/repost|reshare|share/i.test(text)) {
        const num = text.match(/([\d,\.]+[KkMm]?)/);
        if (num && !data.reposts) data.reposts = parseNum(num[1]);
      }

      // Clicks
      if (/click/i.test(text)) {
        const num = text.match(/([\d,\.]+[KkMm]?)/);
        if (num && !data.clicks) data.clicks = parseNum(num[1]);
      }

      // Follows
      if (/follow/i.test(text) && !/unfollow/i.test(text)) {
        const num = text.match(/([\d,\.]+[KkMm]?)/);
        if (num && !data.follows) data.follows = parseNum(num[1]);
      }
    }

    // ── Post URL ──
    // Try to get from the current modal or nearby post link
    const postLinks = document.querySelectorAll('a[href*="/posts/"], a[href*="/feed/update/"]');
    if (postLinks.length) data.postUrl = postLinks[0].href;
    if (!data.postUrl) data.postUrl = window.location.href;

    // ── Post content snippet ──
    // Try to find the post text near the analytics
    const articleEl =
      document.querySelector('[data-id*="urn:li:activity"]') ||
      document.querySelector('.feed-shared-update-v2__description') ||
      document.querySelector('[class*="commentary"]') ||
      document.querySelector('[class*="feed-shared-text"]');
    if (articleEl) {
      data.title = articleEl.textContent.trim().slice(0, 200);
    }

    // ── Author ──
    const authorEl =
      document.querySelector('.update-components-actor__name') ||
      document.querySelector('[class*="actor__name"]') ||
      document.querySelector('.feed-shared-actor__name');
    if (authorEl) data.author = authorEl.textContent.trim();

    // ── Date ──
    data.datePosted = new Date().toISOString().slice(0, 10);
    const timeEl = document.querySelector('time[datetime]') ||
      document.querySelector('[class*="actor__sub-description"] time') ||
      document.querySelector('.feed-shared-actor__sub-description time');
    if (timeEl) {
      const dt = timeEl.getAttribute('datetime');
      if (dt) data.datePosted = dt.slice(0, 10);
    }

    // ── Content type ──
    if (document.querySelector('[class*="video"]')) data.type = 'Video';
    else if (document.querySelector('[class*="article"]')) data.type = 'Article';
    else if (document.querySelector('[class*="carousel"]') || document.querySelector('[class*="document"]')) data.type = 'Carousel';
    else if (document.querySelector('[class*="image"], [class*="photo"]')) data.type = 'Image';
    else if (document.querySelector('[class*="poll"]')) data.type = 'Poll';

    return data;
  }

  // ── Detect analytics panel opening ────────────────────────────────────────

  function isAnalyticsPage() {
    return (
      window.location.href.includes('analyticsFor') ||
      window.location.href.includes('/analytics/') ||
      !!document.querySelector('[class*="analytics-panel"]') ||
      !!document.querySelector('[class*="update-analytics"]') ||
      // LinkedIn opens analytics as overlay — detect by URL hash or modal
      (document.title.toLowerCase().includes('analytics'))
    );
  }

  function tryAutoScrape() {
    if (!isAnalyticsPage()) return;
    const currentUrl = window.location.href;
    if (currentUrl === lastScrapedUrl) return;

    clearTimeout(scrapeTimeout);
    scrapeTimeout = setTimeout(() => {
      const data = scrapeAnalytics();

      // Only send if we got meaningful data
      if (data.impressions > 0 || data.reactions > 0 || data.comments > 0) {
        lastScrapedUrl = currentUrl;
        chrome.runtime.sendMessage({
          type: 'ANALYTICS_SCRAPED',
          data,
          source: 'auto',
        });
      }
    }, 1500); // wait for DOM to finish rendering
  }

  // ── Manual scrape on demand (from popup) ──────────────────────────────────

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'MANUAL_SCRAPE') {
      const data = scrapeAnalytics();
      sendResponse({ success: true, data });
      return true;
    }
  });

  // ── Observe DOM changes (LinkedIn is a SPA) ───────────────────────────────

  const observer = new MutationObserver(() => {
    tryAutoScrape();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Also check on URL change (LinkedIn uses pushState)
  let lastHref = window.location.href;
  setInterval(() => {
    if (window.location.href !== lastHref) {
      lastHref = window.location.href;
      setTimeout(tryAutoScrape, 800);
    }
  }, 500);

  // Initial check
  tryAutoScrape();

})();
