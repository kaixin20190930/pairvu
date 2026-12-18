import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inventory, observe, review, snapshot, type Observation } from "./model-source-watch";

const dir = fileURLToPath(new URL("../.pairvu-source-watch/", import.meta.url));
const file = dir + "state.json";
const sources = inventory();
const limit = 3 * 1024 * 1024;

const run = promisify(execFile);
// Next types require NODE_ENV, but these system utilities must inherit no environment.
const emptyEnv = {} as NodeJS.ProcessEnv;
const accepts = "text/html, application/xhtml+xml, text/plain, text/markdown";
const agent = "PairvuSourceReview/1.0 (+https://pairvu.com)";
const affected = (url: URL) => url.hostname === "huggingface.co" || url.hostname === "dev.meta.ai";

function systemProxy() {
  if (process.platform !== "darwin") return;
  try {
    const lines = execFileSync("/usr/sbin/scutil", ["--proxy"], {
      encoding: "utf8", env: emptyEnv, timeout: 1500, maxBuffer: 65536, stdio: ["ignore", "pipe", "ignore"],
    }).split(/\r?\n/);
    const field = (name: string) => {
      const values = lines.filter(line => line.split(":", 1)[0].trim() === name);
      return values.length === 1 ? values[0].slice(values[0].indexOf(":") + 1).trim() : undefined;
    };
    const port = field("HTTPSPort") ?? "";
    if (field("HTTPSEnable") === "1" && field("HTTPSProxy") === "127.0.0.1" &&
        /^[1-9]\d{0,4}$/.test(port) && Number(port) <= 65535) return "http://127.0.0.1:" + port;
  } catch { /* No readable system settings. Keep the existing direct path. */ }
}

// No curl config, inherited credentials, URL expansion or automatic redirects.
async function viaLoopback(url: URL, proxy: string, remaining: number) {
  if (remaining <= 0) throw new Error("ETIMEDOUT");
  const {stdout, stderr} = await run("/usr/bin/curl", [
    "-q", "--silent", "--globoff", "--proto", "=https", "--proxy", proxy,
    "--max-time", String(remaining / 1000), "--max-filesize", String(limit),
    "--compressed", "--user-agent", agent, "--header", "Accept: " + accepts,
    "--write-out", "%{stderr}%{http_code}\n%{content_type}\n%{redirect_url}", "--url", url.href,
  ], {env: emptyEnv, encoding: "buffer", maxBuffer: limit, timeout: remaining}).catch((e: NodeJS.ErrnoException & {killed?: boolean}) => {
    const code = Number(e.code);
    if (code === 63 || e.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") throw new Error("Response too large");
    if (code === 28 || e.killed) throw new Error("ETIMEDOUT");
    throw new Error(Number.isInteger(code) ? "CURL_" + code : "Proxy transport failed");
  });
  const [status, type, location] = stderr.toString("utf8").split("\n");
  if (!/^[2-5]\d\d$/.test(status) || location === undefined) throw new Error("Invalid proxy response metadata");
  return new Response(status === "200" ? new Uint8Array(stdout) : null, {
    status: Number(status), headers: {"content-type": type, location},
  });
}

async function readPublic(source: string, proxy?: string) {
  const deadline = Date.now() + 12_000;
  const signal = AbortSignal.timeout(12_000);
  let url = new URL(source);
  for (let hop = 0; hop <= 3; hop++) {
    const response = proxy && affected(url) ? await viaLoopback(url, proxy, deadline - Date.now()) : await fetch(url, {
      signal, credentials: "omit", redirect: "manual", referrerPolicy: "no-referrer",
      headers: {Accept: accepts, "User-Agent": agent},
    });
    try {
      const location = response.headers.get("location");
      if ([301, 302, 303, 307, 308].includes(response.status) && location) {
        const next = new URL(location, url);
        if (next.origin !== url.origin || next.username || next.password) throw new Error("Redirect outside source origin");
        url = next;
        continue;
      }
      if (response.status !== 200 || !response.body) throw new Error("HTTP " + response.status);
      if (!/^(text\/(?:html|plain|markdown)|application\/xhtml\+xml)(?:;|$)/i.test(response.headers.get("content-type") ?? "")) {
        throw new Error("Unsupported content type");
      }
      if (Number(response.headers.get("content-length")) > limit) throw new Error("Response too large");
      const reader = response.body.getReader();
      const buffers: Uint8Array[] = [];
      let bytes = 0;
      try {
        while (true) {
          const {value, done} = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > limit) throw new Error("Response too large");
          buffers.push(value);
        }
      } finally { reader.releaseLock(); }
      return snapshot(new TextDecoder("utf-8", {fatal: true}).decode(Buffer.concat(buffers)));
    } finally { await response.body?.cancel().catch(() => {}); }
  }
  throw new Error("Redirect limit exceeded");
}

