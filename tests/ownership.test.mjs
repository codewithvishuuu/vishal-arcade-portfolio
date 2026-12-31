import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

async function setup(sqlPath) {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (
      id uuid primary key,
      raw_app_meta_data jsonb,
      raw_user_meta_data jsonb
    );
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    grant usage on schema auth to authenticated;
  `);
  await db.exec(read(sqlPath));
  await db.query(
    "insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values ($1, '{}'::jsonb, '{}'::jsonb), ($2, '{}'::jsonb, '{}'::jsonb)",
    [ALICE, BOB],
  );
  return db;
}

async function as(db, user, sql, params = []) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
  return db.query(sql, params);
}

async function denied(db, user, sql, params, pattern) {
  await assert.rejects(
    as(db, user, sql, params),
    (error) => {
      assert.equal(error.code, "42501");
      assert.match(error.message, pattern);
      return true;
    },
  );
}

for (const file of ["supabase/schema.sql", "supabase/migrations/20261225_guestbook_hardening.sql"]) {
  test(`guestbook ownership returns 403-equivalent errors for two users (${file})`, async () => {
    const db = await setup(file);
    try {
      const posted = await as(db, ALICE, "select * from public.guestbook_post($1)", ["Alice note"]);
      const id = posted.rows[0].id;

      await denied(db, BOB, "select * from public.guestbook_update($1, $2)", [id, "Bob edit"], /You can only change your own note\./);
      await denied(db, BOB, "select public.guestbook_delete($1)", [id], /That note no longer exists or cannot be removed\./);
      await denied(db, BOB, "select * from public.guestbook_moderate($1, $2)", [id, true], /Only the owner can moderate notes\./);

      const stored = await db.query("select user_id, message from public.guestbook_messages where id = $1", [id]);
      assert.equal(stored.rows.length, 1);
      assert.equal(stored.rows[0].user_id, ALICE);
      assert.equal(stored.rows[0].message, "Alice note");

      const updated = await as(db, ALICE, "select * from public.guestbook_update($1, $2)", [id, "Alice edited"]);
      assert.equal(updated.rows[0].message, "Alice edited");
      const deleted = await as(db, ALICE, "select public.guestbook_delete($1)", [id]);
      assert.equal(deleted.rows[0].guestbook_delete, true);
    } finally {
      await db.close();
    }
  });
}

test("guestbook client maps server ownership denials to 403", () => {
  const source = read("frontend/src/lib/guestbook.js");
  assert.match(source, /"That note no longer exists or cannot be removed\."/);
  assert.match(source, /error\?\.code === "42501"\) return new GuestbookError\([^)]*403\)/);
});
