import serverless from "serverless-http";
import { createApp } from "../../build/server/app.js";

async function initialize() {
  const app = await createApp();
  await app.init();
  return serverless(app.getHttpAdapter().getInstance());
}

let handlerPromise;
export default async function api(request, context) {
  handlerPromise ??= initialize().catch(error => {
    handlerPromise = undefined;
    throw error;
  });
  const handle = await handlerPromise;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/\.netlify\/functions\/api(?=\/)/, "/api");
  const result = await handle({
    httpMethod: request.method,
    path,
    headers: Object.fromEntries(request.headers),
    body: request.body ? await request.text() : undefined,
    requestContext: { identity: { sourceIp: context.ip } },
  }, context);
  const headers = new Headers(result.headers);
  for (const [name, values] of Object.entries(result.multiValueHeaders ?? {})) {
    for (const value of values) headers.append(name, value);
  }
  return new Response(result.body, { status: result.statusCode, headers });
}
