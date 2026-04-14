// popup.js

function $(id) { return document.getElementById(id); }

function showStatus(elId, msg, type) {
  const el = $(elId);
  el.textContent = msg;
  el.className = `status ${type}`;
}

function numFmt(n) {
  if (!n) return '0';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toLocaleString();
}

// ── Load saved settings ──────────────────────────────────────────────────────
chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (settings) => {
  if (settings?.trackerUrl) {
    $('tracker-url').value = settings.trackerUrl;
    $('saved-tag').style.display = 'inline-block';
  }
  if (settings?.memberName) {
    $('member-name').value = settings.memberName;
  }
});

// ── Save settings ────────────────────────────────────────────────────────────
$('save-btn').addEventListener('click', () => {
  const url = $('tracker-url').value.trim().replace(/\/$/, '');
  const name = $('member-name').value.trim();

  if (!url) {
    showStatus('setup-status', 'Please enter your tracker URL.', 'error');
    return;
  }

  if (!url.startsWith('http')) {
    showStatus('setup-status', 'URL must start with https://', 'error');
    return;
  }

  chrome.runtime.sendMessage(
    { type: 'SAVE_SETTINGS', settings: { trackerUrl: url, memberName: name } },
    () => {
      $('saved-tag').style.display = 'inline-block';
      showStatus('setup-status', '✓ Settings saved! The extension will now auto-sync your posts.', 'success');
    }
  );
});

// ── Open tracker ─────────────────────────────────────────────────────────────
$('open-tracker-btn').addEventListener('click', () => {
  const url = $('tracker-url').value.trim();
  if (url) chrome.tabs.create({ url });
  else showStatus('setup-status', 'Enter your tracker URL first.', 'warn');
});

// ── Capture current page ─────────────────────────────────────────────────────
$('capture-btn').addEventListener('click', async () => {
  $('capture-btn').disabled = true;
  $('capture-btn').textContent = 'Capturing…';
  showStatus('scrape-status', '', '');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url.includes('linkedin.com')) {
      showStatus('scrape-status', 'Please navigate to a LinkedIn page first.', 'warn');
      reset();
      return;
    }

    // Inject content script manually if needed, then send message
    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { type: 'MANUAL_SCRAPE' });
    } catch (e) {
      // Content script not ready — inject it
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });
      await new Promise(r => setTimeout(r, 500));
      response = await chrome.tabs.sendMessage(tab.id, { type: 'MANUAL_SCRAPE' });
    }

    if (!response?.data) {
      showStatus('scrape-status', 'Could not read analytics. Make sure the analytics panel is open.', 'error');
      reset();
      return;
    }

    const data = response.data;

    // Override author with configured name
    const settings = await new Promise(r => chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, r));
    if (settings?.memberName) data.author = settings.memberName;

    // Show preview
    showPreview(data);

    // Push to tracker
    const result = await new Promise(r =>
      chrome.runtime.sendMessage({ type: 'PUSH_TO_TRACKER', data }, r)
    );

    if (result?.success) {
      showStatus('scrape-status', '✓ Synced to your team tracker!', 'success');
    } else {
      showStatus('scrape-status', `Failed to sync: ${result?.error || 'unknown error'}. Check your tracker URL.`, 'error');
    }
  } catch (err) {
    showStatus('scrape-status', `Error: ${err.message}`, 'error');
  }

  reset();
});

function showPreview(data) {
  const grid = $('metric-preview');
  const metrics = [
    { label: 'Impressions', val: numFmt(data.impressions) },
    { label: 'Reactions', val: numFmt(data.reactions) },
    { label: 'Comments', val: numFmt(data.comments) },
    { label: 'Reposts', val: numFmt(data.reposts) },
    { label: 'Clicks', val: numFmt(data.clicks) },
    { label: 'Follows', val: numFmt(data.follows) },
  ];
  grid.innerHTML = metrics.map(m => `
    <div class="metric">
      <div class="metric-label">${m.label}</div>
      <div class="metric-val">${m.val}</div>
    </div>
  `).join('');
  grid.style.display = 'grid';
}

function reset() {
  $('capture-btn').disabled = false;
  $('capture-btn').textContent = '⚡ Capture & sync';
}
