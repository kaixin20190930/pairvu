import { createHash } from "node:crypto";
import { models } from "../../lib/models/catalog";
import type { RegisteredSource, Registry } from "./registry";

export type DiscoveryKind = "channel_listing" | "weight_listing" | "release_entry";
export type DiscoveryEntry = {
  key: string;
  identifier: string;
  kind: DiscoveryKind;
  providerLabel: string;
  developerHint: string | null;
  sourceDate: string | null;
  dateKind: "channel_created" | "repository_created" | "vendor_release";
  metadata: Record<string, string | number | boolean>;
  evidence: { locator: string; excerpt?: string; contentDigest: string };
  catalogHints: string[];
  digest: string;
};
type EntryInput = Omit<DiscoveryEntry, "key" | "digest" | "catalogHints" | "evidence"> & {
  locator: string;
  excerpt?: string;
  contentDigest?: string;
};

export const hashText = (input: string) => createHash("sha256").update(input).digest("hex");
const providerAliases: Record<string, string> = {
  openai: "openai", anthropic: "anthropic", google: "google", nvidia: "nvidia", amazon: "amazon",
  microsoft: "microsoft", deepseek: "deepseek", qwen: "alibaba", "z-ai": "z-ai", moonshotai: "moonshot-ai",
  minimax: "minimax", "meta-llama": "meta",
};

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_structure");
  return value as Record<string, unknown>;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value) || !value.length) throw new Error("empty_or_invalid_list");
  return value;
}
const qualifiedId = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}\/[A-Za-z0-9][A-Za-z0-9_.:+-]{0,199}$/;
function identifier(value: unknown, channel = false): string {
  if (typeof value !== "string" || !qualifiedId.test(channel && value.startsWith("~") ? value.slice(1) : value)) {
    throw new Error("invalid_model_identifier");
  }
  return value;
}
function optionalToken(value: unknown): string | undefined {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.+-]{0,79}$/.test(value) ? value : undefined;
}
function isoTime(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const input = typeof value === "number" ? value * 1000 : value;
  const date = new Date(input);
  return Number.isFinite(date.getTime()) && date.getUTCFullYear() >= 2000 && date.getUTCFullYear() <= 2100
    ? date.toISOString() : null;
}

function catalogHints(registry: Registry, source: RegisteredSource, input: EntryInput): string[] {
  if (!input.developerHint) return [];
  const eligible = registry.identities.filter(identity => identity.developer.id === input.developerHint);
  if (input.kind === "weight_listing") {
    const url = "https://huggingface.co/" + input.identifier;
    return eligible.filter(identity => registry.sources.some(entry => identity.sourceIds.includes(entry.id) &&
      entry.subject.kind === "weight_repository" && (entry.url === url || entry.url.startsWith(url + "/")))).map(identity => identity.id);
  }
  if (input.kind === "channel_listing") {
    if (input.metadata.routingAlias) return [];
    const name = input.identifier.slice(input.identifier.indexOf("/") + 1);
    // Compare exact documented IDs within the provider. A hosted listing still only suggests identity.
    return eligible.filter(identity => identity.id === name || identity.requestId === name || identity.snapshot === name).map(identity => identity.id);
  }
  if (source.adapter === "release_index") {
    // Official entry headings may carry exact snapshots but cannot prove a deployment or route.
    const normalized = (input.excerpt ?? "").toLowerCase().replace(/\s+(update|release)\s*$/i, "");
    return eligible.filter(identity => {
      const model = models.find(model => model.id === identity.id)!;
      return [model.name, identity.requestId, identity.snapshot, identity.id].some(value => value && value.toLowerCase() === normalized);
    }).map(identity => identity.id);
  }
  return [];
}

function makeEntry(registry: Registry, source: RegisteredSource, input: EntryInput): DiscoveryEntry {
  const { locator, excerpt, contentDigest, ...fields } = input;
  const evidence = { locator, ...(excerpt ? { excerpt } : {}), contentDigest: contentDigest ?? hashText(JSON.stringify(fields)) };
  const entry = { ...fields, evidence };
  return {
    key: input.kind + ":" + input.identifier,
    ...entry,
    digest: hashText(JSON.stringify(entry)),
    catalogHints: catalogHints(registry, source, input),
  };
}

export type ParsedPage = { entries: DiscoveryEntry[]; readCount: number };

