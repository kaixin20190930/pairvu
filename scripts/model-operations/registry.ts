import { createHash } from "node:crypto";
import { models } from "../../lib/models/catalog";
import { inventory } from "../model-source-watch";

export type AccessScope =
  | { authentication: "none"; account: null; region: string }
  | { authentication: "required"; account: string | null; region: string };
export type SourceStatus = "public_eligible" | "credential_required" | "manual_review";
type Purpose = "fact_review" | "discovery";
type Adapter = "document" | "openrouter_models" | "hf_models" | "release_index" | "account_models";
type OwnerKind = "developer" | "hosted_service" | "weight_repository" | "aggregator";

const publicScope: AccessScope = { authentication: "none", account: null, region: "public web (no regional account)" };
const credentialScope: AccessScope = { authentication: "required", account: null, region: "unconfigured account/region" };
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export type Affected = {
  modelId: string;
  developerId: string;
  channel: string;
  channelKind: "hosted_service" | "weights";
  documentedRegions: string[];
};
export type RegisteredSource = {
  id: string;
  url: string;
  legacyScopes: string[];
  subject: { kind: OwnerKind; name: string; developerId?: string; organization?: string };
  affected: Affected[];
  discoveryFor: string[];
  purposes: Purpose[];
  accessScope: AccessScope;
  status: SourceStatus;
  accessNote: string;
  documentation?: string;
  pilot: boolean;
  liveVerification: "pending" | "historical_only" | "manual_only" | "blocked";
  adapter: Adapter;
  allowed: { origin: string; path: string; query: string; pagination: "none" | "hf_cursor" };
  limits: {
    minimumIntervalHours: number;
    maxPages: number;
    timeoutMs: number;
    maxResponseBytes: number;
    maxAttempts: number;
    evidenceRetention: string;
  };
  responsibility: string;
  onFailure: string;
};

const developerSubjects: Record<string, string> = {
  "aistudio.google.com": "google",
  "blog.google": "google",
  "docs.cloud.google.com": "google",
  "developer.nvidia.com": "nvidia",
  "developers.openai.com": "openai",
  "api-docs.deepseek.com": "deepseek",
  "www.deepseek.com": "deepseek",
  "platform.claude.com": "anthropic",
  "www.anthropic.com": "anthropic",
  "microsoft.ai": "microsoft",
  "dev.meta.ai": "meta",
  "docs.z.ai": "z-ai",
  "z.ai": "z-ai",
  "platform.kimi.ai": "moonshot-ai",
  "platform.minimax.io": "minimax",
  "www.minimax.io": "minimax",
  "help.aliyun.com": "alibaba",
  "qwenlm.github.io": "alibaba",
};
const hostsOfServices: Record<string,string> = {
  "deepinfra.com": "DeepInfra",
  "docs.aws.amazon.com": "Amazon Bedrock",
  "docs.github.com": "GitHub Copilot",
};
const hfOrganizations: Record<string, string> = {
  nvidia: "nvidia", "Amazon-FMR": "amazon", "deepseek-ai": "deepseek",
  Qwen: "alibaba", "zai-org": "z-ai", moonshotai: "moonshot-ai", MiniMaxAI: "minimax",
};

const developersById = new Map(models.map(model => [model.developer.id, model.developer.name]));
const modelById = new Map(models.map(model => [model.id, model]));

// Keep legacy anchor/slash normalization, so the existing 60 mappings reconcile exactly.
// Never include the caller's URL in an error: usernames and query parameters can be secrets.
function canonicalAddress(input: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Invalid source address");
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) {
    throw new Error("Source address outside HTTPS access policy");
  }
  url.pathname = url.pathname.replace(/\/$/, "") || "/";
  url.searchParams.sort();
  return url;
}

function sourceId(url: string) {
  return "source-" + digest(canonicalAddress(url).href).slice(0, 24);
}

