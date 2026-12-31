import express from "express";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { emptyShop } from "./model.js";
import { createApp, pool, goodPassword } from "./app.js";

async function main() {
  const app = await createApp();
  await pool.query(
    "create table if not exists dm_shop(id int primary key check(id=1),revision int not null default 1,data jsonb not null); create table if not exists dm_account(username text primary key,name text not null,role text not null,permission text not null,hash text not null,version int not null default 1)",
  );
  await pool.query(
    "alter table dm_account add column if not exists recovery_hash text",
  );
  await pool.query(
    "insert into dm_shop(id,data) values(1,$1) on conflict do nothing",
    [emptyShop],
  );
  if (
    !(await pool.query("select 1 from dm_account where role='owner'")).rowCount
  ) {
    const password = process.env.OWNER_PASSWORD;
    if (!goodPassword(password) || password.length < 8)
      throw Error("Set an initial OWNER_PASSWORD of at least 8 characters");
    await pool.query(
      "insert into dm_account(username,name,role,permission,hash) values('DMPACKAGING','Owner','owner','both',$1) on conflict do nothing",
      [await bcrypt.hash(password, 12)],
    );
  }
  app.use(express.static(resolve("dist")));
  await app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
