import assert from "node:assert/strict";
import { spawn } from "node:child_process";

assert.equal(
  new URL(process.env.DATABASE_URL).pathname,
  "/dm_packaging_qa",
  "Use a separate dm_packaging_qa test database",
);
const port = Number(process.env.PORT || 3011),
  url = "http://127.0.0.1:" + port;
const args = process.argv.slice(2);
let api;
async function isReady() {
  try {
    return (await fetch(url + "/api/v1/shop")).status === 401;
  } catch {
    return false;
  }
}
try {
  if (!(await isReady())) {
    api = spawn(process.execPath, ["build/server/main.js"], {
      env: { ...process.env, HOST: "127.0.0.1" },
      stdio: ["ignore", "ignore", "inherit"],
      windowsHide: true,
    });
    for (let i = 0; i < 80 && !(await isReady()); i++)
      await new Promise((r) => setTimeout(r, 250));
    assert.ok(
      await isReady(),
      "The QA API did not start; check PostgreSQL and .local/qa.env",
    );
  }
  const matrixOnly = args.includes("--responsive");
  const test = spawn(process.execPath, [matrixOnly ? "tests/responsive.mjs" : "tests/regression.mjs", ...args.filter(a=>a!=="--responsive")], {
    env: { ...process.env, TEST_URL: url },
    stdio: "inherit",
    windowsHide: true,
  });
  const code = await new Promise((resolve) => test.once("exit", resolve));
  process.exitCode = code ?? 1;
  if (code === 0 && !matrixOnly) {
    const ui = spawn(process.execPath, ["tests/ui.mjs"], {
      env: { ...process.env, TEST_URL: url }, stdio: "inherit", windowsHide: true,
    });
    process.exitCode = (await new Promise(resolve => ui.once("exit", resolve))) ?? 1;
  }
} finally {
  api?.kill();
}
