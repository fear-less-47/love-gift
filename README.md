# 💌 Love Gift: gift builder website

Clients get an **access code** from you. They open the builder, choose flowers, upload photos, write their messages and letter, and set a **passkey**. The site gives them a **link** to send to their partner. The secret gallery and letter are **encrypted with the passkey**, so nobody can see them without it (not even you).

## Pages

| Page | Who uses it | What it does |
|---|---|---|
| `index.html` | everyone | Home page: enter a code, see the demo |
| `create.html` | your clients | The gift builder (needs an access code) |
| `gift.html?id=…` | the partner | The gift itself |
| `gift.html?demo=1` | anyone | A demo gift (passkey **1234**) |
| `admin.html` | only you | Create access codes, see and delete gifts |

> **Try it right now without setup:** open the site with `js/config.js` left empty. It runs in **demo mode** (any code works, and gifts are saved only in that browser). Good for testing. Real clients need the setup below.

---

## Setup (about 15 minutes, all free)

### 1. Create a Supabase project
1. Go to **supabase.com** → Sign up (free, no card) → **New project**.
2. Pick any name and a strong database password, choose a region near your customers → **Create**.

### 2. Run the setup script
1. In your project: **SQL Editor** → **New query**.
2. Open `supabase/setup.sql`, copy **everything**, paste, and click **Run**. It should say *Success*.

### 3. Connect the website
1. In Supabase go to **Project Settings → API** (or **Data API / API Keys**).
2. Copy the **Project URL** and the **anon / public** key.
3. Open `js/config.js` and paste them:
   ```js
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJhbGciOi...",
   ```
   The anon key is meant to be public. It's safe in your code. **Never** put the `service_role` key anywhere in the website.
4. Also set `BRAND` (your shop name) and `WHATSAPP` (your number, like `923001234567`).

### 4. Make yourself the admin
1. Supabase → **Authentication → Users → Add user → Create new user**. Enter your email + a password and tick *Auto confirm*.
2. **SQL Editor** → run (with your email):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
3. Optional but recommended: **Authentication → Sign In / Providers → Email** → turn off **Allow new users to sign up**, so nobody else can create accounts.

### 5. Put it on GitHub Pages
1. Create a new repository on GitHub (it must be **public** for free GitHub Pages).
2. Upload **all files and folders** from this project (keep the folder structure).
3. Repository → **Settings → Pages** → *Source: Deploy from a branch* → branch `main`, folder `/ (root)` → **Save**.
4. After a minute your site is at `https://YOURNAME.github.io/REPO-NAME/`.

A public repo is fine: the code contains no secrets. Only people with a valid access code can create gifts, and only people with the passkey can open the secret photos.

---

## Daily use

1. Open `…/admin.html` and sign in.
2. Type a note (client name), click **Create**, then **Send on WhatsApp** or **Copy builder link**.
3. The client creates their gift and gets the partner link. Each code makes **one** gift.
4. In the admin list you can open any gift or **delete** it (removes all its photos).

## Trial codes (let a client test first)

- On the admin page, tick **Trial code** before pressing Create.
- With a trial code the client can use everything and press **Preview**, but **Create link** is locked (your database blocks it too).
- Every preview shows a big **FEARLESS** watermark (change the word in `js/config.js` → `WATERMARK`). Real gift links never show it.
- When they pay, press **Make full** next to their code. Same code, link-making unlocked.

## Music
Clients pick a song (from your list or their own mp3), then choose the part to repeat on a waveform. That part loops forever with a smooth crossfade, so there's no gap or click.

## Adding your own flower images and songs

1. Put transparent PNGs in `assets/flowers/` and mp3 files in `assets/music/`.
2. List them in `js/library.js`:
   - `blooms`: single flower heads (they rain down and spin in the loading wreath)
   - `branches`: flowers with stems or branches (they hang in the top corner)
   - `music`: songs clients can choose
3. Upload the changed files to GitHub again.

## Good to know

- **Free limits:** Supabase free plan = 1 GB of files. Photos are compressed to about 200–400 KB each, so roughly 150–250 gifts with 10–15 photos. You can delete old gifts from the admin page.
- **Pausing:** free Supabase projects pause after **1 week with no visits**. If that happens, open your Supabase dashboard and click *Restore*. Regular customers keep it awake.
- **Passkey security:** photos and the letter are encrypted (AES-256) in the client's browser before upload. A 4-digit passkey only has 10,000 combinations, though, so someone technical who has the link could eventually guess it. For more privacy, tell clients to use 6+ digits, or raise `PASSKEY_MIN` in `js/config.js`.
- **Shown before the lock** (not encrypted): gift box text, flowers, first page title and picture, scroll moments and music. Everything in the secret gallery and letter is encrypted.
- Forgotten passkeys **cannot be recovered**. The client would need a new code.
