# SheetBoard

A Kanban board where **every board is a Google Sheet you own**. There is no
backend and no database — SheetBoard is a static single-page app that talks
directly to the Google Sheets API from your browser. Your access token never
leaves the tab; your data never leaves your Google Drive.

- **Live demo:** https://sheetbo.web.app
- **Write-up:** https://keshav.codes/sheetboard/

> _Screenshot placeholder — drop a board screenshot here before launch._

- **Frontend-only.** Vite + React 19 + TypeScript, deployed as static files.
- **Your data, your Drive.** Each board is an ordinary spreadsheet you can open,
  share, or delete in Google Sheets at any time.
- **Optimistic + polling sync.** Edits apply instantly and reconcile against the
  sheet on a 5-second poll.

---

## Local development

```bash
cd sheetboard
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:5173
npm run build                # type-check + production build → dist/
npm run preview              # serve the production build locally
```

### Environment variables

`.env.local` (git-ignored) needs:

| Variable | Required | What it is |
|---|---|---|
| `VITE_GOOGLE_CLIENT_ID` | yes | OAuth 2.0 **Web** client ID (`…apps.googleusercontent.com`) |
| `VITE_GOOGLE_API_KEY` | yes | API key used as the Google Picker developer key |
| `VITE_GOOGLE_APP_ID` | optional | Cloud **project number**. Auto-derived from the numeric prefix of the client ID; only set this if your API key and OAuth client live in different projects |

These are public, browser-side credentials by design — Vite inlines them into
the bundle. That is expected for a browser OAuth client, **provided the API key
is restricted** (see the API key step below). Never put a service-account key
or any server secret in here.

---

## Google Cloud setup

All of this happens once, in the [Google Cloud Console](https://console.cloud.google.com/),
in a single project.

### 1. Enable APIs

APIs & Services → Library → enable:

- **Google Sheets API** — reads/writes board data.
- **Google Picker API** — the "Open existing" file chooser.
- **Google Drive API** — backs the Picker's file metadata.

### 2. OAuth consent screen

APIs & Services → OAuth consent screen:

- User type: **External**.
- Publishing status: **Testing** is fine. Add every Google account that will
  use the app under **Test users** (Testing apps only allow listed users).
- Scopes: `email`, `profile`, `openid`, and
  `https://www.googleapis.com/auth/drive.file`.
  `drive.file` is a **non-sensitive** scope (per-file access to files the app
  creates or the user explicitly picks), so Google does **not** require app
  verification — you can later "Publish" without a review if you want anyone to
  use it.

### 3. OAuth client ID

APIs & Services → Credentials → Create credentials → **OAuth client ID** →
Application type **Web application**:

- **Authorized JavaScript origins** (no redirect URIs — this app uses the GSI
  token model):
  - `http://localhost:5173` (local dev)
  - your production origin(s), e.g. `https://YOUR-PROJECT.web.app` and
    `https://YOUR-PROJECT.firebaseapp.com`
- Copy the client ID into `VITE_GOOGLE_CLIENT_ID`.

### 4. API key

APIs & Services → Credentials → Create credentials → **API key**:

- **Application restrictions** → HTTP referrers. Add:
  - `http://localhost:5173/*`
  - `https://YOUR-PROJECT.web.app/*`
  - `https://YOUR-PROJECT.firebaseapp.com/*`
- **API restrictions** → restrict to **Google Picker API**.
- Copy the key into `VITE_GOOGLE_API_KEY`.

> The `drive.file` scope only grants the app access to a file the user picked if
> the Picker is bound to your Cloud **project number** via the App ID. SheetBoard
> derives that automatically from your client ID's numeric prefix. If your API
> key and OAuth client are in **different** projects, set `VITE_GOOGLE_APP_ID`
> to the project number that owns the OAuth client, or picked sheets will 404.

---

## Deploying (Firebase Hosting)

SheetBoard is static files, so any static host works. These steps use
**Firebase Hosting** (free `*.web.app` domain, global CDN, no server).

A `firebase.json` is already in this folder (SPA rewrite + cache headers); you
only need a Firebase project.

```bash
npm install -g firebase-tools      # if not already installed
firebase login
firebase projects:create           # or create one in the Firebase console
firebase use --add                 # pick the project; alias it "default"
npm run build
firebase deploy --only hosting
```

Deploy output is `dist/`; the build command is `npm run build`. Firebase
serves `index.html` for all routes (SPA fallback) — configured in
`firebase.json`, no `_redirects` file needed.

**After the first deploy**, your live origin is `https://YOUR-PROJECT.web.app`
(and `https://YOUR-PROJECT.firebaseapp.com`). Go back and add **both** origins
to the OAuth client's Authorized JavaScript origins **and** to the API key's
HTTP-referrer allowlist. Sign-in and the Picker will 400/403 until you do.

Other hosts (Cloudflare Pages, Netlify, GitHub Pages) work identically — build
`dist/`, add a `/* → /index.html 200` SPA rewrite, and add the deployed origin
to Google Cloud. They differ mainly in offering git-push CI builds; Firebase
deploys from your machine and needs no git repo.

---

## The sheet schema

A SheetBoard board is a spreadsheet with two tabs.

**`tasks`** — row 1 is the header, one task per row after that:

| A | B | C | D | E | F | G | H | I |
|---|---|---|---|---|---|---|---|---|
| `id` | `title` | `column` | `order` | `starred` | `description` | `created_at` | `updated_at` | `updated_by` |

`order` is a sparse integer (large gaps so cards can be reordered without
rewriting the whole column). `starred` is `TRUE`/`FALSE`.

**`_meta`** — key/value pairs in columns A:B:

| | A | B |
|---|---|---|
| 1 | `schema_version` | `2` |
| 2 | `board_title` | board name |
| 3 | `created_at` | ISO timestamp |
| 4 | `template` | template id |
| 5 | `columns` | JSON: `[{"id":"todo","label":"To do"}, …]` |

Columns are **per-board data** (cell `_meta!B5`), not a fixed enum. Boards
without a `_meta` tab or a `columns` cell fall back to the default Kanban
columns (legacy v1 compatibility). New boards are created with this schema
automatically; the in-app schema warning can repair an existing spreadsheet.

> _Schema screenshot placeholder — add a labelled screenshot of both tabs._

---

## Privacy

**Tokens stay in your browser. Spreadsheets stay in your Drive. There is no
server.** SheetBoard requests the minimal `drive.file` scope, so it can only
touch boards it created or that you explicitly opened through the Google
Picker — not the rest of your Drive. Sharing and access control happen entirely
in Google Drive; SheetBoard never brokers who can see your data.
