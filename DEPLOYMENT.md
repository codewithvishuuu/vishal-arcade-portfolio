# Deployment and Manual Setup

This project is a Vite SPA (`frontend/`, built to `dist/`) plus Node handlers in `backend/api/`. The root `api/*.js` files are thin Vercel entrypoints that re-export those handlers, so `backend/` stays separated from `frontend/` and Vercel discovers all four routes:

- `/api/github` → `backend/api/github.js`
- `/api/music` → `backend/api/music.js`
- `/api/contact` → `backend/api/contact.js`
- `/api/visitors` → `backend/api/visitors.js`

`vercel.json` defines the build (`npm run build`), output (`dist`), SPA rewrite excluding `/api/`, and global security headers/CSP. `npm start` runs `vercel dev`; Vite is used only for `npm run dev`, `npm run build`, and local `npm run preview`. No production path depends on the Vite development server.

## Required Vercel project setup

1. Import the repository into Vercel. Keep the root directory as the project root.
2. Confirm build settings (already in `vercel.json`, but check the dashboard does not override them):
   - Framework preset: Other / no framework runtime dependency
   - Build command: `npm run build`
   - Output directory: `dist`
   - Node version: 24.x (matches `package.json` `engines.node`)
3. Add environment variables in **Project Settings → Environment Variables** for Production (and Preview as needed). Never prefix server-only variables with `VITE_`.

| Variable | Scope | Notes |
| --- | --- | --- |
| `TINYROBOT_API_KEY` | Server | Music API key. `/api/music` returns 503 when absent. |
| `TINYROBOT_API_URL` | Server (optional) | Must be HTTPS on `nowplaying-api.tinyrobot.co`; otherwise the handler falls back to `https://nowplaying-api.tinyrobot.co/playbackstate`. |
| `GITHUB_USERNAME` | Server | Defaults to the username in `frontend/src/data/profile.js`. |
| `GITHUB_TOKEN` | Server | GitHub API token used only in `/api/github`. |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | Server | Durable Redis REST store (Upstash or Vercel Marketplace). Required for the visitor counter to work on Vercel; strongly recommended for music last-played state. |
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` | Server | Accepted alternative names from older Vercel KV integrations. |
| `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` | Build/browser (public) | Public Supabase project URL and anon key; inlined at build time. Rebuild/redeploy after changing. |
| `VITE_SITE_URL` | Optional build/browser (public) | Final site origin for canonical URLs, Open Graph URLs, `sitemap.xml` and `robots.txt` (for example `https://your-domain.example`, no trailing slash). Leave unset until the domain is chosen: Vercel builds fall back to the system `VERCEL_PROJECT_PRODUCTION_URL`, and local dev/preview uses the request host. |

`.env.example` lists placeholders only. `.env.local` and `.env*` are ignored except `.env.example`.

## Durable storage behavior

- Only HTTPS Redis REST endpoints are accepted (plain HTTP is allowed only for `localhost`/`127.0.0.1` in local development); URLs containing credentials are rejected.
- **Visitor counter on Vercel:** requires Upstash/KV. Without it, `/api/visitors` returns `503` instead of pretending to be durable. Once configured, a `vk_visit=1; Path=/; HttpOnly; SameSite=Lax` cookie (plus `Secure` on HTTPS) counts at most one visit per browser session. Fresh increments are limited to 10 per hashed IP per minute using a fixed Redis bucket (`vk:portfolio:visitors:rate:<bucket>:<ipHash>`); cookie-holding requests only read the count.
- **Visitor counter locally:** non-Vercel `vite dev`/`vite preview` uses a local temp-file fallback (seed count 127). Override the file with `GUESTBOOK_STORE` if desired. This fallback is never used on Vercel.
- **Music state on Vercel:** stored in Redis under `vk:portfolio:music:last-track` when durable storage is configured. Without it, only the warm serverless instance remembers the last track for the life of the function. Locally it uses an atomic temp-file write (`MUSIC_STATE_FILE` overrides the path). No synchronous filesystem calls run in the request path.
- **Contact:** intentionally disabled on Vercel and when `NODE_ENV=production`; it returns JSON `503` with `code: "contact_unavailable"` before parsing the body, and the UI shows public contact channels without a fake success or "Try Again". `npm run dev` (Vite) still mounts the bounded in-memory dev mock. To enable real contact delivery later, wire a real email provider into `backend/api/contact.js` and remove/replace the `deliveryDisabled()` guard.