function subjectFor(url: URL): RegisteredSource["subject"] {
  if (url.hostname === "huggingface.co") {
    const organization = url.searchParams.get("author") ?? url.pathname.split("/")[1];
    const developerId = hfOrganizations[organization];
    if (!developerId) throw new Error("Unregistered official repository organization");
    return { kind: "weight_repository", name: "Hugging Face", organization, developerId };
  }
  const service = hostsOfServices[url.hostname];
  if (service) return { kind: "hosted_service", name: service };
  const developerId = developerSubjects[url.hostname];
  const name = developersById.get(developerId);
  if (!name) throw new Error("Unregistered source subject");
  return { kind: "developer", name, developerId };
}

function affectedFor(scopes: string[]): Affected[] {
  return scopes.map(scope => {
    const [modelId, channel] = scope.split(" · ");
    const model = modelById.get(modelId);
    if (!model || !channel) throw new Error("Unresolved legacy scope");
    return {
      modelId, developerId: model.developer.id, channel,
      channelKind: channel === "Weights" ? "weights" : "hosted_service",
      documentedRegions: [...new Set(model.pricing.filter(quote =>
        quote.channel === (channel === "Weights" ? "Self-hosted" : channel)
      ).map(quote => quote.region))],
    };
  });
}

function register(address: string, values: Pick<RegisteredSource, "subject" | "accessNote" | "adapter"> &
  Partial<RegisteredSource>): RegisteredSource {
  const url = canonicalAddress(address);
  const pagination = values.adapter === "hf_models" ? "hf_cursor" : "none";
  const limits = {
    minimumIntervalHours: values.purposes?.includes("discovery") ? 24 : 168,
    maxPages: pagination === "hf_cursor" ? 40 : 1,
    timeoutMs: 20000,
    maxResponseBytes: 5 * 1024 * 1024,
    maxAttempts: 3,
    evidenceRetention: "Keep cited short excerpts or structured model identifiers and normalized metadata, with digests; no complete HTML, weights, credentials or account contents. Review permitted evidence before persistence.",
  };
  return {
    id: sourceId(address), url: url.href,
    legacyScopes: [], affected: [], discoveryFor: [], purposes: ["fact_review"],
    accessScope: { ...publicScope }, status: "public_eligible", pilot: false, liveVerification: "pending",
    allowed: { origin: url.origin, path: url.pathname, query: url.search, pagination },
    limits, responsibility: "Pairvu model operations owner; supplier facts require human review",
    onFailure: "Honor Retry-After with bounded retry, retain last complete valid snapshot and send unresolved tasks to human review.",
    ...values,
  };
}

const deepseekRelease = "https://api-docs.deepseek.com/updates";
const openaiRelease = "https://developers.openai.com/api/docs/changelog";
const manualGlm = "https://z.ai/blog/glm-5";
export const pilotSourceIds = {
  commercial: sourceId("https://openrouter.ai/api/v1/models"),
  weights: sourceId("https://huggingface.co/api/models?author=Qwen&limit=100"),
  release: sourceId(deepseekRelease),
};

function legacySources(): RegisteredSource[] {
  return inventory().map(({ url, scopes }) => {
    const release = url === deepseekRelease || url === openaiRelease;
    return register(url, {
      subject: subjectFor(canonicalAddress(url)),
      legacyScopes: scopes,
      affected: affectedFor(scopes),
      adapter: release ? "release_index" : "document",
      purposes: release ? ["fact_review", "discovery"] : ["fact_review"],
      discoveryFor: release ? [url === deepseekRelease ? "deepseek" : "openai"] : [],
      pilot: url === deepseekRelease,
      status: url === manualGlm ? "manual_review" : "public_eligible",
      liveVerification: url === manualGlm ? "manual_only" : "historical_only",
      accessNote: url === manualGlm
        ? "Historical PV-WATCH-FIX read returned an HTML shell. Browser review is required; no automated access."
        : "Existing public inventory, historical access only. Public documentation gives no assurance of account eligibility or present readability.",
      documentation: url,
    });
  });
}

