import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { hashText, parsePage, type DiscoveryEntry } from "./discovery-adapters";
import { pilotSourceIds, requireReadAddress, type RegisteredSource, type Registry } from "./registry";

const agent = "PairvuModelDiscovery/1.0 (+https://pairvu.com)";
const emptyEnv = {} as NodeJS.ProcessEnv;
const exec = promisify(execFile);
const allowedPilotIds: string[] = Object.values(pilotSourceIds);
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const redirects = [301, 302, 303, 307, 308];
const maxRetryDelayMs = 10_000;

export type PageResponse = {
  status: number;
  contentType: string;
  body: string;
  location: string | null;
  link: string | null;
  retryAfter: string | null;
};
export type Transport = (url: string, source: RegisteredSource) => Promise<PageResponse>;
export class DiscoveryFailure extends Error {
  constructor(public readonly code: string, public readonly blocked = false,
    public readonly retryable = false, public readonly retryAfterMs = 0) {
    super(code);
    this.name = "DiscoveryFailure";
  }
}

function systemProxy() {
  if (process.platform !== "darwin") return undefined;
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
  } catch { /* No readable system settings. */ }
}

function networkError(error: unknown): DiscoveryFailure {
  if (error instanceof DiscoveryFailure) return error;
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return new DiscoveryFailure("timeout", false, true);
  }
  // Errors from network libraries may include response or credential-bearing URLs. Discard them.
  return new DiscoveryFailure("transport_failure", false, true);
}

function decode(bytes: Uint8Array): string {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new DiscoveryFailure("invalid_utf8"); }
}

const acceptedContent = (source: RegisteredSource) => source.adapter === "document"
  ? "text/html, application/xhtml+xml, text/plain, text/markdown"
  : source.adapter === "release_index" ? "text/html" : "application/json";

async function direct(url: string, source: RegisteredSource): Promise<PageResponse> {
  const { maxResponseBytes, timeoutMs } = source.limits;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs), credentials: "omit", redirect: "manual", referrerPolicy: "no-referrer",
    headers: { Accept: acceptedContent(source), "User-Agent": agent },
  });
  const result = {
    status: response.status, contentType: response.headers.get("content-type") ?? "",
    link: response.headers.get("link"), retryAfter: response.headers.get("retry-after"),
    location: response.headers.get("location"), body: "",
  };
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel().catch(() => {});
    return result;
  }
  const reader = response.body.getReader();
  const buffers: Uint8Array[] = [];
  let size = 0;
  try {
    if (Number(response.headers.get("content-length")) > maxResponseBytes) throw new DiscoveryFailure("response_too_large");
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxResponseBytes) throw new DiscoveryFailure("response_too_large");
      buffers.push(value);
    }
    result.body = decode(Buffer.concat(buffers));
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  return result;
}

async function loopback(url: string, source: RegisteredSource, proxy: string): Promise<PageResponse> {
  // The trusted loopback system proxy is only permitted for this approved HF organization scope.
  const limit = source.limits.maxResponseBytes;
  const timeout = source.limits.timeoutMs;
  const { stdout } = await exec("/usr/bin/curl", [
    "-q", "--silent", "--globoff", "--proto", "=https", "--proxy", proxy,
    "--suppress-connect-headers", "--include", "--compressed", "--max-time", String(timeout / 1000),
    "--max-filesize", String(limit), "--user-agent", agent, "--header", "Accept: " + acceptedContent(source), "--url", url,
  ], { env: emptyEnv, encoding: "buffer", timeout, maxBuffer: limit + 65536 }).catch((error: NodeJS.ErrnoException & { killed?: boolean }) => {
    if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" || Number(error.code) === 63) throw new DiscoveryFailure("response_too_large");
    if (Number(error.code) === 28 || error.killed) throw new DiscoveryFailure("timeout", false, true);
    throw new DiscoveryFailure("transport_failure", false, true);
  });
  // --include emits a separate informational response block if the server responds 1xx.
  let offset = 0;
  while (offset < stdout.length) {
    const end = stdout.indexOf("\r\n\r\n", offset);
    if (end < 0 || end - offset > 65536) throw new DiscoveryFailure("invalid_http_metadata");
    const [statusLine, ...lines] = stdout.subarray(offset, end).toString("utf8").split("\r\n");
    const status = Number(/^HTTP\/\S+ (\d{3})\b/.exec(statusLine)?.[1]);
    if (status < 100 || status > 599 || !Number.isInteger(status)) throw new DiscoveryFailure("invalid_http_metadata");
    offset = end + 4;
    if (status < 200) continue;
    const headers = new Headers();
    for (const line of lines) {
      const colon = line.indexOf(":");
      if (colon > 0) headers.append(line.slice(0, colon), line.slice(colon + 1).trim());
    }
    const body = stdout.subarray(offset);
    if (body.length > limit) throw new DiscoveryFailure("response_too_large");
    return { status, contentType: headers.get("content-type") ?? "", body: status === 200 ? decode(body) : "",
      location: headers.get("location"), link: headers.get("link"), retryAfter: headers.get("retry-after") };
  }
  throw new DiscoveryFailure("invalid_http_metadata");
}

