# Google Sign-In and Hardened Guestbook

The guestbook uses Supabase Auth (Google OAuth) and Supabase Postgres. The browser receives only the public Supabase project URL and **anon** key. Never put a Supabase `service_role` key, Google client secret, or other private credential in a `VITE_` variable or commit `.env.local`.

## 1. Create or migrate the database

- **New Supabase project:** open **SQL Editor → New query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
- **Existing project:** paste the full contents of [`supabase/migrations/20261225_guestbook_hardening.sql`](supabase/migrations/20261225_guestbook_hardening.sql) and click **Run**.

The migration is idempotent and additive: existing notes, authors, timestamps, ids, and owners are preserved, and `hidden_at` starts `null` so existing notes remain visible. It adds:

- `guestbook_write_events` for append-only write-rate accounting, with one-day self-pruning.
- `guestbook_list`, `guestbook_post`, `guestbook_update`, `guestbook_delete`, `guestbook_moderate`, and `guestbook_signers` RPCs.
- Forced RLS with direct table privileges revoked from `public`, `anon`, and `authenticated`; browsers can only call the granted RPCs.
- Server-side author profile copy/validation, immutable `id`/`user_id`/`created_at`, message/display-name sanitizing, and HTTPS Google/GitHub avatar allowlisting (max 1,000 chars).
- Write limits per user: 5 posts/minute, 10 edits/minute, 10 deletes/minute, 120 moderation changes/minute, plus a 5-second duplicate-message guard. The owner can hide/unhide any note.

The SQL does **not** contain email columns. No RPC returns `user_id`, and hidden notes are excluded from public lists and signers; only the owner still sees hidden notes in the list.

## 2. Configure Google OAuth in Google Cloud

1. Open https://console.cloud.google.com → select or create a project.
2. Configure **OAuth consent screen** (External) with an app name and support email; add your own test user while the app is in testing.
3. Go to **Credentials → Create credentials → OAuth client ID → Web application**.
4. Add **Authorized JavaScript origins**:
   - `https://YOUR_DOMAIN`
   - `http://localhost:5173`
   - `http://localhost:4173` (only if you sign in against `npm run preview`)
5. Add **Authorized redirect URI**:
   - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`

Supabase shows this exact callback URL in the Google provider settings.

## 3. Enable Google in Supabase

> This app has no email/password sign-up or OTP flows. Confirm Supabase Auth rate limits are enabled in the Supabase dashboard for sign-in/sign-up and other auth endpoints; hosted Supabase enforces those server-side, not this frontend.

1. In Supabase Dashboard → **Authentication → Providers → Google**, enable the provider.
2. Paste the Google Cloud **Client ID** and **Client Secret**, then save.
3. In **Authentication → URL Configuration**:
   - **Site URL**: `https://YOUR_DOMAIN` (or `http://localhost:5173` for local-only work)
   - **Redirect URLs**: add every origin where the app runs:
     - `https://YOUR_DOMAIN/guestbook`
     - `http://localhost:5173/guestbook`
     - `http://localhost:4173/guestbook` (if testing the production preview)

## 4. Add the public browser variables

Copy **Project Settings → API → Project URL** and **anon public** key. Create `.env.local` (already ignored by `.gitignore`) or add them in your hosting provider's build environment:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY
```

Only public `VITE_` values belong in the browser bundle. Do not add `SUPABASE_SERVICE_ROLE_KEY` here. Vite inlines these at build time, so rebuild/redeploy after changing them (`npm run build`). See `.env.example` for all server-side variables.

## 5. Optional: make yourself the guestbook owner/moderator

The owner role is read server-side from `auth.users.raw_app_meta_data`; users cannot set this through their profile. After applying the migration, run once in Supabase **SQL Editor** with your own Google account email:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"owner"}'::jsonb
where email = 'your-owner-email@example.com';
```

Then sign out and sign back in on the site so the refreshed session carries the owner role. The owner sees an **Owner** badge, a **Hidden** badge on hidden notes, and hide/unhide (eye) controls. Removing the role uses the same query with `raw_app_meta_data - 'role'` and another sign-out/sign-in. Never use the service-role key in the browser.

## 6. Verify

1. Run `npm test`, `npm run build`, and `npm run preview` (preview serves the production CSP/security headers from `vercel.json`).
2. Visit `/guestbook`; without Supabase credentials the page shows an offline notice instead of fake sign-in or sample notes. If the migration was not applied, it shows a temporary-unavailable notice without exposing database or file details.
3. Click **Continue with Google**, complete Google sign-in in the popup, and confirm you return to `/guestbook` signed in with your Google name/avatar.
4. Post a note, reload to confirm persistence, then test edit and delete.
5. Sign in with a second Google account and confirm it cannot edit/delete the first account's note; the database rejects it and the table is not directly writable.
6. Sign in as the owner and confirm hide/unhide works: hidden notes disappear for other visitors and signers, while the owner still sees them with a **Hidden** badge.
7. Confirm no email address or `user_id` appears in guestbook UI/network responses, and no service-role/client-secret value exists in the client bundle.
8. Confirm public pagination: once more than 10 visible notes exist, **Load more notes** appends older notes using the `(created_at, id)` cursor without duplicates.

## Privacy and moderation notes

- Displayed publicly with a note: Google display name, sanitized avatar (if from an allowed Google/GitHub HTTPS host), message, and date. Your email is not stored in the guestbook and is never returned by its RPCs.
- Authors can edit/delete their own notes while visible. Once the owner hides a note, its author no longer sees it; the owner can unhide it or the author can use the contact links to request removal after signing out.
- Notes are rendered as plain text by React; HTML in a note is not interpreted.