function discoverySources(): RegisteredSource[] {
  const commercial = "https://openrouter.ai/api/v1/models";
  return [
    register(commercial, {
      subject: { kind: "aggregator", name: "OpenRouter" },
      adapter: "openrouter_models", purposes: ["discovery"], pilot: true,
      documentation: "https://openrouter.ai/docs/quickstart",
      accessNote: "Anonymous GET is planned for the documented models directory, pending actual access verification. A 401/403 is blocked. Read public metadata only; this is channel evidence and discovery leads, not proof of an upstream vendor release. Published quotas and retention availability remain to be confirmed in O2.",
    }),
    ...Object.entries(hfOrganizations).map(([organization, developerId]) => {
      const url = "https://huggingface.co/api/models?author=" + organization + "&limit=100";
      return register(url, {
        subject: subjectFor(canonicalAddress(url)),
        adapter: "hf_models", purposes: ["discovery"], discoveryFor: [developerId],
        pilot: organization === "Qwen",
        documentation: "https://huggingface.co/docs/hub/api",
        accessNote: "Public list_models author filter. Owner is identified by the existing official model cards. Anonymous metadata only, no gated repositories or downloads. Actual organization listing, quota and retainable fields need live confirmation.",
      });
    }),
    register("https://api.openai.com/v1/models", {
      subject: { kind: "developer", name: "OpenAI", developerId: "openai" },
      adapter: "account_models", purposes: ["discovery"], discoveryFor: ["openai"],
      accessScope: { ...credentialScope }, status: "credential_required", liveVerification: "blocked",
      documentation: "https://developers.openai.com/api/reference/resources/models/methods/list",
      accessNote: "Requires an API credential and explicitly authorized account and region. Account visibility cannot represent all available models. No credentials configured or permitted.",
    }),
    register("https://api.anthropic.com/v1/models", {
      subject: { kind: "developer", name: "Anthropic", developerId: "anthropic" },
      adapter: "account_models", purposes: ["discovery"], discoveryFor: ["anthropic"],
      accessScope: { ...credentialScope }, status: "credential_required", liveVerification: "blocked",
      documentation: "https://platform.claude.com/docs/en/api/models/list",
      accessNote: "Requires an API credential and explicitly authorized account and region. Account-visible inventory only. No credentials configured or permitted.",
    }),
  ];
}

const discoveryGaps: Record<string, string> = {
  google: "Existing model and pricing documents cover known models; a complete official release index still needs admission.",
  microsoft: "Existing MAI announcement and Copilot prices are item-specific; no admitted release index.",
  meta: "Existing Meta Model API source covers Muse Wonder; official release index and access scope still need admission.",
  anthropic: "Credential-free release index still needs admission; authenticated API list needs authorization.",
};