## Supabase dashboard setup

Complete [`GUESTBOOK_SETUP.md`](GUESTBOOK_SETUP.md):

1. New project: run `supabase/schema.sql`; existing project: run `supabase/migrations/20261225_guestbook_hardening.sql`. The migration is additive/idempotent and preserves existing records.
2. Create/configure the Google OAuth client with your production domain and local origins; set the Supabase callback as the redirect URI.
3. Enable Google in Supabase Auth and add Site URL + `/guestbook` Redirect URLs for every origin used.
4. Optionally assign the owner role via `auth.users.raw_app_meta_data` (SQL in `GUESTBOOK_SETUP.md`) and sign out/in.
5. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` locally and in Vercel.

## Security headers and CSP

`vercel.json` applies these headers globally (and `npm run preview` mirrors them):

- `Content-Security-Policy`:
  - `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'`
  - `script-src 'self'` (the pre-hydration theme script lives in `frontend/public/theme-init.js`; no inline scripts)
  - `style-src 'self' 'unsafe-inline'` (required by React inline style props; booking fixture styles)
  - `font-src 'self'`
  - `img-src 'self' data: blob: https://*.googleusercontent.com https://*.githubusercontent.com https://github.com https://*.supabase.co https://i.scdn.co https://*.spotifycdn.com`
  - `connect-src 'self' https://*.supabase.co wss://*.supabase.co`
  - `frame-src 'self' blob: https://app.cal.com https://cal.com`
  - `media-src 'self' blob:`
  - No `upgrade-insecure-requests`, deliberately, so local preview/test stays predictable.
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN` (same-origin résumé PDF frame remains usable)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin-allow-popups` (preserves the Google OAuth popup and its opener message)

## SEO, canonical domain and crawl files

- `frontend/src/data/site.js` is the single source for the site name, default title/description, per-route titles/descriptions/Open Graph types, the JSON-LD graph (Person + WebSite + page), `robots.txt` and `sitemap.xml`. The custom domain is intentionally **not** hard-coded (`SITE_ORIGIN` is empty).
- Origin resolution order: `VITE_SITE_URL` (or build-only `SITE_URL`) → Vercel's system `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` → the actual request host in local dev/preview. When the final custom domain is connected, set `VITE_SITE_URL` in Vercel (and locally if desired) so canonical URLs, `og:url`, `robots.txt` and `sitemap.xml` all use it; no code edit is required.
- `frontend/seo-plugin.js` injects the home `<title>`, description, robots, Open Graph/Twitter tags, JSON-LD, favicon links and `<noscript>` fallback into `index.html`, and emits `robots.txt` + `sitemap.xml` on build (`dist/`) and from the dev/preview server. `npm run preview` serves both files from the request origin, so no fake domain appears in a local build.
- `frontend/src/lib/seo.js` updates title, description, canonical link, Open Graph/Twitter tags, robots (`noindex` for unknown routes/projects) and the JSON-LD WebPage/ProfilePage/CollectionPage node on every client-side route change.
- Assets: `og-image.jpg` (1200×630), `favicon.ico`, `favicon.png`, `apple-touch-icon.png` in `frontend/public/`.
- **SPA limitation:** non-JavaScript crawlers and most social-preview scrapers cannot render route-specific client-side metadata; they see the static home title/description/OG/Twitter/JSON-LD from `index.html` plus the `<noscript>` profile summary. Google renders JavaScript and sees the updated per-route head metadata, and `sitemap.xml` lists every public route. Per-route social previews for non-JS scrapers would require prerendering/SSR, which is intentionally not added here.

## Performance and caching

