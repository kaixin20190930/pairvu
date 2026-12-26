import { supplierReviews } from "./supplier-reviews";
import type { ModelRecord, Source } from "./catalog";

// Editorial groups for browsing. Family membership does not imply a common API or checkpoint.
const families: Record<string, { developerId: string; family: string }> = {
  Tencent: { developerId: "tencent", family: "Hy" },
  Google: { developerId: "google", family: "Gemini" },
  NVIDIA: { developerId: "nvidia", family: "Nemotron" },
  OpenAI: { developerId: "openai", family: "GPT" },
  Anthropic: { developerId: "anthropic", family: "Claude" },
  Amazon: { developerId: "amazon", family: "Ergo" },
  Microsoft: { developerId: "microsoft", family: "MAI" },
  DeepSeek: { developerId: "deepseek", family: "DeepSeek" },
  "Qwen / Alibaba": { developerId: "alibaba", family: "Qwen" },
  "Z.ai": { developerId: "z-ai", family: "GLM" },
  "Moonshot AI": { developerId: "moonshot-ai", family: "Kimi" },
  MiniMax: { developerId: "minimax", family: "MiniMax" },
  Meta: { developerId: "meta", family: "Muse" },
  "Mistral AI": { developerId: "mistral-ai", family: "Mistral 5" },
  "Prime Intellect": { developerId: "prime-intellect", family: "INTELLECT" },
};

export type Forwarding = {
  requested: string;
  replacement: string;
  channel: string;
  condition: string;
  effective?: string;
  source: Source;
};

export function withIdentity(record: ModelRecord) {
  const { family: defaultFamily, developerId } = families[record.provider];
  const family = record.familyName ?? defaultFamily;
  const reviews = supplierReviews(record);
  const active = reviews.service?.state === "verified";
  const primary = record.pricing[0];
  const historical = record.lifecycle === "Retired" || !!record.forwarding;
  const pricing = record.pricing.map(quote => ({
    ...quote,
    unit: quote.durationRates ? "minute" : quote.provider === "Self-hosted" ? "Infrastructure" : quote.decisionOnly ? "1M input tokens" : "1M tokens",
    channel: quote.provider === "Google" ? (quote.decisionOnly ? "Google Decisions API" : "Gemini Developer API")
      : quote.provider === "Mistral AI" ? "Mistral API" : quote.provider === "Anthropic" ? "Claude API" : quote.provider === "OpenAI" ? (quote.durationRates ? "OpenAI Live Sessions" : "OpenAI API") : quote.provider,
  }));
  const channels = [...new Set(pricing.map(quote => quote.channel))];
  if (record.openWeights && !channels.includes("Self-hosted")) channels.push("Self-hosted");
  const version = record.version ?? { snapshot: null, source: record.sources[0] };
  const id = record.slug;
  const requestId = record.checkpointFamily ? undefined : record.modelId;
  return {
    ...record,
    id,
    requestId,
    developer: { id: developerId, name: record.provider },
    family: { id: developerId + "/" + family.toLowerCase().replaceAll(" ", "-"), name: family },
    version,
    channels,
    pricing,
    route: record.forwarding?.replacement ?? requestId,
    routeChannel: record.forwarding?.channel ?? pricing[0].channel,
    responseVersion: null, // The public catalog contains no observed API responses.
    historical,
    task: primary.decisionOnly ? "Decision" : "Generation",
    reviews,
    status: record.lifecycle ?? (active ? "Current" : "Unverified"),
    statusSource: record.lifecycleSource ?? reviews.service?.source ?? record.sources[0],
    availabilityStatus: record.availabilityStatus ?? reviews.service?.scope,
    evidence: [...new Map([...record.sources, ...record.pricing.map(q => q.source), version.source]
      .map(s => [s.url + "|" + s.accessed, s])).values()],
    inputQuote: historical ? undefined : primary.inputPerMillion,
  };
}

export type CatalogEntry = ReturnType<typeof withIdentity>;

export function versionText(entry: CatalogEntry) {
  const snapshot = entry.version.snapshot;
  return snapshot ? `Documented snapshot · ${snapshot}` : "Fixed snapshot unconfirmed";
}

export function channelText(entry: CatalogEntry) {
  return entry.channels.map(channel => {
    const listedRate = entry.pricing.some(quote => quote.channel === channel && (quote.inputPerMillion !== undefined || quote.durationRates));
    return !entry.historical && channel !== "Self-hosted" && !listedRate ? `${channel} (rate unconfirmed)` : channel;
  }).join(" · ");
}