export function buildRegistry() {
  const sources = [...legacySources(), ...discoverySources()];
  if (new Set(sources.map(source => source.id)).size !== sources.length) throw new Error("Duplicate source ID");
  const sourceIdsByModel = new Map(models.map(model => [model.id, sources.filter(source =>
    source.affected.some(affected => affected.modelId === model.id)).map(source => source.id)]));
  const identities = models.map(model => ({
    id: model.id, developer: model.developer, family: model.family, requestId: model.requestId ?? null,
    snapshot: model.version.snapshot, openWeights: model.openWeights, status: model.status,
    sourceIds: sourceIdsByModel.get(model.id)!,
  }));
  const reviews = models.flatMap(model => (["service", "weights"] as const).flatMap(kind => {
    const review = model.reviews[kind];
    if (!review) return [];
    const source = new URL(review.source.url);
    source.hash = "";
    const id = sourceId(source.href);
    if (!sourceIdsByModel.get(model.id)?.includes(id)) throw new Error("Unresolved supplier review");
    return [{ modelId: model.id, kind, channel: kind === "service" ? model.pricing[0].channel : "Weights",
      sourceId: id, ...review }];
  }));
  const developers = [...developersById].map(([id, name]) => {
    const entries = sources.filter(source => source.discoveryFor.includes(id));
    const gap = discoveryGaps[id] ?? null;
    if (!entries.length && !gap) throw new Error("Missing developer discovery decision");
    return { id, name, modelIds: identities.filter(model => model.developer.id === id).map(model => model.id),
      discoverySourceIds: entries.map(source => source.id), discoveryGap: gap };
  });
  const hostedServices = [...new Set(sources.flatMap(source => source.affected
    .filter(affected => affected.channelKind === "hosted_service").map(affected => affected.channel)))].map(channel => ({
      channel,
      modelIds: [...new Set(sources.flatMap(source => source.affected
        .filter(affected => affected.channel === channel).map(affected => affected.modelId)))],
      sourceIds: sources.filter(source => source.affected.some(affected => affected.channel === channel)).map(source => source.id),
    }));
  const weightRepositories = Object.entries(hfOrganizations).map(([organization, developerId]) => ({
    host: "huggingface.co", organization, developerId,
    sourceIds: sources.filter(source => source.subject.kind === "weight_repository" && source.subject.organization === organization).map(source => source.id),
  }));
  return { developers, identities, reviews, hostedServices, weightRepositories, sources };
}

export type Registry = ReturnType<typeof buildRegistry>;

// Task identity represents what is visible to the reader. A document may cite many
// models, regions or products without requiring a distinct public web request.
export function readTaskKey(url: string, scope: AccessScope): string {
  return digest(JSON.stringify([canonicalAddress(url).href, scope.authentication, scope.account, scope.region]));
}

export function readTasks(registry: Registry) {
  const tasks = new Map<string, {
    key: string; sourceIds: string[]; url: string; accessScope: AccessScope;
    affected: Affected[]; purposes: Purpose[];
  }>();
  for (const source of registry.sources) {
    if (source.status !== "public_eligible" || source.accessScope.authentication !== "none") continue;
    const key = readTaskKey(source.url, source.accessScope);
    const task = tasks.get(key) ?? {
      key, url: source.url, accessScope: source.accessScope, sourceIds: [], affected: [], purposes: [],
    };
    task.sourceIds.push(source.id);
    for (const affected of source.affected) {
      if (!task.affected.some(item => item.modelId === affected.modelId && item.channel === affected.channel)) task.affected.push(affected);
    }
    task.purposes = [...new Set([...task.purposes, ...source.purposes])];
    tasks.set(key, task);
  }
  return [...tasks.values()];
}

// Check every request, including manually followed redirects and pagination links,
// against the same source, scope, exact origin and path. Never send auth or cookies.
export function requireReadAddress(registry: Registry, id: string, scope: AccessScope, target: string): string {
  const source = registry.sources.find(source => source.id === id);
  if (!source || source.status !== "public_eligible" || source.accessScope.authentication !== "none" ||
      scope.authentication !== "none" || scope.account !== null ||
      readTaskKey(source.url, scope) !== readTaskKey(source.url, source.accessScope)) {
    throw new Error("Source or access scope is not authorized for anonymous reading");
  }
  const url = canonicalAddress(target);
  const allowed = source.allowed;
  if (url.origin !== allowed.origin || url.pathname !== allowed.path) {
    throw new Error("Source target outside registered origin or path");
  }
  if (url.search !== allowed.query && allowed.pagination === "hf_cursor") {
    const cursors = url.searchParams.getAll("cursor");
    if (cursors.length !== 1 || !/^[A-Za-z0-9_+=./:-]{1,2048}$/.test(cursors[0])) {
      throw new Error("Invalid pagination scope");
    }
    url.searchParams.delete("cursor");
    if (url.search !== allowed.query) throw new Error("Source query outside registered scope");
    return canonicalAddress(target).href;
  }
  if (url.search !== allowed.query) throw new Error("Source query outside registered scope");
  return url.href;
}
