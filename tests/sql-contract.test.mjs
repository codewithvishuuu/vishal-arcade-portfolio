import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261225_guestbook_hardening.sql", import.meta.url), "utf8");

test("migration and full schema stay in sync", () => {
  const start = text => text.slice(text.indexOf("begin;"));
  assert.equal(start(migration), start(schema), "migration contains the same idempotent SQL as schema.sql");
  assert.match(migration, /^-- Guestbook hardening migration \(existing Supabase projects\)/);
  assert.match(migration, /^begin;$/m);
  assert.match(migration, /^commit;$/m);
  assert.match(migration, /^notify pgrst, 'reload schema';$/m);
});

test("guestbook tables force RLS and expose no direct privileges", () => {
  for (const table of ["guestbook_messages", "guestbook_write_events"]) {
    assert.match(schema, new RegExp(`alter table public\\.${table} enable row level security;`));
    assert.match(schema, new RegExp(`alter table public\\.${table} force row level security;`));
    assert.match(schema, new RegExp(`revoke all on table public\\.${table} from public, anon, authenticated;`));
  }
  assert.match(schema, /revoke all on sequence public\.guestbook_write_events_id_seq from public, anon, authenticated;/);
  assert.doesNotMatch(schema, /grant [^;]* on (?:table|all tables in schema) public\.guestbook_(?:messages|write_events)[^;]* to (?:public|anon|authenticated)/i);
  assert.match(schema, /create policy guestbook_service_owner\s+on public\.guestbook_messages for all to postgres/);
  assert.match(schema, /create policy guestbook_write_events_service_owner\s+on public\.guestbook_write_events for all to postgres/);
  assert.doesNotMatch(schema, /create policy[^;]+\bto (?:anon|authenticated)\b/i);
  assert.match(schema, /add column if not exists hidden_at timestamptz;/);
});

test("guestbook functions are security definer with locked-down search paths and explicit grants", () => {
  for (const fn of [
    "guestbook_safe_avatar", "guestbook_is_owner", "guestbook_check_rate",
    "guestbook_projection", "guestbook_sync_author", "guestbook_list", "guestbook_signers",
    "guestbook_post", "guestbook_update", "guestbook_delete", "guestbook_moderate",
  ]) {
    assert.match(schema, new RegExp(`create or replace function public\\.${fn}\\(`), `${fn} defined`);
  }
  const securityDefiner = schema.match(/security definer/g) || [];
  assert.ok(securityDefiner.length >= 10, "write/helper functions run as security definer");
  const lockedPaths = schema.match(/set search_path = ''/g) || [];
  assert.ok(lockedPaths.length >= 11, "every function pins an empty search_path");

  for (const helper of ["guestbook_safe_avatar(text)", "guestbook_is_owner()", "guestbook_check_rate(text, integer, integer, text)", "guestbook_projection(uuid)", "guestbook_sync_author()"]) {
    assert.match(schema, new RegExp(`revoke all on function public\\.${helper.replace(/[()]/g, "\\$&")} from public, anon, authenticated;`), `${helper} revoked`);
  }
  assert.match(schema, /revoke all on function public\.guestbook_list\(integer, timestamptz, uuid\) from public, anon, authenticated;\s*grant execute on function public\.guestbook_list\(integer, timestamptz, uuid\) to anon, authenticated;/);
  assert.match(schema, /revoke all on function public\.guestbook_signers\(\) from public, anon, authenticated;\s*grant execute on function public\.guestbook_signers\(\) to anon, authenticated;/);
  for (const signature of ["guestbook_post(text)", "guestbook_update(uuid, text)", "guestbook_delete(uuid)", "guestbook_moderate(uuid, boolean)"]) {
    const escaped = signature.replace(/[()]/g, "\\$&");
    assert.match(schema, new RegExp(`revoke all on function public\\.${escaped} from public, anon, authenticated;\\s*grant execute on function public\\.${escaped} to authenticated;`), `${signature} granted to authenticated only`);
  }
  assert.doesNotMatch(schema, /grant execute on function public\.guestbook_(?:post|update|delete|moderate)[^;]* to (?:anon|public)/i);
});

test("guestbook RPC returns and writes preserve privacy, ownership, timestamps and rate limits", () => {
  const projection = schema.slice(schema.indexOf("create or replace function public.guestbook_projection"), schema.indexOf("create or replace function public.guestbook_list"));
  assert.doesNotMatch(projection, /^\s*user_id\s/m, "projection has no user_id column");
  assert.match(projection, /m\.hidden_at is null or c\.owner/);
  assert.match(projection, /coalesce\(m\.user_id = c\.uid, false\) as mine/);
  assert.match(projection, /public\.guestbook_safe_avatar\(m\.author_avatar\)/);

  const list = schema.slice(schema.indexOf("create or replace function public.guestbook_list"), schema.indexOf("create or replace function public.guestbook_signers"));
  assert.doesNotMatch(list, /user_id\s+uuid/);
  assert.match(list, /order by m\.created_at desc, m\.id desc/);
  assert.match(list, /limit greatest\(1, least\(coalesce\(p_limit, 10\), 50\)\)/);
  assert.match(list, /\(m\.created_at, m\.id\) < \(p_before_created_at, p_before_id\)/);

  assert.match(schema, /p_url ~\* '\^https:\/\/\(\[a-z0-9\]/);
  assert.match(schema, /char_length\(p_url\) <= 1000/);
  assert.match(schema, /\(googleusercontent\|githubusercontent\)\\\.com/);

  assert.match(schema, /new\.user_id := old\.user_id;\s*new\.created_at := old\.created_at;/);
  assert.match(schema, /new\.id := old\.id;/);
  assert.match(schema, /refresh_author := old\.user_id = v_uid;/);
  assert.match(schema, /raw_app_meta_data ->> 'role', ''\) = 'owner'/);
  assert.match(schema, /pg_advisory_xact_lock/);
  assert.match(schema, /delete from public\.guestbook_write_events\s+where user_id = v_uid and created_at < now\(\) - interval '1 day';/);
  assert.match(schema, /guestbook_check_rate\('insert', 5, 60,/);
  assert.match(schema, /guestbook_check_rate\('update', 10, 60,/);
  assert.match(schema, /guestbook_check_rate\('delete', 10, 60,/);
  assert.match(schema, /guestbook_check_rate\('moderate', 120, 60,/);
  assert.match(schema, /create trigger guestbook_sync_author\s+before insert or update on public\.guestbook_messages/);
});
