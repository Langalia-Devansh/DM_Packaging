import serverless from "serverless-http";
import { createApp } from "../../build/server/app.js";

async function initialize() {
  const app = await createApp();
  await app.init();
  return serverless(app.getHttpAdapter().getInstance());
}

let handlerPromise;
export async function handler(event, context) {
  handlerPromise ??= initialize().catch(error => {
    handlerPromise = undefined;
    throw error;
  });
  const handle = await handlerPromise;
  event.path = event.path.replace(/^\/\.netlify\/functions\/api(?=\/)/, "/api");
  return handle(event, context);
}
