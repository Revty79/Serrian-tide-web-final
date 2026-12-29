import console from "node:console";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import process from "node:process";

const dir = join(homedir(), ".serrian-tide-web-final", "inbox");
await mkdir(dir, { recursive: true, mode: 0o700 });
console.log("Open the newest message in", dir);
if (process.platform === "win32") spawn("explorer.exe", [dir], { stdio: "ignore" }).unref();