- Non-home routes are React `lazy()` chunks; the Supabase SDK is dynamically imported on first guestbook use so it is split out of the entry bundle; development fixtures live in `frontend/src/data/profile-dev.js` and are excluded from production builds.
- The below-fold home guestbook summary and footer signer avatars wait until their section is within 300px of the viewport (with an 8-second fallback for no-scroll/crawler visits) before loading the Supabase SDK and RPCs; the visitor counter request still runs immediately. Scrolling near either section loads each RPC once, and results are cached across footer remounts.
- Images are display-sized real WebP files (`portrait.webp` 256×256, `anime.webp` 256×245); the animated Buy Me a Coffee cup uses animated WebP (`assets/bmc-cup.webp`) with the existing static fallback; `caveat.woff2` is subset to the avatar-hint strings. Explicit image dimensions and lazy loading are set where appropriate.
- The home intro `Reveal` renders eagerly with a CSS keyframe equivalent of the existing fade/slide/blur animation so the LCP text/image is not gated behind JavaScript; other sections keep their scroll-triggered reveal.
- `vercel.json` adds cache rules on top of the global security headers: hashed `/assets/index-*` are immutable for one year; `/assets/bmc-*`, `/fonts/*`, `/avatars/*`, `og-image.jpg` and favicons are cached for 7–30 days. Vite preview mirrors only the global header block (local dev convenience), so cache headers are a Vercel/CDN behavior.
- `theme-init.js` is deferred so it no longer blocks first paint; it still runs before React boots and applies the saved/system theme to a pre-hydration page (verified with the main bundle blocked).

### When adding integrations

- Add any new script/connect/image/frame origin explicitly to the CSP in `vercel.json` (and mirror/review tests). Do not add `'unsafe-eval'` or broaden `script-src`.
- Avatars rendered from guestbook data are allowlisted in SQL and `frontend/src/lib/safety.js`; links from rich text use `safeHref()` (HTTP/HTTPS/mailto/tel and local paths only).
- The Cal.com booking embed is iframed from `app.cal.com` inside the existing dialog. The local fixture iframe (`BookingButton.jsx`) is rendered with `sandbox=""`.
- Résumé PDFs must be same-origin (or blob) under the current CSP. If you publish the PDF on another domain, add that exact HTTPS host to `frame-src` in `vercel.json` and update `profile.resume.url`.
- OAuth popup flow: sign out/back in after owner-role changes; if you change auth redirect domains, update Google Cloud and Supabase URL Configuration.

## Verification

Run from the repository root:

```bash
npm test
npm run build
npm run preview
npm audit
npx lighthouse http://127.0.0.1:4173/ --only-categories=performance,accessibility,best-practices,seo
npx lighthouse http://127.0.0.1:4173/ --preset=desktop --only-categories=performance,accessibility,best-practices,seo
```

- `npm test` covers safety URL/avatar helpers, `vercel.json`/CSP/cache contracts, zero inline scripts, RPC-only guestbook client, visitors cookies/rate limits/Upstash/Vercel guards, contact production guard + dev mock bounds, music local/Upstash persistence and URL allowlisting, SEO route metadata/JSON-LD/robots/sitemap contracts and asset budgets, and SQL hardening contracts.
- `npm run build` must produce `dist/index.html`, `dist/theme-init.js`, `dist/robots.txt`, `dist/sitemap.xml`, and per-route lazy chunks. With no domain configured the local `sitemap.xml` has no URL entries and `robots.txt` omits the `Sitemap:` line; `npm run preview` fills both from the request origin, and Vercel builds use `VERCEL_PROJECT_PRODUCTION_URL` or `VITE_SITE_URL`.
- `npm run preview` serves the production build with the global `vercel.json` headers at `http://localhost:4173`.
- `npm audit` currently reports 0 vulnerabilities.
- Live deployment was not performed from this workspace. After deploying, confirm in Vercel that `/api/visitors` returns JSON (with Redis configured), `/api/contact` returns 503 `contact_unavailable` until an email provider is wired, `/robots.txt` and `/sitemap.xml` use the production origin, route metadata updates in the browser, and the Google OAuth popup returns to `/guestbook`.
