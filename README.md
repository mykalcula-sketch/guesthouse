# Guest House Website + Admin — Version 1

A mobile-first website and booking-request system for a three-room family guest house in Addis Ababa.

- Guests browse the three units, check availability and send a **booking request** (never an automatic confirmation).
- Requests are saved in a real database (a file on the server, or the Turso online database on Vercel). The family manages them in a password-protected **admin area**.
- The database itself makes it impossible to confirm two overlapping stays for the same room.

It has **no third-party dependencies** — only Node.js is needed. No `npm install`.

---

## 1. Two separate websites

This project contains **two websites** that share the same bookings and photos:

| Website | Who uses it | Address while testing |
| --- | --- | --- |
| **Public website** | Guests | <http://localhost:3000> (English) and `/am` (Amharic) |
| **Admin website** | You and your team only | <http://localhost:3001> |

The public website has **no admin pages and no link to the admin** — visitors cannot reach it. Put the admin on its own address, for example `admin.yourguesthouse.com`, and only share that address with your team.

## Run it on your computer

1. Install **Node.js 22.18 or newer** (choose "LTS" at <https://nodejs.org>).
2. In this folder run `npm run dev` — both websites start.
3. Open <http://localhost:3000> (website) and <http://localhost:3001> (admin).

Other commands: `npm run start:site` (public website only), `npm run start:admin` (admin only), `npm start` (both, production mode), `npm test` (automatic checks).

## 2. Add your business details

Almost everything lives in **one file: `src/config/business.ts`**.

- `null` means "not provided yet". Replace it with your text in quotes, e.g. `phone: '+251 91 123 4567',`
- Text shown to guests can have an English and an Amharic version: `{ en: 'Hot water', am: 'ሙቅ ውሃ' }`.
- Phone and WhatsApp numbers **must** start with `+` and the country code.
- Amenities have a `status`: `'available'` (shown), `'coming-soon'` (shown with a "Coming soon" label, like Wi-Fi now) or `'not-offered'` (hidden). Change airport transfer to `'available'` once you offer it.
- `locations` holds Bole Bulbula and Lafto. Add each one's Google Maps link there; a "View on map" link then appears on the units and in Contact.
- For each room, `beds` and `maxGuests` are still missing — add them when ready.
- Prices: set any of `nightly`, `weekly`, `monthly` per currency (`ETB` and/or `USD`). Nothing is converted or calculated — if no price is set, the site shows **"Contact us for pricing"**.

See what is still missing at any time:

```bash
npm run setup-check
```

(The same checklist appears at the bottom of the admin dashboard.)

### Photos

The room photos you sent are part of the website: Bole Bulbula has 9 and each Lafto room has 12, shown as a slideshow in "View details" (tap a photo for the full-screen gallery). They are files in `public/images/units/…` and listed in `business.ts` (→ `photos`). To change them, send the new photos to Claude, or replace the files and the list.

You can also add photos yourself in the admin: **Photos** has five photo spaces per room (main photo, bedroom, living room, kitchen, bathroom) plus one for the homepage. Tap **Upload** under a space — it works from a phone.

- Uploaded photos are made smaller in the browser first (max 2000 px), and hidden location data from phones is removed.
- They are kept **in the database**, so they survive updates — also on Vercel, which keeps no files.
- An uploaded main photo is shown first, before the built-in photos. Uploading again replaces it.

Until real photos are added, the site shows drawn illustrations clearly labelled "not a photo of the property". If a photo ever fails to load, the illustration is shown instead — never a broken image.

### Google Maps

For each location in `locations`, set `googleMapsLink`: in Google Maps, find the place → **Share** → **Copy link**.

---

## 3. Set up the admin login

There is **no default password**. Create the first owner account in one of two ways:

- **Online (Render) or from a phone:** set `SETUP_CODE` (Render makes one for you), open the admin address, enter the code and choose your username and password. The setup page works only while no owner exists, then switches itself off. See section 5.
- **On a computer with a `.env` file**, follow these steps once:

1. Copy the example settings file:

   ```bash
   cp .env.example .env
   ```

2. Create your password hash (you type the password; only a scrambled hash is printed):

   ```bash
   npm run hash-password
   ```

   Paste the printed `ADMIN_PASSWORD_HASH=…` line into `.env`.

3. Create a session secret and paste it into `.env` as `SESSION_SECRET=`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Set `ADMIN_USERNAME=` in `.env` (e.g. `ADMIN_USERNAME=family`).
5. Restart and open the admin website at <http://localhost:3001>.

**Never share or upload the `.env` file.** To change the password, repeat step 2 and restart.

### What the admin area does

Open the admin website and sign in. The menu has:

- **Today** — each room's status tonight (occupied, free or blocked) and who arrives next; arrivals and departures today; new requests waiting for a reply; the next 14 days; and counts of what needs attention.
- **Calendar** — one row per room for the whole month. Green = confirmed / checked in, yellow dashed = request not yet confirmed, grey stripes = blocked. Tap any bar to open it. Use **Block dates** to close a room for family use, cleaning or repairs — guests then see it as unavailable.
- **Bookings** — lists of requests that need follow-up, upcoming stays, and finished/cancelled ones. Open a booking to call or WhatsApp the guest, confirm, change status and payment separately, change the room, dates or number of guests, record the agreed price, add team notes, and see the full history of who changed what.
- **Receipts** — on a confirmed booking, **Open receipt** shows a receipt in English or Amharic (Amharic receipts show the Ethiopian-calendar date and the Gregorian date). **Download PDF** saves it, **Send to guest** (on phones) opens the share sheet for WhatsApp, Telegram or email, and **Print** prints it. Before confirmation no receipt can be made, so a guest never receives a "confirmation" for an unconfirmed stay. The title adapts: *Booking confirmation* (nothing paid yet), *Booking confirmation and receipt* (part paid) or *Payment receipt* (fully paid). Fill in **Price agreed** and **Amount paid so far** on the booking first. The receipt says it is not a tax invoice — it records money the team received; the website never takes payments.
- **Add booking** — for bookings made by phone, WhatsApp or in person (even if the guest is already staying).
- **Photos** — five photo spaces per room (main photo, bedroom, living room, kitchen, bathroom) plus the homepage photo.
- **Team** (owners only) — give each person their own login. **Owners** can do everything; **team members** can manage bookings, the calendar and photos. Switching someone off signs them out immediately.
- **My account** — change your own password.

The main owner account is the one in `.env`. Everyone else is added on the Team page. Every admin page — including the sign-in page — has an **EN / አማርኛ** switch (remembered per device) and a light/dark switch.

### How availability works

- Only **Confirmed**, **Checked in** and **Completed** bookings occupy a room. New requests never block a room.
- A guest may check in on the same day another checks out.
- Confirming is checked inside the database (a trigger), inside a locked transaction — two people clicking "Confirm" at the same moment cannot create a double booking.
- A booking with "No preference" must be assigned a room before it can be confirmed.

---

## 4. Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the site for development at <http://localhost:3000> |
| `npm start` | Run in production mode (placeholders hidden) |
| `npm test` | Run the automated tests (booking rules, double-booking protection, admin security) |
| `npm run setup-check` | List business details still missing |
| `npm run hash-password` | Create the admin password hash for `.env` |
| `npm run typecheck` | Type-check the code (needs `npm i -D typescript @types/node` once) |

---

## 5. Put it online (deployment)

Two ready-made ways. Both can be done from a phone, both give you HTTPS, and both run the public website and the admin as **two addresses of one project**: `www.yourguesthouse.com` for guests, `admin.yourguesthouse.com` for your team (the public address has no admin pages at all).

| | **Vercel + Turso** | **Render** |
| --- | --- | --- |
| Where bookings are kept | Turso online database (free plan) | A permanent disk on Render |
| Cost | Vercel **Pro US$20/month** for a business (the free *Hobby* plan is for personal, non-commercial use only) + Turso free plan | About US$7.25/month |
| Files in this project | `vercel.json`, `api/index.js`, `dist/` | `render.yaml`, `Dockerfile` |

### 5a. Vercel + Turso

Vercel keeps no files between visits, so the website keeps everything — bookings, team logins and uploaded photos — in a **Turso** online database. Vercel runs the ready-made plain-JavaScript copy in `dist/` (no build step).

**What you need first:** a domain name (e.g. `yourguesthouse.com`), a free **GitHub** account with this project in a *private* repository (easiest: connect GitHub to Claude and ask Claude to upload it), a **Vercel** account (sign up with GitHub) and a free **Turso** account (turso.tech, sign up with GitHub).

1. **Turso — create the database.** In the Turso dashboard: *Create Database*, name it `guesthouse`, choose the location closest to your guests (e.g. Frankfurt). Open it and copy its **URL** (starts with `libsql://`). Then *Create Token* (read & write, no expiry) and copy the **token**. Keep the token secret.
2. **Vercel — import the project.** *Add New → Project*, choose the GitHub repository. Framework: **Other**. Leave build settings empty (`vercel.json` takes care of them).
3. **Environment Variables** (in the same screen, or later under *Settings → Environment Variables*):

   | Name | Value |
   | --- | --- |
   | `TURSO_DATABASE_URL` | the `libsql://…` address from step 1 |
   | `TURSO_AUTH_TOKEN` | the token from step 1 |
   | `SESSION_SECRET` | 40+ random letters and numbers (e.g. from a password generator) |
   | `SETUP_CODE` | another 20+ random letters and numbers — used once to create your login |
   | `ADMIN_HOST` | `admin.yourguesthouse.com` |
   | `PUBLIC_SITE_URL` | `https://www.yourguesthouse.com` |

   Then **Deploy**. The tables are created in Turso automatically on the first visit.
4. **Domains.** In the project → *Settings → Domains*, add `www.yourguesthouse.com`, `yourguesthouse.com` and `admin.yourguesthouse.com`. Vercel shows the DNS records to add at your domain company. HTTPS is automatic.
5. **Create your owner login:** open `https://admin.yourguesthouse.com`, enter the `SETUP_CODE`, and choose your name, username and password (12+ characters). The setup page then switches itself off. Add your team on the **Team** page.
6. Open `https://www.yourguesthouse.com`, send yourself a test request, and check it appears in the admin.

**Good to know**

- Every change pushed to GitHub is published automatically. If `src/` changes, run `npm run build:vercel` first (Claude does this for you); `npm test` checks that `dist/` is up to date.
- Turso's free plan (5 GB, no credit card) is far more than a guest house needs, and it can restore the database to any moment of the last day (longer on paid plans). Uploaded photos are cached by Vercel's network for a year, so they load fast and cost almost nothing.
- Changing an environment variable needs a *Redeploy* (Vercel → Deployments → ⋯ → Redeploy).
- If a setting is missing, the website shows a short message saying which one.

### 5b. Render (permanent disk)

The project is ready for **Render** (render.com): the file `render.yaml` sets everything up — the website, a permanent disk for bookings and photos (backed up daily by Render), HTTPS, a health check, and the secret keys. Cost: Render *Starter* (about US$7/month) plus the disk (about US$0.25/month for 1 GB). Everything below can be done from a phone.

**What you need first**

1. **A domain name**, e.g. `yourguesthouse.com` (Namecheap, Cloudflare, GoDaddy … about US$10–15/year). The website uses `www.yourguesthouse.com` and the admin uses `admin.yourguesthouse.com`.
2. **A GitHub account** (free) with this project in a **private** repository. Easiest: connect GitHub to Claude and ask Claude to upload the project for you.
3. **A Render account** (sign up with GitHub).

**Steps**

1. In Render: **New → Blueprint**, choose the repository. Render reads `render.yaml`.
2. Render asks for two values:
   - `PUBLIC_SITE_URL` → `https://www.yourguesthouse.com`
   - `ADMIN_HOST` → `admin.yourguesthouse.com`
   Then **Apply**. The first build takes a few minutes.
3. In the service → **Settings → Custom Domains**, add `www.yourguesthouse.com`, `yourguesthouse.com` and `admin.yourguesthouse.com`. Render shows the DNS records to add at your domain company (usually CNAME records pointing to `….onrender.com`). HTTPS certificates are created automatically.
4. **Create your owner login:** in Render → the service → **Environment**, copy the value of `SETUP_CODE`. Open `https://admin.yourguesthouse.com`, paste the code, and choose your name, username and password (12+ characters). The setup page switches itself off afterwards. Then add your team on the **Team** page.
5. Open `https://www.yourguesthouse.com`, send yourself a test request, and check it appears in the admin.

**How it runs**

- One service, one port: requests for `ADMIN_HOST` get the admin website; every other address gets the public website, which has no admin pages at all.
- `DATABASE_PATH=/var/data/bookings.db` is on the permanent disk, so bookings, team logins and uploaded photos survive every update and restart.
- Updating the website: change the code on GitHub (or ask Claude to) — Render redeploys automatically in a few minutes.
- Render's disk snapshots are kept for 7 days (Render → Disks → Snapshots). For extra safety, download a copy of the database now and then.
- While the business name or contact details are missing, the website asks search engines not to list it yet.

**Other hosts**

- **Railway / Fly.io:** use the `Dockerfile`, add a volume mounted at `/var/data`, and set the same variables as in `render.yaml` (generate `SESSION_SECRET` and `SETUP_CODE` yourself: 40+ random characters).
- **Your own server (VPS):** run `npm start` with `.env` (see `.env.example`), either with `ADMIN_HOST` (one port) or with two ports and Caddy:
  ```
  www.yourguesthouse.com    { reverse_proxy localhost:3000 }
  admin.yourguesthouse.com  { reverse_proxy localhost:3001 }
  ```
  Add `TRUST_PROXY=true`, and back up `data/` every day.

---

## Telegram notifications

Every new booking request from the website is sent to your Telegram group: guest name, phone, room, dates, number of guests, the estimated price, their message, and an **Open in admin** button. Requests are still saved in the admin as always — if Telegram is ever down, nothing is lost.

Set-up (from a phone, about 3 minutes):

1. In Telegram, open **@BotFather**, send `/newbot`, choose a name (e.g. "Guest House Bookings") and copy the **token** it gives you.
2. In your hosting dashboard (Render or Vercel → Environment), add `TELEGRAM_BOT_TOKEN` = that token, and redeploy.
3. Create a Telegram group for your team (or use an existing one) and **add the bot** to it.
4. Sign in to the admin → **Telegram** → **Find my group** → **Send booking requests here**. A "Connected" message appears in the group. Use **Send a test message** any time.

Only owners see the Telegram page. The token is a secret: never post it in a chat.

---

## 6. What works, and what does not (yet)

**Works:** the full public website (desktop, tablet, mobile); availability check against confirmed bookings; validated booking requests stored in the database; duplicate-submission protection; WhatsApp links pre-filled with dates, room and guests (once a number is configured); separate protected admin website (own logins per team member, English/Amharic, light/dark) with statuses, payments, notes, history, manual bookings and PDF receipts; database-level double-booking protection; spam honeypot and rate limits.

**Not included in Version 1:**

- **No email or WhatsApp notifications** when a request arrives — the family checks the admin dashboard. (Planned next.)
- **No online payments** — payments are arranged directly with the host. Any future payment provider must confirm payments on the server, never from the browser alone.
- Placeholder content (name, contacts, address, room details, amenities, policies, photos) must be filled in before launch.

---

## Prices

Prices are set per room in `src/config/business.ts` (`prices.ETB.monthly`): Bole Bulbula 100,000 ETB a month, each Lafto room 70,000 ETB a month.

How they are shown to guests:

- The **room card** shows the monthly price. No per-night prices are shown anywhere.
- **View details** shows a price box: the monthly price, what comes with the room, "no payment to send a request", and "staying less than a month? ask us".
- The **homepage** shows "From 70,000 ETB a month".
- In the **booking form**, once a room and dates are chosen, an *estimated price* appears for stays of 4 weeks or more (monthly price × months, rounded to 1,000), labelled as an estimate that the host confirms. Shorter stays show "the host will send you a price". The estimate is repeated after the request is sent.
- No discounts, "only 1 left" messages or fake urgency are shown.

---

## 7. Amharic

The whole site is available in English (`/`) and Amharic (`/am`). The **EN / አማርኛ** button in the header switches between them.

- Interface text: `src/i18n/en.ts` and `src/i18n/am.ts` (same keys in both; keep the `{words}` in curly brackets).
- Business text: the `am` part of each `{ en: …, am: … }` in `business.ts`.
- Form errors, availability results, the confirmation message and the pre-filled WhatsApp message are in the guest's language too.
- The admin area itself is in English and Amharic (texts in `src/views/admin/am.ts`; a test checks that none are missing), and shows which language each guest used.
- Please have a native speaker read through the Amharic text and adjust the wording to your liking.

---

## 8. Look and feel

- Light, calm colours with large, clear text (18px base) and strong contrast, chosen for easy reading.
- **Dark mode:** follows the visitor's phone/computer setting, and the moon/sun button switches it (on small phones it is inside the menu). The choice is remembered.
- **Step guide:** "Step 1 — choose your dates", "Step 2 — choose your room", "Step 3 — send your request", with a "Next step" button after each.
- **Logo:** a rooftop over an arched doorway (`src/views/logo.ts`). The same mark is the browser icon (`public/favicon.svg`) and phone home-screen icon (`public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png`). All colours are in `public/styles.css` at the top.

## 9. Where things are

```
src/config/business.ts   ← YOUR business details (edit this)
src/config/types.ts      shape of the business details
src/i18n/                interface text (English; Amharic later)
src/lib/                 dates, validation, pricing, phone/WhatsApp, settings
src/db/                  database schema, double-booking protection, booking storage
src/auth/                password hashing, login sessions, rate limiting
src/routes/              public pages + booking API, admin pages
src/views/               page templates, icons, placeholder illustrations
public/                  styles, browser script, favicon, robots.txt, images/
tests/                   automated tests
scripts/                 hash-password and setup-check helpers
data/                    the bookings database (created automatically, not in Git)
```
