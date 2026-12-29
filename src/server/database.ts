import pg from "pg";

const database = "serrian_tide_dev_rebuild";
const user = "serrian_tide_app";

export function databaseConfig(env: NodeJS.ProcessEnv) {
  const denied = new Error("Expected the dedicated local rebuild database and role.");
  let url: URL;
  try {
    url = new URL(env.DATABASE_URL ?? "");
  } catch {
    throw denied;
  }
  if (env.SERRIAN_ENV !== "local-development" ||
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.pathname !== "/" + database || url.username !== user ||
      !url.password || url.search || url.hash || url.port === "0") throw denied;

  // Pass discrete settings. No driver URL options, DNS or inherited search path.
  return {
    database, user, host: url.hostname === "[::1]" ? "::1" : "127.0.0.1",
    port: Number(url.port || 5432), password: decodeURIComponent(url.password),
    options: "-c search_path=public", ssl: false, connectionTimeoutMillis: 5000,
    application_name: "serrian-tide-rebuild",
  };
}

export function createPool(env: NodeJS.ProcessEnv, readOnly = false) {
  const config = databaseConfig(env);
  const pool = new pg.Pool({
    ...config,
    options: config.options + (readOnly ? " -c default_transaction_read_only=on" : ""),
    async onConnect(client) {
      const { rows: [identity] } = await client.query(`
        SELECT current_database() AS db, current_user AS role, pg_get_userbyid(datdba) AS owner,
          inet_server_addr() IN ('127.0.0.1'::inet, '::1'::inet) AS local,
          current_schema() AS schema
        FROM pg_database WHERE datname = current_database()`);
      if (identity?.db !== database || identity.role !== user || identity.owner !== user ||
          !identity.local || identity.schema !== "public") {
        throw new Error("Refusing unexpected database identity, address, owner or schema.");
      }
    },
  });
  // Never let a driver error with connection details escape an idle pool.
  pool.on("error", () => console.error("Local account database connection interrupted."));
  return pool;
}