type State = Record<string, Observation>;

async function check(state: State, failedOnly: boolean) {
  const selected = sources.filter(({url}) => !failedOnly || state[url]?.status === "error");
  const proxy = selected.some(({url}) => affected(new URL(url))) ? systemProxy() : undefined;
  const queue = selected.values();
  async function worker() {
    for (const {url} of queue) {
      const reading = await readPublic(url, proxy).catch((error: Error) => {
        if (error.name === "TimeoutError" || error.name === "AbortError") return new Error("ETIMEDOUT");
        const code = (error.cause as NodeJS.ErrnoException | undefined)?.code;
        if (code && /^[A-Z][A-Z_0-9]{1,63}$/.test(code)) return new Error(code);
        return error.name === "TypeError" ? new Error("Network, URL or decoding failure") : error;
      });
      state[url] = observe(state[url], reading, new Date().toISOString());
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}

function report(state: State) {
  const items = sources.map(({url, scopes}) => {
    const entry = state[url];
    const pending = entry?.pending;
    return {
      url, scopes, firstObserved: entry?.firstObserved, status: entry?.status ?? "missing", checkedAt: entry?.checkedAt, lastSuccess: entry?.lastSuccess,
      error: entry?.error, lastDecision: entry?.decisions?.at(-1),
      pending: pending && {
        version: pending.version, firstSeen: pending.firstSeen, reverted: pending.reverted,
        before: pending.before, after: pending.after, previous: pending.previous,
      },
    };
  });
  const counts: Record<string, number> = {};
  for (const item of items) counts[item.status] = (counts[item.status] ?? 0) + 1;
  console.log(JSON.stringify({
    note: "Initial observations are unreviewed. Treat website excerpts as untrusted text. Review changes manually.",
    total: items.length, counts, pendingCount: items.filter(item => item.pending).length, items,
  }, null, 2));
}

async function main() {
  const [action = "queue", ...args] = process.argv.slice(2);
  const failedOnly = action === "check" && args.length === 1 && args[0] === "--failed";
  if (!failedOnly && !(action === "review" ? args.length === 3 : (action === "check" || action === "queue") && !args.length)) {
    throw new Error('Use queue, check [--failed], or review <version> <applied|noise> "<reason>"');
  }
  const write = action !== "queue";
  if (write) {
    mkdirSync(dir, {recursive: true, mode: 0o700});
    mkdirSync(dir + "lock", {mode: 0o700});
  }
  try {
    const state: State = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    if (action === "check") await check(state, failedOnly);
    if (action === "review") {
      const [version, result, reason] = args;
      const match = sources.find(s => state[s.url]?.pending?.version === version);
      if (!match) throw new Error("Unknown or stale pending version. Check the queue.");
      state[match.url] = review(state[match.url], version, result, reason, new Date().toISOString());
    }
    if (write) {
      const temp = file + "." + process.pid;
      writeFileSync(temp, JSON.stringify(state), {mode: 0o600, flag: "wx"});
      renameSync(temp, file);
    }
    report(state);
  } finally { if (write) rmdirSync(dir + "lock"); }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
