import { AsyncLocalStorage } from "node:async_hooks";
import { Pool } from "pg";

const requests = new AsyncLocalStorage<Pool>();
const standalone = new Pool({ connectionString: process.env.DATABASE_URL });
export const pool = new Proxy(standalone, {
  get(target, property) {
    const database = requests.getStore() ?? target;
    const value = Reflect.get(database, property);
    return typeof value === "function" ? value.bind(database) : value;
  },
});

export async function withDatabase<T>(connectionString: string, run: () => Promise<T>) {
  const database = new Pool({ connectionString, max: 2 });
  try {
    return await requests.run(database, run);
  } finally {
    await database.end();
  }
}
