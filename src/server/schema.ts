import { username } from "better-auth/plugins/username";
import type { Pool } from "pg";

// The migration planner and runtime must use the same adapter and plugins.
export function authSchema(database: Pool) {
  return {
    database,
    plugins: [username({ immutableUsername: true })] satisfies [unknown],
    verification: { storeIdentifier: "hashed" as const },
    logger: { disabled: true },
  };
}