function commercialPage(registry: Registry, source: RegisteredSource, body: unknown): ParsedPage {
  const rows = list(object(body).data);
  const entries = rows.map(row => {
    const value = object(row);
    const id = identifier(value.id, true);
    const routingAlias = id.startsWith("~");
    const providerLabel = id.replace(/^~/, "").split("/")[0];
    const metadata: EntryInput["metadata"] = {};
    if (routingAlias) metadata.routingAlias = true;
    if (typeof value.context_length === "number" && Number.isSafeInteger(value.context_length) && value.context_length >= 0) {
      metadata.contextTokens = value.context_length;
    }
    const canonicalSlug = value.canonical_slug;
    if (typeof canonicalSlug === "string" && qualifiedId.test(canonicalSlug.replace(/^~/, ""))) metadata.canonicalSlug = canonicalSlug;
    if (typeof value.is_open_weight === "boolean") metadata.openWeightClaim = value.is_open_weight;
    return makeEntry(registry, source, {
      identifier: id, kind: "channel_listing", providerLabel,
      developerHint: Object.hasOwn(providerAliases, providerLabel) ? providerAliases[providerLabel] : null,
      sourceDate: isoTime(value.created), dateKind: "channel_created", metadata, locator: id,
    });
  });
  return { entries, readCount: rows.length };
}

function weightPage(registry: Registry, source: RegisteredSource, body: unknown): ParsedPage {
  const rows = list(body);
  const entries = rows.flatMap(row => {
    const value = object(row);
    const id = identifier(value.id);
    if (!source.subject.organization || id.split("/")[0] !== source.subject.organization ||
        (value.modelId !== undefined && value.modelId !== id)) throw new Error("repository_outside_scope");
    if (value.private === true) throw new Error("private_repository_in_public_list");
    // Only public metadata, excluding explicit gated items. No model card/download requests.
    if (value.gated === true || typeof value.gated === "string" && value.gated !== "false") return [];
    const metadata: EntryInput["metadata"] = {};
    const pipeline = optionalToken(value.pipeline_tag);
    const library = optionalToken(value.library_name);
    if (pipeline) metadata.pipeline = pipeline;
    if (library) metadata.library = library;
    return [makeEntry(registry, source, {
      identifier: id, kind: "weight_listing", providerLabel: source.subject.organization,
      developerHint: source.subject.developerId ?? null, sourceDate: isoTime(value.createdAt),
      dateKind: "repository_created", metadata, locator: id,
    })];
  });
  return { entries, readCount: rows.length };
}

function plainText(html: string): string {
  return html.replace(/<a\b[^>]*class=["'][^"']*hash-link[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, "")
    .replace(/<(?:script|style|template)\b[^>]*>[\s\S]*?<\/(?:script|style|template)>/gi, "")
    .replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ").trim();
}

function releasePage(registry: Registry, source: RegisteredSource, html: string): ParsedPage {
  const articles = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)];
  if (articles.length !== 1) throw new Error("release_article_missing");
  const article = articles[0][1];
  if (!/<h1\b[^>]*>\s*Change Log\s*<\/h1>/i.test(article)) throw new Error("release_heading_missing");
  const headings = [...article.matchAll(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)];
  const entries: DiscoveryEntry[] = [];
  let date: string | undefined;
  let awaitingEntry = false;
  for (const [index, heading] of headings.entries()) {
    const title = plainText(heading[3]);
    const anchor = /\bid=["']([a-z0-9-]{1,180})["']/i.exec(heading[2])?.[1];
    if (heading[1] === "2") {
      const nextDate = /^Date: (\d{4}-\d{2}-\d{2})$/.exec(title)?.[1];
      if (awaitingEntry || !nextDate || isoTime(nextDate)?.slice(0, 10) !== nextDate) throw new Error("invalid_release_date");
      date = nextDate;
      awaitingEntry = true;
      continue;
    }
    if (!date || !anchor || !title || title.length > 180) throw new Error("invalid_release_entry");
    const start = heading.index! + heading[0].length;
    const end = headings[index + 1]?.index ?? article.length;
    const detail = plainText(article.slice(start, end));
    if (!detail) throw new Error("empty_release_detail");
    entries.push(makeEntry(registry, source, {
      identifier: date + ":" + anchor,
      kind: "release_entry",
      providerLabel: source.subject.developerId!,
      developerHint: source.subject.developerId ?? null,
      sourceDate: date,
      dateKind: "vendor_release",
      metadata: {},
      locator: "#" + anchor,
      excerpt: title,
      contentDigest: hashText(detail),
    }));
    awaitingEntry = false;
  }
  if (!entries.length || awaitingEntry) throw new Error("incomplete_release_index");
  return { entries, readCount: entries.length };
}

export function parsePage(registry: Registry, source: RegisteredSource, contentType: string, body: string): ParsedPage {
  if (source.adapter === "release_index") {
    if (!/^text\/html(?:;|$)/i.test(contentType)) throw new Error("unexpected_content_type");
    return releasePage(registry, source, body);
  }
  if (!/^application\/json(?:;|$)/i.test(contentType)) throw new Error("unexpected_content_type");
  let value: unknown;
  try { value = JSON.parse(body); } catch { throw new Error("invalid_json"); }
  if (source.adapter === "openrouter_models") return commercialPage(registry, source, value);
  if (source.adapter === "hf_models") return weightPage(registry, source, value);
  throw new Error("unsupported_adapter");
}
