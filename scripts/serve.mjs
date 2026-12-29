import { spawn } from "node:child_process";
import { log } from "node:console";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import process from "node:process";

const mode = process.argv[2];
const host = "127.0.0.1";
const preferred = Number(process.env.PORT || (mode === "dev" ? 3100 : 3101));

function available(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE" || error.code === "EACCES") resolve(false);
      else reject(error);
    });
    probe.listen(port, host, () => probe.close(() => resolve(true)));
  });
}

// Next holds one dev lock per workspace. Never remove it or stop its owner.
async function runningDevPort() {
  try {
    const { pid, port, hostname } = JSON.parse(await readFile(".next/dev/lock", "utf8"));
    if (hostname !== host || !Number.isInteger(pid) || pid <= 0 || !Number.isInteger(port)) return;
    process.kill(pid, 0); // Existence check only. No signal is sent.
    if (!(await available(port))) return port;
  } catch {
    // Missing, stale or unreadable lock. Let Next validate it at startup.
  }
}

const running = mode === "dev" && await runningDevPort();
if (running) {
  log(`Serrian Tide is already running at http://${host}:${running}`);
} else {
  // Port zero asks the OS to bind a free port. Next prints the actual URL.
  const port = await available(preferred) ? preferred : 0;
  if (!port) log(`Port ${preferred} is busy. Choosing a free local port.`);
  const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [next, mode, "--hostname", host, "--port", String(port)], {
    stdio: "inherit",
  });
  child.on("exit", (code) => { process.exitCode = code ?? 1; });
}
