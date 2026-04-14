# LinkedIn Tracker — Chrome Extension

Automatically captures LinkedIn post analytics and syncs them to your team tracker.

## Installation (each team member does this once)

### Step 1 — Load the extension in Chrome
1. Open Chrome → go to `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `extension/` folder from this project
5. The LinkedIn Tracker icon appears in your toolbar ✅

### Step 2 — Configure your tracker URL
1. Click the extension icon in Chrome toolbar
2. Enter your **Tracker URL** (your Vercel app URL, e.g. `https://yourapp.vercel.app`)
3. Enter **Your name** (this is how you'll appear in the team dashboard)
4. Click **Save settings**

### Step 3 — Capture a post's analytics
1. Go to LinkedIn and find one of your posts
2. Click the **impression count** below the post (e.g. "1,234 impressions")
3. LinkedIn opens the analytics panel
4. Click the extension icon → click **⚡ Capture & sync**
5. Done — the post appears in your team tracker instantly!

### Auto-capture
The extension also watches for analytics pages automatically. When LinkedIn opens an analytics panel, it tries to capture and sync without you needing to click anything.

---

## How it works
- The extension reads the analytics numbers directly from the LinkedIn page DOM
- It sends them to your tracker's `/api/posts` endpoint
- No LinkedIn API key needed — it works while you're logged into LinkedIn normally
- Your data goes directly to your own Vercel KV database

## Limitations
- Must be on the analytics panel page (click the impression count on a post)
- LinkedIn occasionally changes their page structure, which may require a content script update
- Works on personal profiles only (not Company Pages)

## Publishing to Chrome Web Store (optional)
If you want to distribute this without "Load unpacked":
1. Zip the `extension/` folder
2. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Pay the one-time $5 developer fee
4. Submit for review (~1-3 days)

For a team of 2-5 people, "Load unpacked" is the easiest approach.