export function publicTransport(registry: Registry): Transport {
  // Existing watcher documented the Hugging Face direct reset and system proxy route.
  const proxy = systemProxy();
  return async (url, source) => {
    requirePilot(registry, source);
    const target = allowedAddress(registry, source, url);
    try {
      return source.id === pilotSourceIds.weights && proxy
        ? await loopback(target, source, proxy) : await direct(target, source);
    } catch (error) { throw networkError(error); }
  };
}

function requireFactSource(registry: Registry, source: RegisteredSource) {
  if (!registry.sources.includes(source) || source.status !== "public_eligible" || source.accessScope.authentication !== "none" ||
      !source.purposes.includes("fact_review") || !source.legacyScopes.length || source.allowed.pagination !== "none") {
    throw new DiscoveryFailure("source_not_approved_for_fact_review", true);
  }
}

// Separate entry point keeps discovery's original three-source pilot admission intact.
export function factTransport(registry: Registry): Transport {
  const proxy = systemProxy();
  return async (url, source) => {
    requireFactSource(registry, source);
    const target = allowedAddress(registry, source, url);
    if (requireReadAddress(registry, source.id, source.accessScope, target) !== source.url) {
      throw new DiscoveryFailure("address_outside_fact_scope", true);
    }
    try {
      const host = new URL(target).hostname;
      return proxy && ["huggingface.co", "dev.meta.ai"].includes(host)
        ? await loopback(target, source, proxy) : await direct(target, source);
    } catch (error) { throw networkError(error); }
  };
}

export async function collectFactPage(registry: Registry, source: RegisteredSource, transport: Transport,
  delay: (ms: number) => Promise<void> = sleep): Promise<PageResponse> {
  requireFactSource(registry, source);
  const { response } = await requestPage(registry, source, source.url, transport, delay);
  // A fact review has one admitted document. Never follow pagination or document links.
  if (nextLink(response.link)) throw new DiscoveryFailure("unexpected_fact_pagination", true);
  return response;
}

function requirePilot(registry: Registry, source: RegisteredSource) {
  const registered = registry.sources.find(entry => entry.id === source.id);
  if (!registered || registered !== source || !source.pilot || !allowedPilotIds.includes(source.id)) {
    throw new DiscoveryFailure("source_not_in_pilot", true);
  }
}
function allowedAddress(registry: Registry, source: RegisteredSource, target: string, base?: string) {
  try {
    const address = new URL(target, base);
    requireReadAddress(registry, source.id, source.accessScope, address.href);
    return address.href;
  } catch { throw new DiscoveryFailure("address_outside_pilot_scope", true); }
}

function retryDelay(value: string | null): number {
  if (!value) return 0;
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(delay) ? Math.max(delay, 0) : maxRetryDelayMs + 1;
}

// Do not visit any Link target except a single validated next link. Malformed pagination fails closed.
function nextLink(header: string | null): string | undefined {
  if (!header) return;
  const segments = header.split(/,(?=\s*<)/);
  let next: string | undefined;
  for (const segment of segments) {
    const match = /^\s*<([^>]+)>\s*((?:;[^;]+)*)\s*$/.exec(segment);
    if (!match) throw new DiscoveryFailure("invalid_pagination_metadata");
    const relation = /;\s*rel\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(match[2]);
    if (!relation) throw new DiscoveryFailure("invalid_pagination_metadata");
    if ((relation[1] ?? relation[2]).split(/\s+/).includes("next")) {
      if (next) throw new DiscoveryFailure("ambiguous_pagination");
      next = match[1];
    }
  }
  return next;
}

const decisionDocument = "https://docs.cloud.google.com/gemini/platform/models/gemini/decision";
const qwenCurrent = "https://help.aliyun.com/en/model-studio/qwen4-max";
export const movedDocument = "moved_document_separate_source:";

// Neither exception admits a redirect target. Only a fixed code or a registry ID can leave here.
function classifyDocumentRedirect(registry: Registry, source: RegisteredSource, response: PageResponse) {
  if (source.url !== decisionDocument && source.url !== qwenCurrent + "-preview") return;
  let target: URL;
  try { target = new URL(response.location!, source.url); }
  catch { throw new DiscoveryFailure("invalid_redirect", true); }
  if (source.url === decisionDocument && response.status === 302 && target.search &&
      target.href === decisionDocument + target.search) {
    const wait = retryDelay(response.retryAfter);
    if (wait > maxRetryDelayMs) throw new DiscoveryFailure("retry_after_exceeds_budget", true, false, wait);
    throw new DiscoveryFailure("decision_query_redirect", true, true, wait);
  }
  if (source.url === qwenCurrent + "-preview" && response.status === 301 && target.href === qwenCurrent) {
    const destination = registry.sources.find(entry => entry.url === qwenCurrent);
    if (!destination) throw new DiscoveryFailure("address_outside_pilot_scope", true);
    requireFactSource(registry, destination);
    allowedAddress(registry, destination, qwenCurrent);
    throw new DiscoveryFailure(movedDocument + destination.id, true, false, retryDelay(response.retryAfter));
  }
}

