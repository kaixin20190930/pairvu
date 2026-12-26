import { createHash, randomUUID } from "node:crypto";
import { gemini4Sources, models, type Source } from "../lib/models/catalog";
import { efficientChangelog } from "../lib/models/efficient-models";
import { flashSourceScopes, searchSources } from "../lib/models/december-flash-intake";
import { claudeAdaScopes } from "../lib/models/claude-ada";
import { prioritySourceScopes } from "../lib/models/december-priority-intake";

const hosts = new Set([
  "aistudio.google.com", "blog.google", "docs.cloud.google.com", "developer.nvidia.com",
  "deepinfra.com", "huggingface.co", "developers.openai.com", "docs.aws.amazon.com",
  "api-docs.deepseek.com", "www.deepseek.com", "platform.claude.com", "www.anthropic.com",
  "microsoft.ai", "docs.github.com", "dev.meta.ai", "research.meta.ai", "docs.z.ai", "z.ai", "platform.kimi.ai",
  "platform.minimax.io", "www.minimax.io", "help.aliyun.com", "qwenlm.github.io",
  "www.kimi.com", "platform.kimi.com", "hunyuan.tencent.com",
  "openai.com", "deploymentsafety.openai.com",
  "mistral.ai", "docs.mistral.ai", "www.primeintellect.ai", "openrouter.ai",
]);

