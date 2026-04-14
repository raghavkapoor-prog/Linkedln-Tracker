// background.js — service worker
// Receives analytics from content script, pushes to the team tracker

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'ANALYTICS_SCRAPED') {
    handleScrapedData(msg.data, msg.source || 'auto');
    sendResponse({ received: true });
  }
  if (msg.type === 'PUSH_TO_TRACKER') {
    pushToTracker(msg.data).then(result => sendResponse(result));
    return true; // async
  }
  if (msg.type === 'GET_SETTINGS') {
    chrome.storage.sync.get(['trackerUrl', 'memberName'], result => {
      sendResponse(result);
    });
    return true;
  }
  if (msg.type === 'SAVE_SETTINGS') {
    chrome.storage.sync.set(msg.settings, () => sendResponse({ ok: true }));
    return true;
  }
});

async function handleScrapedData(data, source) {
  const settings = await new Promise(r => chrome.storage.sync.get(['trackerUrl', 'memberName'], r));

  if (!settings.trackerUrl) {
    // Not configured yet — store locally and badge the icon
    chrome.storage.local.get(['pendingPosts'], res => {
      const pending = res.pendingPosts || [];
      pending.push({ ...data, scrapedAt: new Date().toISOString() });
      chrome.storage.local.set({ pendingPosts: pending });
    });
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#d97706' });
    return;
  }

  // Override author with configured name if not detected
  if (!data.author && settings.memberName) data.author = settings.memberName;
  if (settings.memberName) data.author = settings.memberName; // always use configured name

  const result = await pushToTracker(data, settings.trackerUrl);

  if (result.success) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'LinkedIn Tracker',
      message: `Post synced! ${data.impressions.toLocaleString()} impressions captured.`,
    });
    chrome.action.setBadgeText({ text: '✓' });
    chrome.action.setBadgeBackgroundColor({ color: '#057642' });
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 3000);
  } else {
    chrome.action.setBadgeText({ text: 'err' });
    chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
  }
}

async function pushToTracker(data, trackerUrl) {
  try {
    const settings = trackerUrl
      ? { trackerUrl }
      : await new Promise(r => chrome.storage.sync.get(['trackerUrl'], r));

    const url = (settings.trackerUrl || '').replace(/\/$/, '');
    if (!url) return { success: false, error: 'No tracker URL configured' };

    const res = await fetch(`${url}/api/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: data.postUrl,
        title: data.title || 'LinkedIn post',
        author: data.author || 'Unknown',
        type: data.type || 'Text',
        datePosted: data.datePosted || new Date().toISOString().slice(0, 10),
        impressions: data.impressions || 0,
        reactions: data.reactions || 0,
        comments: data.comments || 0,
        reposts: data.reposts || 0,
        clicks: data.clicks || 0,
        follows: data.follows || 0,
        tags: [],
        notes: 'Auto-captured by LinkedIn Tracker extension',
      }),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { success: true };
  } catch (err) {
    console.error('Tracker push failed:', err);
    return { success: false, error: err.message };
  }
}