async function requestPage(registry: Registry, source: RegisteredSource, initial: string,
  transport: Transport, delay: (ms: number) => Promise<void>): Promise<{ response: PageResponse; address: string }> {
  let retryingDecision = false;
  for (let attempt = 1; attempt <= source.limits.maxAttempts; attempt++) {
    try {
      let address = initial;
      for (let hop = 0; hop <= 3; hop++) {
        const response = await transport(allowedAddress(registry, source, address), source);
        if (redirects.includes(response.status)) {
          if (!response.location || hop === 3) throw new DiscoveryFailure("invalid_redirect", true);
          if (address === source.url) classifyDocumentRedirect(registry, source, response);
          const target = allowedAddress(registry, source, response.location, address);
          // A redirect must retain page identity (e.g. a slash normalization).
          if (requireReadAddress(registry, source.id, source.accessScope, target) !==
              requireReadAddress(registry, source.id, source.accessScope, address)) {
            throw new DiscoveryFailure("redirect_changed_page_scope", true);
          }
          address = target;
          continue;
        }
        if ([401, 403].includes(response.status)) throw new DiscoveryFailure("http_" + response.status, true);
        if (response.status === 429 || response.status === 408 || response.status >= 500) {
          const wait = retryDelay(response.retryAfter);
          if (wait > maxRetryDelayMs) throw new DiscoveryFailure("retry_after_exceeds_budget", true, false, wait);
          throw new DiscoveryFailure("http_" + response.status, false, true, wait);
        }
        if (response.status !== 200) throw new DiscoveryFailure("http_" + response.status);
        if (Buffer.byteLength(response.body) > source.limits.maxResponseBytes) throw new DiscoveryFailure("response_too_large");
        return { response, address };
      }
    } catch (error) {
      const failure = networkError(error);
      if (!failure.retryable || attempt === source.limits.maxAttempts || retryingDecision) throw failure;
      retryingDecision = failure.code === "decision_query_redirect";
      await delay(Math.max(failure.retryAfterMs, 250 * 2 ** (attempt - 1)));
    }
  }
  throw new DiscoveryFailure("retry_exhausted");
}

export type CompleteRead = {
  entries: DiscoveryEntry[];
  hash: string;
  pages: number;
  readCount: number;
  cursor: { complete: true; lastPageDigest: string; pages: number };
};

export async function collectSource(registry: Registry, source: RegisteredSource, transport: Transport,
  delay: (ms: number) => Promise<void> = sleep): Promise<CompleteRead> {
  requirePilot(registry, source);
  let address = source.url;
  const visited = new Set<string>();
  const entries = new Map<string, DiscoveryEntry>();
  let pages = 0;
  let readCount = 0;
  let lastPageDigest = "";
  while (address) {
    const canonical = requireReadAddress(registry, source.id, source.accessScope, address);
    if (visited.has(canonical) || pages >= source.limits.maxPages) throw new DiscoveryFailure("incomplete_pagination");
    visited.add(canonical);
    const { response, address: finalAddress } = await requestPage(registry, source, address, transport, delay);
    let parsed;
    try { parsed = parsePage(registry, source, response.contentType, response.body); }
    catch { throw new DiscoveryFailure("invalid_or_empty_payload"); }
    for (const entry of parsed.entries) {
      if (entries.has(entry.key)) throw new DiscoveryFailure("duplicate_pagination_entry");
      entries.set(entry.key, entry);
    }
    pages++;
    readCount += parsed.readCount;
    lastPageDigest = hashText(canonical);
    const next = nextLink(response.link);
    if (next && source.allowed.pagination !== "hf_cursor") throw new DiscoveryFailure("unexpected_pagination", true);
    if (next) {
      address = allowedAddress(registry, source, next, finalAddress);
      if (!new URL(address).searchParams.has("cursor")) throw new DiscoveryFailure("missing_pagination_cursor", true);
    } else address = "";
  }
  if (!entries.size) throw new DiscoveryFailure("empty_normalized_snapshot");
  const ordered = [...entries.values()].sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  return { entries: ordered, hash: hashText(JSON.stringify(ordered.map(entry => [entry.key, entry.digest]))), pages, readCount,
    cursor: { complete: true, pages, lastPageDigest } };
}