// Only checked-in sources can enter the network queue. Never discover links from a response.
export function inventory() {
  const sources = new Map<string, Set<string>>();
  for (const model of models) {
    const {service, weights, notice} = model.reviews;
    const channel = model.pricing[0].channel;
    function add(source?: Source, scope = channel) {
      if (!source) return;
      const url = new URL(source.url);
      if (url.protocol !== "https:" || !hosts.has(url.hostname) || url.username || url.password || url.port || url.search) {
        throw new Error("Unapproved source for " + model.id);
      }
      url.hash = "";
      const key = url.href.replace(/\/$/, "");
      if (!sources.has(key)) sources.set(key, new Set());
      sources.get(key)!.add(model.id + " · " + scope);
    }
    add(service?.source, model.restrictedAccess ? "Voyager partner access" : channel);
    add(weights?.source, "Weights");
    add(notice?.source);
    if (model.developer.id === "deepseek") for (const source of Object.values(searchSources)) add(source, "Standalone Search API");
    const explicit = flashSourceScopes[model.id] ?? prioritySourceScopes[model.id];
    for (const { source, scope } of claudeAdaScopes[model.id] ?? []) add(source, scope);
    if (explicit) {
      for (const { source, scope } of explicit) add(source, scope);
    } else if (!model.restrictedAccess) {
      add(model.sources[0]);
      add(model.statusSource);
    }
    for (const quote of model.pricing) add(quote.source, quote.channel === "Self-hosted" ? "Weights" : quote.channel);
    for (const artifact of model.artifacts ?? []) add(artifact.source, "Weights");
    if (model.provider === "OpenAI" && !model.restrictedAccess) {
      add(efficientChangelog);
      add(models.find(m => m.id === "gpt-5-2")?.statusSource);
    }
    if (channel === "Gemini Developer API") add(gemini4Sources.routing);
    if (model.id === "gemini-4-argon") add(gemini4Sources.cloud, "Google Cloud");
  }
  return [...sources].map(([url, scopes]) => ({url, scopes: [...scopes]}));
}

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const signal = /[$¥]|price|pricing|token|retire|availability|deprecat|discontinu|launch|release|preview|licen[sc]e|context|model|version|input|output|cache|vision|alias|weights|gpt-|claude|gemini|qwen|deepseek|停用|下线|价格|发布|模型|版本/i;
const chrome = /^(?:last updated|edit this page|was this (?:page|article)|copy page|on this page|sign (?:up|in)|cookie settings|skip to content|all rights reserved|©|feedback$)/i;
const blocked = /(?:just a moment\W|checking your browser|verify (?:you are|you're) (?:a )?human|(?:enable|requires?) javascript|access denied|request blocked|captcha challenge|security check|page not found|404 not found|are you a robot|authentication required|temporarily unavailable|sign in to continue|403 forbidden|unusual traffic)/i;

// Keep text in the main document when present. Do not execute markup or persist HTML.
export function snapshot(body: string) {
  const start = body.search(/<main\b/i);
  const end = body.search(/<\/main>/i);
  const main = start >= 0 && end > start ? body.slice(start, end) : body;
  let skip = "";
  const parts: string[] = [];
  for (const [, tag, text] of main.matchAll(/<([^<>]*)>|([^<]+)/g)) {
    if (text) {
      if (!skip) parts.push(text);
      continue;
    }
    const name = tag.split(/[\s/]/, 1)[0].toLowerCase();
    if (skip) {
      if (tag.toLowerCase().trim() === "/" + skip) skip = "";
    } else if (/^(head|script|style|template|svg|noscript|iframe|nav|header|footer|aside|form|button)$/.test(name)) {
      if (!tag.endsWith("/")) skip = name;
    } else if (/^\/?(p|h[1-6]|li|div|tr|br|section|article|pre)\b/i.test(tag)) parts.push("\n");
    else if (/^\/?t[hd]\b/i.test(tag)) parts.push(" ");
  }
  const lines = parts.join("").replace(/&(?:nbsp|#160);/gi, " ").replace(/&amp;/gi, "&")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .split(/\n+/).map(s => s.trim().replace(/\s+/g, " ")).filter(s => s && !chrome.test(s));
  const content = lines.join("\n");
  if (content.length < 120 || blocked.test(content.slice(0, 550)) || !signal.test(content)) {
    throw new Error("Blocked, empty or unrecognized document");
  }
  // Digest all normalized copy. Keep only a few short excerpts per section, never the full page.
  const size = Math.max(220, Math.ceil(content.length / 128));
  const samples = [];
  for (let i = 0; i < content.length; i += size) {
    const group = content.slice(i, i + size);
    const focus = group.search(/[$¥]\s?\d|\d+\.\d+|deprecated|retired|available|version/i);
    const offset = Math.max(0, focus - 35);
    samples.push({hash: hash(group), text: group.slice(offset, offset + 110)});
  }
  return {hash: hash(content), length: content.length, samples};
}

type Snapshot = ReturnType<typeof snapshot>;
type Difference = { version: string; firstSeen: string; before: string[]; after: string[]; reverted: boolean };
type Decision = { version: string; hash: string; result: "applied" | "noise"; reason: string; at: string };
export type Observation = {
  checkedAt: string;
  firstObserved?: string;
  lastSuccess?: string;
  baseline?: Snapshot;
  status: "initial" | "unchanged" | "pending" | "error" | "reviewed";
  error?: string;
  pending?: Difference & { candidate: Snapshot; previous?: Difference };
  decisions?: Decision[];
};

function excerpts(from: Snapshot, to: Snapshot) {
  const known = new Set(to.samples.map(s => s.hash));
  const changed = from.samples.filter(s => !known.has(s.hash));
  return (changed.length ? changed : from.samples.slice(-1)).slice(0, 3).map(s => s.text);
}

export function observe(old: Observation | undefined, reading: Snapshot | Error, at: string): Observation {
  if (reading instanceof Error) return {...old, checkedAt: at, status: "error", error: reading.message};
  if (old?.baseline && reading.length < 700 && old.baseline.length > reading.length * 6) {
    return {...old, checkedAt: at, status: "error", error: "Unexpectedly short response. Check for an app shell."};
  }
  const next = {...old, checkedAt: at, lastSuccess: at, firstObserved: old?.firstObserved ?? at, error: undefined};
  if (!old?.baseline) return {...next, status: "initial", baseline: reading};
  const same = old.baseline.hash === reading.hash;
  if (!old.pending && same) return {...next, status: "unchanged"};
  if (old.pending?.candidate.hash === reading.hash) return {...next, status: "pending"};
  // Reversions need review too. Rotate the exact token even when a prior value appears again.
  const from = same && old.pending ? old.pending.candidate : old.baseline;
  const previous = old.pending && {
    version: old.pending.version, firstSeen: old.pending.firstSeen, before: old.pending.before,
    after: old.pending.after, reverted: old.pending.reverted,
  };
  return {...next, status: "pending", pending: {
    candidate: reading, version: randomUUID(), firstSeen: at, reverted: same, previous,
    before: excerpts(from, reading), after: excerpts(reading, from),
  }};
}

export function review(old: Observation, version: string, result: string, reason: string, at: string): Observation {
  if (!old.pending || old.pending.version !== version || old.status !== "pending") {
    throw new Error("No matching current pending version. Resolve any fetch error and check the queue.");
  }
  if ((result !== "applied" && result !== "noise") || !reason.trim() || reason.length > 500) {
    throw new Error("Specify applied or noise and a reason of 1–500 characters.");
  }
  return {...old, status: "reviewed", baseline: old.pending.candidate, pending: undefined,
    decisions: [...old.decisions ?? [], {version, hash: old.pending.candidate.hash, result, reason: reason.trim(), at}]};
}
