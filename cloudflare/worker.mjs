import { env } from "cloudflare:workers";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { createApp } from "../build/server/app.js";
import { withDatabase } from "../build/server/database.js";

let application;
async function initialize() {
  const app = await createApp();
  await app.init();
  return httpServerHandler(createServer(app.getHttpAdapter().getInstance()));
}

export default {
  async fetch(request) {
    if (!env.ALLOWED_EMAILS) return new Response("Private deployment is being configured", { status: 503 });
    // Access supplies this identity only after it has authenticated the request.
    // The Worker will remain unrouted until its Access policy is configured.
    const email = request.headers.get("Cf-Access-Authenticated-User-Email");
    if (!email || !env.ALLOWED_EMAILS.split(",").includes(email.toLowerCase())) {
      return new Response("Access denied", { status: 403 });
    }
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    return withDatabase(env.DATABASE_URL, async () => {
      application ??= initialize().catch(error => {
        application = undefined;
        throw error;
      });
      const handle = await application;
      const headers = new Headers(request.headers);
      headers.set("x-forwarded-proto", "https");
      return handle.fetch(new Request(request, { headers }));
    });
  },
};
