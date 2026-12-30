import type { ModelRecord, PriceQuote, Source } from "./catalog";
import type { Task } from "./task-choices";

const checked = "2026-12-26";
const source = (label: string, url: string): Source => ({ label, url, accessed: checked });
export const kimiSources = {
  launch: source("Moonshot AI Kimi K3.2 Flash release", "https://www.kimi.com/news/kimi-k3-2-flash"),
  pricing: { label: "Kimi API billing rules; Flash write rates unconfirmed", url: "https://platform.kimi.com/docs/pricing/chat", accessed: "2026-12-30" },
  models: { label: "Kimi API model catalog", url: "https://platform.kimi.com/docs/models", accessed: "2026-12-30" },
  direct: { label: "Kimi K3.2 Flash direct API guide and rates", url: "https://platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart", accessed: "2026-12-30" },
  cache: { label: "Kimi context caching and TTL", url: "https://platform.kimi.com/docs/guide/context-caching", accessed: "2026-12-30" },
  hosted: source("OpenRouter Kimi K3.2 Flash", "https://openrouter.ai/moonshotai/kimi-k3.2-flash"),
};
export const hySources = {
  launch: source("Tencent Hy model update log", "https://hunyuan.tencent.com/model/hy-model/update-log"),
  weights: source("Tencent Hy4.1 flash weights and model card", "https://huggingface.co/tencent/Hy4.1-flash"),
  tokenhub: { label: "Tencent TokenHub Guangzhou prices", url: "https://cloud.tencent.com/document/product/1823/130055", accessed: "2026-12-30" },
  hosted: source("OpenRouter Hy4.1 flash rates and provider routes", "https://openrouter.ai/tencent/hy4.1-flash"),
};
export const searchSources = {
  update: source("DeepSeek image search announcement", "https://api-docs.deepseek.com/updates/#search-api-now-supports-image-search"),
  guide: source("DeepSeek Search API guide", "https://api-docs.deepseek.com/guides/search/"),
  pricing: source("DeepSeek Search API pricing", "https://api-docs.deepseek.com/quick_start/pricing/"),
};

// Original announcement retained as history; cache-write amounts are not verified current rates.
// Continuity: focus-20261228-kimi-k3-2-flash-api-v1 / KIMI-DIRECT-20261228-193742-v1.
// Current execution authorization and reconfirmation do not overwrite historical review status.
export const kimiAnnouncement = {
  currency: "CNY", unit: "1M tokens", input: 2, cachedInput: 0.04, output: 8, write5m: 2, write1h: 4,
  source: { ...kimiSources.pricing, label: "Historical Kimi announced rates; not verified current write fees", accessed: checked },
} as const;
const kimi: ModelRecord = {
  slug: "kimi-k3-2-flash", name: "Kimi K3.2 Flash", provider: "Moonshot AI", releaseDate: "2026-12-25",
  reportedOutputLimit: "max_completion_tokens defaults to 131072 and accepts up to 1048576; shared context applies, not guaranteed output",
  modelId: "moonshotai/kimi-k3.2-flash", nativeApiId: "kimi-k3.2-flash", contextTokens: 1_048_576,
  openWeights: null, lifecycle: "Current", lifecycleSource: kimiSources.launch, sources: Object.values(kimiSources),
  summary: "Moonshot AI’s multimodal model for long documents, code, visual retrieval and frequent agent subtasks.",
  modality: "Text, image and video inputs; text output",
  availabilityStatus: "Direct Kimi API documented as available with account balance and tier-based limits; actual account access untested. Kimi products have staged access.",
  accessAndDeployment: "OpenRouter lists moonshotai/kimi-k3.2-flash. Direct Kimi API documents kimi-k3.2-flash at api.moonshot.cn/v1; balance and account-tier limits apply. Actual calls untested. Weights are planned, with release date and license unconfirmed.",
  licenseAndWeights: "Weights planned; license and availability unconfirmed",
  pricing: [
    { provider: "OpenRouter", region: "Third-party hosted API", currency: "USD", mode: "OpenRouter · moonshotai/kimi-k3.2-flash",
      accessedAt: checked, inputPerMillion: 0.30, cachedInputPerMillion: 0.006, outputPerMillion: 1.20,
      source: kimiSources.hosted, note: "OpenRouter only. Video input requires base64; reasoning is on by default. No one-hour cache tier is listed. Account access untested." },
    { provider: "Kimi API", region: "Direct service", currency: "CNY", mode: "Standard direct API · full-context uniform rate",
      accessedAt: "2026-12-30", inputPerMillion: 2, cachedInputPerMillion: 0.04, outputPerMillion: 8, source: kimiSources.direct, note: "Current documented rates. Cache-write fees remain unverified; default 5m / optional 1h TTL does not establish prices. No complete total or cross-channel price winner. Account access untested." },
  ],
};

