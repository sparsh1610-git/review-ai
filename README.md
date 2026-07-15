# Review AI

Automated review collection, insights & SOP generation for cafes and restaurants.

When a customer pays, the cafe sends them a WhatsApp message asking for feedback. They rate their visit on a mobile page, get a one-tap link to post on Google Maps, and the owner sees everything (plus AI summaries) on a dashboard.

**No programming needed to run this.** Follow the steps in order. Steps 4–6 are optional — the app runs in demo mode without them.

---

## 1. Put the code on GitHub (5 min)

1. Create a free account at github.com
2. Click **+ → New repository**, name it `review-ai`, set it to **Private**, click **Create**
3. Click **uploading an existing file**, drag ALL files in this folder in (including the `lib` folder's files — recreate the folder by naming files `lib/store.js` etc. if needed, or use GitHub Desktop to upload the whole folder)
4. Click **Commit changes**

## 2. Deploy on Render (5 min, free)

1. Create an account at render.com (sign in with GitHub)
2. Click **New → Web Service**, pick your `review-ai` repo
3. Settings: Runtime **Node**, Build command: *(leave empty)*, Start command: `node server.js`, Instance type: **Free**
4. Under **Environment variables** add:
   - `ADMIN_PASSWORD` = a strong password (this is your dashboard login)
5. Click **Deploy**. You'll get a URL like `https://review-ai-xxxx.onrender.com`
6. Add one more environment variable: `BASE_URL` = that URL, then redeploy

**Try it now:** open `/dashboard`, log in, and you'll see a Demo Cafe. Open its review page on your phone, leave a rating, watch it appear in the dashboard. (Demo mode data resets on restart — that's expected until Step 3.)

> Free Render services sleep after 15 min idle and take ~30s to wake. Fine for the pilot; upgrade to the $7/mo instance before onboarding real cafes.

## 3. Go live with a real database — Supabase (10 min, free)

1. Create a project at supabase.com (free tier)
2. In the left menu open **SQL Editor → New query**, paste the entire contents of `schema.sql`, click **Run**
3. Go to **Project Settings → API** and copy:
   - Project URL → add on Render as `SUPABASE_URL`
   - `service_role` secret key → add on Render as `SUPABASE_SERVICE_KEY` (keep this secret!)
4. Redeploy. The "Demo mode" banner disappears; data now persists.
5. In the dashboard, add your first real cafe. To enable the "Post on Google" button, paste the cafe's **Place ID** — find it by searching "Place ID Finder" (Google's official tool) and typing the cafe's name.

## 4. Connect WhatsApp (optional until pilot)

Until configured, sends are logged as "demo" so you can test the whole flow without spending anything.

1. Go to developers.facebook.com → **Create app → Business** type, add the **WhatsApp** product
2. Get a permanent access token and your **Phone Number ID** (Meta's "Get started" flow walks you through connecting a real phone number)
3. In **Business Manager → WhatsApp Manager → Message templates**, create:
   - Name: `review_request` · Category: **Utility** · Language: English
   - Body: `Thanks for visiting {{1}} today! How was your experience? It takes 10 seconds to tell us.`
   - Button: **Visit website** → Dynamic URL → `https://YOUR-RENDER-URL/r/{{1}}`
4. Wait for template approval (minutes to a day), then add on Render:
   - `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`
   - Keep category Utility — the message is tied to the customer's visit, which keeps cost ~₹0.14/message.

## 5. Turn on AI summaries (optional, 2 min)

1. Get an API key at console.anthropic.com
2. Add on Render: `ANTHROPIC_API_KEY`
3. The "Generate summary" button on each cafe's page now produces a real report (what's working, recurring problems, what to fix next).

## 6. POS auto-trigger (for the Petpooja phase)

Any POS that can call a URL when a bill closes can trigger the WhatsApp send automatically:

```
POST https://YOUR-RENDER-URL/api/webhook/pos
Content-Type: application/json

{ "cafe_slug": "your-cafe", "phone": "9876543210", "secret": "<pos_secret from the cafe's dashboard page>" }
```

Each cafe's `pos_secret` is shown on its dashboard page.

---

## Pages

| URL | Who | What |
|---|---|---|
| `/r/<cafe>` | Customer | Star rating + comment, then Google review link |
| `/qr/<cafe>` | Cafe | Printable QR pointing at the review page |
| `/c/<cafe>` | Cashier | PIN-protected form to send a WhatsApp request |
| `/dashboard` | You | Stats, reviews, send log, AI summary |

## Compliance built in

- Customers post Google reviews **themselves** via Google's official link (no API posting — none exists, and automation would risk listing suspension)
- The Google invitation shows for **every** rating (no review gating)
- No incentives are attached to reviewing

## Files

- `server.js` — web server and routes (zero dependencies)
- `views.js` — all page templates
- `lib/store.js` — database layer (Supabase or in-memory demo)
- `lib/whatsapp.js` — WhatsApp Cloud API sender
- `lib/ai.js` — Claude-powered review summaries
- `schema.sql` — database setup for Supabase
- `.env.example` — every setting explained
