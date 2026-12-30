import "reflect-metadata";
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Module,
  Post,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import express, { type Request } from "express";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { resolve } from "node:path";
import { emptyShop, merge, validate, visible, type User } from "./model.js";
import { executeCommand } from "./commands.js";

declare module "express-session" {
  interface SessionData {
    user?: string;
    version?: number;
  }
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const production = process.env.NODE_ENV === "production";
function goodPassword(p: unknown): p is string {
  return typeof p === "string" && p.length >= 4 && Buffer.byteLength(p) <= 72;
}
async function principal(req: Request): Promise<User> {
  const { rows } = await pool.query(
    "select username,name,role,permission,version from dm_account where username=$1",
    [req.session.user],
  );
  if (!rows[0] || rows[0].version !== req.session.version)
    throw new UnauthorizedException();
  const { version, ...user } = rows[0];
  return user;
}
@Controller("api/v1")
class Api {
  @Post("login") @HttpCode(200) async login(
    @Req() req: Request,
    @Body() body: any,
  ) {
    const { rows } = await pool.query(
      "select * from dm_account where username=$1",
      [String(body.username)],
    );
    if (
      typeof body.password !== "string" ||
      !rows[0] ||
      !(await bcrypt.compare(body.password, rows[0].hash))
    )
      throw new UnauthorizedException("Incorrect username or password");
    await new Promise<void>((ok, no) =>
      req.session.regenerate((e) => (e ? no(e) : ok())),
    );
    req.session.user = rows[0].username;
    req.session.version = rows[0].version;
    return { ok: true };
  }
  @Post("logout") async logout(@Req() req: Request) {
    await new Promise<void>((ok, no) =>
      req.session.destroy((e) => (e ? no(e) : ok())),
    );
    return { ok: true };
  }
  @Get("shop") async read(@Req() req: Request) {
    const user = await principal(req);
    const {
      rows: [r],
    } = await pool.query("select revision,data from dm_shop where id=1");
    return { user, revision: r.revision, data: visible(r.data, user) };
  }
  @Get("revision") async revision(@Req() req: Request) {
    await principal(req);
    return (await pool.query("select revision from dm_shop where id=1"))
      .rows[0];
  }
  @Post("recovery-pin") async recoveryPin(@Req() req: Request, @Body() b: any) {
    const user = await principal(req);
    if (user.role !== "owner") throw new ForbiddenException();
    if (typeof b.pin !== "string" || !/^\d{6}$/.test(b.pin))
      throw new BadRequestException("Enter a six digit PIN");
    await pool.query(
      "update dm_account set recovery_hash=$1 where username=$2",
      [await bcrypt.hash(b.pin, 12), user.username],
    );
    return { ok: true };
  }
  @Post("recover") async recover(@Body() b: any) {
    const {
      rows: [owner],
    } = await pool.query(
      "select username,recovery_hash from dm_account where role='owner'",
    );
    if (
      typeof b.pin !== "string" ||
      !owner?.recovery_hash ||
      !goodPassword(b.password) ||
      !(await bcrypt.compare(b.pin, owner.recovery_hash))
    )
      throw new BadRequestException("Check the recovery PIN and new password");
    const result = await pool.query(
      "update dm_account set hash=$1,version=version+1 where username=$2 and recovery_hash=$3",
      [await bcrypt.hash(b.password, 12), owner.username, owner.recovery_hash],
    );
    if (!result.rowCount) throw new ConflictException();
    return { ok: true };
  }
  @Post("password") async password(@Req() req: Request, @Body() b: any) {
    const user = await principal(req);
    const {
      rows: [account],
    } = await pool.query("select hash from dm_account where username=$1", [
      user.username,
    ]);
    if (
      !goodPassword(b.password) ||
      typeof b.old !== "string" ||
      !(await bcrypt.compare(b.old, account.hash))
    )
      throw new BadRequestException("Check current and new passwords");
    const { rows } = await pool.query(
      "update dm_account set hash=$1,version=version+1 where username=$2 and hash=$3 returning version",
      [await bcrypt.hash(b.password, 12), user.username, account.hash],
    );
    if (!rows.length) throw new ConflictException();
    req.session.version = rows[0].version;
    return { ok: true };
  }
  @Post("commands") async command(@Req() req: Request, @Body() b: any) {
    return this.write(req, {revision:b.revision, command:{type:b.type,payload:b.payload}});
  }
  @Post("shop") async write(@Req() req: Request, @Body() b: any) {
    const user = await principal(req);
    const next = b.command ? null : validate(b.data);
    const client = await pool.connect();
    try {
      await client.query("begin");
      const {
        rows: [current],
      } = await client.query("select * from dm_shop where id=1 for update");
      const account = await client.query(
        "select version from dm_account where username=$1 and version=$2 for share",
        [user.username, req.session.version],
      );
      if (!account.rowCount) throw new UnauthorizedException();
      if (current.revision !== b.revision)
        throw new ConflictException(
          "Another device saved changes. Reload and repeat this edit.",
        );
      const previous = { ...structuredClone(emptyShop), ...current.data };
      const operation = b.command ? executeCommand(previous, user, b.command.type, b.command.payload) : null;
      const data = operation ? operation.data : merge(previous, next!, user);
      if (user.role === "owner") {
        const names = new Set<string>();
        for (const e of data.employees) {
          if (
            typeof e.username !== "string" ||
            !e.username ||
            /[<>"']/.test(e.username) ||
            e.username === user.username ||
            names.has(e.username) ||
            !["both", "sales", "stock"].includes(e.permission)
          )
            throw new BadRequestException("Invalid employee");
          names.add(e.username);
          const {
            rows: [prior],
          } = await client.query(
            "select username,name,permission from dm_account where username=$1",
            [e.username],
          );
          if (!prior && !e.password && !b.restore)
            throw new BadRequestException("Set employee password");
          if (e.password || !prior) {
            if (e.password && !goodPassword(e.password))
              throw new BadRequestException("Invalid employee password");
            const hash = e.password
              ? await bcrypt.hash(e.password, 12)
              : "disabled";
            await client.query(
              "insert into dm_account(username,name,role,permission,hash) values($1,$2,'employee',$3,$4) on conflict(username) do update set name=$2,permission=$3,hash=$4,version=dm_account.version+1",
              [e.username, e.name, e.permission, hash],
            );
          } else if (
            prior.name !== e.name ||
            prior.permission !== e.permission
          ) {
            await client.query(
              "update dm_account set name=$1,permission=$2,version=version+1 where username=$3",
              [e.name, e.permission, e.username],
            );
          }
        }
        await client.query(
          "delete from dm_account where role='employee' and not(username=any($1::text[]))",
          [[...names]],
        );
        data.employees = data.employees.map(
          ({ name, username, permission }) => ({
            name,
            username,
            permission,
            role: "employee",
          }),
        );
      }
      delete (data as any).owner;
      const {
        rows: [saved],
      } = await client.query(
        "update dm_shop set data=$1,revision=revision+1 where id=1 returning revision",
        [JSON.stringify(data)],
      );
      await client.query("commit");
      return { revision: saved.revision, data: visible(data, user), result: operation?.result };
    } catch (err) {
      await client.query("rollback");
      throw err;
    } finally {
      client.release();
    }
  }
}
@Module({ controllers: [Api] })
class AppModule {}
async function main() {
  if (
    !process.env.DATABASE_URL ||
    (process.env.SESSION_SECRET || "").length < 32
  )
    throw Error("Configure DATABASE_URL and SESSION_SECRET");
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
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const http = app.getHttpAdapter().getInstance();
  if (process.env.TRUST_PROXY === "1") http.set("trust proxy", 1);
  http.disable("x-powered-by");
  http.use(
    "/api",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      res.set("Cache-Control", "no-store");
      if (req.method === "POST" && req.get("X-DM-Request") !== "1")
        return res.sendStatus(403);
      next();
    },
  );
  http.use("/api/v1/login", rateLimit({ windowMs: 60000, limit: 20 }));
  http.use("/api/v1/recover", rateLimit({ windowMs: 3600000, limit: 5 }));
  http.use(
    "/api",
    express.json({ limit: "24mb" }),
    session({
      secret: process.env.SESSION_SECRET!,
      name: "dm.sid",
      resave: false,
      saveUninitialized: false,
      store: new (pgSession(session))({
        pool,
        tableName: "dm_session",
        createTableIfMissing: true,
      }),
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: production,
        maxAge: 12 * 3600000,
      },
    }),
  );
  http.use(express.static(resolve("dist")));
  await app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
