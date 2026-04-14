# LinkedIn Team Tracker

A shared dashboard for your team to log, track, and analyze LinkedIn post metrics. Deploy to Vercel in under 5 minutes.

## Features
- Team-shared database (Vercel KV — free tier)
- Password-protected access
- Log posts with full metrics: impressions, reactions, comments, reposts, clicks, follows
- Auto-calculated engagement rate
- Filter by author, content type, search
- Charts: impressions over time, engagement rate trend, breakdown by content type
- Export all data to CSV
- Edit / delete posts
- Mobile-friendly

---

## Deploy in 5 minutes

### Step 1 — Push to GitHub
```bash
git init
git add .
git commit -m "init"
gh repo create linkedin-tracker --public --source=. --push
# or push to your own GitHub repo
```

### Step 2 — Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo
3. Click **Deploy** (don't configure anything yet — defaults work)

### Step 3 — Add Vercel KV (free database)
1. In your Vercel project → **Storage** tab
2. Click **Create Database** → choose **KV**
3. Name it `linkedin-tracker-kv` → Create
4. Vercel auto-adds the KV env vars to your project ✅

### Step 4 — Set your team password
1. In Vercel project → **Settings** → **Environment Variables**
2. Add:
   - `NEXT_PUBLIC_APP_PASSWORD` = `yourteampassword` (pick anything)
   - `NEXT_PUBLIC_APP_TITLE` = `Your Company LinkedIn Tracker` (optional)
3. Click **Redeploy** from the Deployments tab

### Step 5 — Share with team
Share the Vercel URL + password with your team. Everyone logs into the same workspace and sees the same data.

---

## How to log metrics

LinkedIn doesn't give API access to post metrics for regular accounts, so your team logs them manually (takes ~30 seconds per post):

1. Go to your LinkedIn post
2. Click the **view count** (e.g. "1,234 impressions") below the post
3. LinkedIn opens the "Post analytics" panel with all numbers
4. Come back to the tracker → **Log post** → paste the numbers

**What to copy:**
- **Impressions** — shown at the top of analytics
- **Reactions** — total of all reaction types
- **Comments** — comment count
- **Reposts** — repost count
- **Clicks** — link clicks + post clicks combined
- **New Follows** — follows gained from this post

---

## Local development

```bash
npm install
# Create .env.local from .env.example and fill in values
# For local dev without KV, the app uses in-memory storage (data resets on restart)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Tech stack
- **Next.js 14** (App Router)
- **Vercel KV** (Redis-based, free tier: 30k requests/month)
- **Recharts** for charts
- **Tailwind CSS** for styling
- **DM Serif Display + DM Sans** fonts

---

## Upgrading to auto-fetch (future)
LinkedIn's API requires Marketing Partner access for post analytics. If your company becomes a LinkedIn Marketing Partner or uses a tool like **Hootsuite, Buffer, or Sprout Social**, you can replace the manual entry form with an API call to those platforms' APIs which do expose post metrics.
