import bcrypt from "bcryptjs";
import type { Pool } from "pg";

export function passwords(database: Pool) {
  return {
    async compare(password: string, hash: string): Promise<boolean> {
      if (process.env.DB_PASSWORD_HASHING !== "1") return bcrypt.compare(password, hash);
      if (password.includes("\0") || Buffer.byteLength(password) > 72) return false;
      if (!/^\$2[ab]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash)) return false;
      const normalized = hash.replace(/^\$2b\$/, "$2a$");
      const result = await database.query(
        "select crypt($1, $2) = $2 as matches",
        [password, normalized],
      );
      return result.rows[0].matches === true;
    },
    async hash(password: string, cost: number): Promise<string> {
      if (process.env.DB_PASSWORD_HASHING !== "1") return bcrypt.hash(password, cost);
      if (password.includes("\0") || Buffer.byteLength(password) > 72) {
        throw new Error("Password must contain at most 72 UTF-8 bytes and no null characters");
      }
      const result = await database.query(
        "select crypt($1, gen_salt('bf', $2)) as hash",
        [password, cost],
      );
      return result.rows[0].hash;
    },
  };
}