const hyLimits = { contextTokens: 1_048_576, maxOutputTokens: 65_536 };
const hyQuote = (mode: string, inputPerMillion: number, cachedInputPerMillion: number, outputPerMillion: number, note: string): PriceQuote => ({
  provider: "OpenRouter", region: "Third-party hosted API", currency: "USD", mode, accessedAt: checked,
  inputPerMillion, cachedInputPerMillion, outputPerMillion, source: hySources.hosted, note,
});
const hy: ModelRecord = {
  slug: "hy4-1-flash", name: "Hy4.1 flash", provider: "Tencent", releaseDate: "2026-12-24",
  modelId: "tencent/hy4.1-flash", nativeApiId: "hy4-flash", nativeWeightId: "tencent/Hy4.1-flash", contextTokens: 1_048_576,
  parameters: "Approx. 220B total / 12B active", openWeights: true, lifecycle: "Current", lifecycleSource: hySources.launch,
  sources: Object.values(hySources), artifacts: [{ format: "tencent/Hy4.1-flash", source: hySources.weights }],
  summary: "Tencent’s multimodal model for frontend development, documents, visual understanding, tool calls and desktop workflows.",
  modality: "Text and image inputs; text output",
  availabilityStatus: "Official weights, OpenRouter listing and Tencent TokenHub Guangzhou rates documented; account access untested.",
  accessAndDeployment: "Tencent TokenHub Guangzhou call ID hy4-flash, OpenRouter route tencent/hy4.1-flash or separately released weights. Other regions and account access untested. Verify Tencent Hy License terms and deployment restrictions before use.",
  licenseAndWeights: "Tencent Hy License · terms and deployment restrictions unverified",
  pricing: [
    { ...hyQuote("OpenRouter list price · tencent/hy4.1-flash", 0.07, 0.003, 0.281,
      "OpenRouter lists 1,048,576 context tokens and 65,536 maximum output tokens. Provider discounts are separate observations."), hostedLimits: hyLimits },
    hyQuote("OpenRouter · Tencent Cloud route · 50% discount", 0.035, 0.0015, 0.1405,
      "Observed December 26, 2026 on this OpenRouter route. Discount expiry undisclosed. Verify the applicable price before use."),
    hyQuote("OpenRouter · DeepInfra route · 20% discount", 0.056, 0.0024, 0.2248,
      "Observed December 26, 2026 on this OpenRouter route. Discount expiry undisclosed. Verify the applicable price before use."),
    { provider: "Tencent TokenHub", region: "Guangzhou", currency: "CNY", mode: "Standard · hy4-flash", accessedAt: "2026-12-30", inputPerMillion: 0.5, cachedInputPerMillion: 0.02, outputPerMillion: 2, source: hySources.tokenhub, note: "Cache-write columns show a dash, not a verified zero price. No Singapore rate or request/output limit inferred. Account access untested." },
    { provider: "Self-hosted", region: "User-selected", currency: "USD", mode: "Infrastructure", accessedAt: checked,
      source: hySources.weights, note: "Self-hosting costs depend on infrastructure. Verify deployment restrictions under the Tencent Hy License." },
  ],
};

export const flashIntakeModels = [kimi, hy];
export const flashIntakeSeo = {
  [kimi.slug]: { title: "Kimi K3.2 Flash: Direct API and OpenRouter Pricing", description: "Current Kimi K3.2 Flash direct API and OpenRouter rates, account conditions, cache-write uncertainties and documented limits." },
  [hy.slug]: { title: "Hy4.1 Flash: TokenHub and OpenRouter API Pricing", description: "Compare Hy4.1 Flash IDs and channel-specific rates: Tencent TokenHub in Guangzhou, OpenRouter routes, weights and access limits." },
};
export const flashSourceScopes = {
  [kimi.slug]: [{ source: kimiSources.launch, scope: "Moonshot AI release" }, ...[kimiSources.models, kimiSources.direct, kimiSources.cache].map(source => ({ source, scope: "Direct Kimi API documentation; account access untested" }))],
  [hy.slug]: [{ source: hySources.launch, scope: "Tencent release" }, { source: hySources.tokenhub, scope: "Tencent TokenHub Guangzhou; account access untested" },
    { source: hySources.hosted, scope: "OpenRouter · Tencent Cloud route" },
    { source: hySources.hosted, scope: "OpenRouter · DeepInfra route" }],
};
export const flashTaskGuidance: Record<string, Record<Task, string>> = {
  [kimi.slug]: {
    coding: "Test repository edits and execution in the selected direct Kimi API or OpenRouter route; actual access remains untested.",
    context: "Validate long-document retrieval and output budgets against the listed 1,048,576-token window.",
    extraction: "Test text, image and video retrieval and field accuracy. OpenRouter video input requires base64.",
    agents: "Measure frequent subtasks, tool permissions and reasoning costs on the selected channel.",
    decisions: "Dedicated decision workloads remain unverified.",
    private: "Weights are planned. Release timing, license and private deployment remain unconfirmed.",
  },
  [hy.slug]: {
    coding: "Validate frontend changes with representative browser and repository tests.",
    context: "Check document coverage and actual shared limits on the selected route.",
    extraction: "Evaluate visual understanding and field accuracy on text and image samples.",
    agents: "Test tool calls and desktop actions with constrained permissions and route-specific costs.",
    decisions: "Dedicated decision workloads remain unverified.",
    private: "Verify the Tencent Hy License terms, deployment restrictions and hardware requirements before local use.",
  },
};
