import assert from "node:assert/strict";
import { test } from "node:test";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { passwords } from "../build/server/passwords.js";

test("pgcrypto preserves bcrypt compatibility and rejects invalid input", async () => {
  assert.equal(new URL(process.env.DATABASE_URL).pathname, "/dm_packaging_qa");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  process.env.DB_PASSWORD_HASHING = "1";
  try {
    await pool.query("create extension if not exists pgcrypto");
    const auth = passwords(pool);
    for (const text of ["example", "નમસ્તે", "a".repeat(72)]) {
      const legacy = await bcrypt.hash(text, 5);
      assert.equal(await auth.compare(text, legacy), true);
      assert.equal(await auth.compare("wrong", legacy), false);
      const fresh = await auth.hash(text, 5);
      assert.equal(await bcrypt.compare(text, fresh), true);
      assert.equal(await auth.compare(text, fresh), true);
    }
    assert.equal(await auth.compare("a", "disabled"), false);
    assert.equal(await auth.compare("a".repeat(73), await auth.hash("a", 5)), false);
    await assert.rejects(auth.hash("bad\0password", 5));
  } finally {
    delete process.env.DB_PASSWORD_HASHING;
    await pool.end();
  }
});
