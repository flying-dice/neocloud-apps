#!/usr/bin/env node
// Develop an app against a remote NeoCloud node: rebuild on every save, redeploy the app into the `dev` namespace,
// and reload every open page of it (a phone's included) when the new revision is live.
//
//   node scripts/dev-remote.mjs [app repo] [--once]  # default: the current directory; --once builds and deploys once
//
// NEOCLOUD_URL        the node's control URL           (default https://vos-dev.beluga-sirius.ts.net:8443)
// NEOCLOUD_DEV_URL    where the namespace is served     (default https://vos-dev.beluga-sirius.ts.net:8444)
// NEOCLOUD_NAMESPACE  the namespace to deploy into      (default dev)
// NEOCLOUD_TOKEN      the node's API token, or put it in ~/.neocloud/token
//
// Needs the `neocloud` CLI: on PATH, or on Windows inside WSL (`wsl -- neocloud`). This file is identical in every
// NeoCloud app: change it in neocloud-app-template, then copy it.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, watch, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

const once = process.argv.includes("--once");
const repo = resolve(process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? ".");
const appDir = join(repo, "app");
const url = process.env.NEOCLOUD_URL ?? "https://vos-dev.beluga-sirius.ts.net:8443";
const devUrl = (process.env.NEOCLOUD_DEV_URL ?? "https://vos-dev.beluga-sirius.ts.net:8444").replace(/\/$/, "");
const namespace = process.env.NEOCLOUD_NAMESPACE ?? "dev";
const tokenFile = join(homedir(), ".neocloud", "token");
const token = process.env.NEOCLOUD_TOKEN ?? (existsSync(tokenFile) ? readFileSync(tokenFile, "utf8").trim() : "");
const windows = process.platform === "win32";

const fail = (message) => {
  console.error(`dev-remote: ${message}`);
  process.exit(1);
};
if (!existsSync(join(appDir, "neocloud.json"))) fail(`${appDir} has no neocloud.json`);
if (!token) fail(`set NEOCLOUD_TOKEN or write the node's API token to ${tokenFile}`);
const app = JSON.parse(readFileSync(join(appDir, "neocloud.json"), "utf8")).app;
if (!app) fail("neocloud.json names no app");

// The page polls its own revision header and reloads when a new revision is live.
const reload = `<script data-neocloud-dev-reload>(() => {
  let seen = null;
  const check = async () => {
    try {
      const answer = await fetch(location.href, { method: "HEAD", cache: "no-store" });
      const revision = answer.headers.get("x-neocloud-revision");
      if (seen && revision && revision !== seen) location.reload();
      seen = revision ?? seen;
    } catch {}
  };
  check();
  setInterval(check, 1500);
})();</script>`;

const stage = join(tmpdir(), "neocloud-dev-remote", app);
const wslPath = (path) => `/mnt/${path[0].toLowerCase()}${path.slice(2).replaceAll("\\", "/")}`;
const cli = (args) => {
  const env = { ...process.env, NEOCLOUD_URL: url, NEOCLOUD_TOKEN: token, NEOCLOUD_NAMESPACE: namespace };
  if (!windows) return spawnSync("neocloud", args, { env, encoding: "utf8" });
  env.WSLENV = [process.env.WSLENV, "NEOCLOUD_URL/u", "NEOCLOUD_TOKEN/u", "NEOCLOUD_NAMESPACE/u"].filter(Boolean).join(":");
  // One command string for a login shell (where ~/.local/bin is on PATH), each argument single-quoted.
  const quoted = args.map((arg) => `'${arg.replaceAll("'", "'\\''")}'`).join(" ");
  return spawnSync("wsl", ["-e", "bash", "-lc", `exec neocloud ${quoted}`], { env, encoding: "utf8" });
};

let deploying = false;
let again = false;
const deploy = () => {
  if (deploying) {
    again = true;
    return;
  }
  deploying = true;
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  cpSync(appDir, stage, { recursive: true });
  const index = join(stage, "public", "index.html");
  if (existsSync(index)) {
    const html = readFileSync(index, "utf8");
    writeFileSync(index, html.includes("</body>") ? html.replace("</body>", `${reload}</body>`) : html + reload);
  }
  const started = Date.now();
  const result = cli(["deploy", windows ? wslPath(stage) : stage, "--grant-declared", "--label", "dev-remote"]);
  const time = new Date().toLocaleTimeString();
  if (result.status === 0) {
    console.log(`${time} ${namespace}~${app} live in ${Date.now() - started} ms  ${devUrl}/apps/${app}/`);
  } else {
    console.error(`${time} deploy failed:\n${(result.stderr || result.stdout || result.error?.message || "").trim()}`);
  }
  deploying = false;
  if (again) {
    again = false;
    setTimeout(deploy, 50);
  }
};

let timer;
const changed = (_, file) => {
  if (file && /(^|[\\/])\./.test(file)) return;
  clearTimeout(timer);
  timer = setTimeout(deploy, 400);
};

// Keep the app's Vite build (app/public/) current; every write to it redeploys.
const vite = existsSync(join(repo, "vite.config.js")) || existsSync(join(repo, "vite.config.ts"));
if (once) {
  if (vite) {
    const built = spawnSync("npx", ["vite", "build", "--mode", "development"], { cwd: repo, stdio: "inherit", shell: windows });
    if (built.status !== 0) process.exit(built.status ?? 1);
  }
  deploy();
  process.exit(0);
}
if (vite) {
  const build = spawn("npx", ["vite", "build", "--watch", "--mode", "development"], { cwd: repo, stdio: "inherit", shell: windows });
  build.on("exit", (code) => process.exit(code ?? 0));
  process.on("SIGINT", () => build.kill());
}
mkdirSync(appDir, { recursive: true });
watch(appDir, { recursive: true }, changed);
console.log(`dev-remote: ${namespace}~${app} → ${url}, watching ${appDir} · Ctrl-C to stop`);
if (!vite) deploy();
