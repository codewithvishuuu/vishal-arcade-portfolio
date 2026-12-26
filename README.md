# Vishal Arcade Portfolio

A retro-arcade-inspired personal portfolio for Vishal Kumar, built as a Vite single-page application with Vercel serverless APIs for live GitHub activity, music status, visitor counts, and contact handling.

## Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, plain CSS |
| Guestbook & Auth | Supabase Auth (Google OAuth), Supabase Postgres with Row Level Security |
| Durable state | Upstash Redis (REST) or Vercel KV for visitor counts and last-played music state |
| Music | TinyRobot Now Playing API (Spotify playback) |
| APIs | Vercel serverless functions in Node.js 24.x |
| Integrations | GitHub API, Cal.com booking embed, Spotify artwork and links |
| SEO | Build-time and client-side metadata, JSON-LD, `robots.txt`, `sitemap.xml` |

## Local Setup

**Requirements:** Node.js `24.x` (see `package.json` `engines`) and npm.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file from the example and fill in your own values:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   ```bash
   # macOS / Linux
   cp .env.example .env.local
   ```

   `.env.local` is git-ignored. Only `VITE_` variables are exposed to the browser; keep server API keys, tokens, and Redis credentials unprefixed and server-only. See [`.env.example`](.env.example) for the full variable list. No real credentials belong in this repository.

3. Start the development server:

   ```bash
   npm run dev
   ```

   The app runs at `http://localhost:5173` with Vite middleware for the local APIs.

4. Build and preview the production bundle:

   ```bash
   npm run build
   npm run preview
   ```

   Preview runs at `http://localhost:4173`. The production output is written to `dist/`.

5. Run the test suite:

   ```bash
   npm test
   ```

Additional scripts:

- `npm start` — run the app with `vercel dev` for closer Vercel parity.
- `npm run preview` — serve the built `dist/` output locally with preview APIs.

## Folder Structure

```text
.
├── api/                      # Thin Vercel function entrypoints
│   ├── contact.js
│   ├── github.js
│   ├── music.js
│   └── visitors.js
├── backend/
│   └── api/                  # Serverless handlers and shared storage helpers
│       ├── contact.js
│       ├── durable-store.js
│       ├── emulator-store.js
│       ├── github.js
│       ├── music.js
│       └── visitors.js
├── frontend/
│   ├── index.html            # Vite HTML entry
│   ├── vite.config.js        # Dev/build/preview and local API mounting
│   ├── seo-plugin.js         # Build-time metadata, robots.txt and sitemap.xml
│   ├── public/               # Favicons, fonts, avatars, images and early theme script
│   └── src/
│       ├── components/       # Shared UI, terminal, music, guestbook and decorations
│       ├── data/             # Profile, site metadata and integrations data
│       ├── lib/              # API clients, theme, SEO, sound and helper hooks
│       ├── pages/            # Route components
│       ├── App.jsx           # Router and lazy-loaded routes
│       ├── main.jsx          # Application entry
│       └── styles.css        # Global styles and animations
├── supabase/
│   ├── schema.sql            # Fresh database schema
│   └── migrations/           # Incremental, idempotent database migrations
├── tests/                    # Node test suites for security, SEO and SQL contracts
├── DEPLOYMENT.md             # Vercel deployment and manual setup guide
├── GUESTBOOK_SETUP.md        # Google OAuth and Supabase guestbook setup
├── vercel.json               # Build, rewrites, headers and caching
├── .env.example              # Environment variable placeholders
└── package.json
```

## API Endpoints

The root `api/` files are Vercel entrypoints that re-export handlers from `backend/api/`:

- `GET /api/visitors` — session visitor counter backed by Redis in production.
- `GET /api/music` — current or last-played Spotify track via TinyRobot.
- `GET /api/github` — public GitHub activity, contributions and pull requests.
- `POST /api/contact` — intentionally disabled in production builds and returns `503 contact_unavailable`; wire an email provider before enabling live contact delivery.

The browser never receives server-only secrets. Public Supabase configuration uses the anon key under Row Level Security, and guestbook writes go through hardened database RPC functions.

## Documentation

- [Deployment Guide](DEPLOYMENT.md) — Vercel setup, environment variables, security headers, caching, custom domain and SEO origin configuration.
- [Guestbook Setup](GUESTBOOK_SETUP.md) — database setup/migration, Google OAuth configuration, and moderation/owner setup.
