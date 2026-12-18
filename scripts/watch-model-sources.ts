import { existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inventory, observe, review, snapshot, type Observation } from "./model-source-watch";

const dir = fileURLToPath(new URL("../.pairvu-source-watch/", import.meta.url));
const file = dir + "state.json";
const sources = inventory();
const limit = 3 * 1024 * 1024;

async function readPublic(source: string) {
  const signal = AbortSignal.timeout(12_000);
  let url = new URL(source);
  for (let hop = 0; hop <= 3; hop++) {
    const response = await fetch(url, {
      signal, credentials: "omit", redirect: "manual", referrerPolicy: "no-referrer",
      headers: {Accept: "text/html, application/xhtml+xml, text/plain, text/markdown", "User-Agent": "PairvuSourceReview/1.0 (+https://pairvu.com)"},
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

async function check(state: State) {
  const queue = sources.values();
  async function worker() {
    for (const {url} of queue) {
      const reading = await readPublic(url).catch((error: Error) =>
        error.name === "TypeError" ? new Error("Network, URL or decoding failure") : error);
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
  if (!(action === "review" ? args.length === 3 : (action === "check" || action === "queue") && !args.length)) {
    throw new Error('Use queue, check, or review <version> <applied|noise> "<reason>"');
  }
  const write = action !== "queue";
  if (write) {
    mkdirSync(dir, {recursive: true, mode: 0o700});
    mkdirSync(dir + "lock", {mode: 0o700});
  }
  try {
    const state: State = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    if (action === "check") await check(state);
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
