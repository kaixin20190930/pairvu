import type { ModelRecord, PriceQuote, Source } from "./catalog";
import type { Task } from "./task-choices";

const checked = "2026-12-26";
const source = (label: string, url: string): Source => ({ label, url, accessed: checked });
export const kimiSources = {
  launch: source("Moonshot AI Kimi K3.2 Flash release", "https://www.kimi.com/news/kimi-k3-2-flash"),
  pricing: source("Kimi API availability and announced pricing", "https://platform.kimi.com/docs/pricing/chat"),
  hosted: source("OpenRouter Kimi K3.2 Flash", "https://openrouter.ai/moonshotai/kimi-k3.2-flash"),
};
export const hySources = {
  launch: source("Tencent Hy model update log", "https://hunyuan.tencent.com/model/hy-model/update-log"),
  weights: source("Tencent Hy4.1 flash weights and model card", "https://huggingface.co/tencent/Hy4.1-flash"),
  hosted: source("OpenRouter Hy4.1 flash rates and provider routes", "https://openrouter.ai/tencent/hy4.1-flash"),
};
export const searchSources = {
  update: source("DeepSeek image search announcement", "https://api-docs.deepseek.com/updates/#search-api-now-supports-image-search"),
  guide: source("DeepSeek Search API guide", "https://api-docs.deepseek.com/guides/search/"),
  pricing: source("DeepSeek Search API pricing", "https://api-docs.deepseek.com/quick_start/pricing/"),
};

// The announcement is deliberately outside pricing: it cannot become a current quote.
export const kimiAnnouncement = {
  currency: "CNY", unit: "1M tokens", input: 2, cachedInput: 0.04, output: 8, write5m: 2, write1h: 4,
  source: kimiSources.pricing,
} as const;
const kimi: ModelRecord = {
  slug: "kimi-k3-2-flash", name: "Kimi K3.2 Flash", provider: "Moonshot AI", releaseDate: "2026-12-25",
  modelId: "moonshotai/kimi-k3.2-flash", nativeApiId: "kimi-k3.2-flash", contextTokens: 1_048_576,
  openWeights: null, lifecycle: "Current", lifecycleSource: kimiSources.launch, sources: Object.values(kimiSources),
  summary: "Moonshot AI’s multimodal model for long documents, code, visual retrieval and frequent agent subtasks.",
  modality: "Text, image and video inputs; text output",
  availabilityStatus: "Kimi Work, Kimi Code, Kimi.com and the app are rolling out in stages. Public Kimi API access is pending.",
  accessAndDeployment: "OpenRouter lists moonshotai/kimi-k3.2-flash. The announced Kimi API ID is kimi-k3.2-flash; direct API launch is pending. Weights are planned, with release date and license unconfirmed.",
  licenseAndWeights: "Weights planned; license and availability unconfirmed",
  pricing: [
    { provider: "OpenRouter", region: "Third-party hosted API", currency: "USD", mode: "OpenRouter · moonshotai/kimi-k3.2-flash",
      accessedAt: checked, inputPerMillion: 0.30, cachedInputPerMillion: 0.006, outputPerMillion: 1.20,
      source: kimiSources.hosted, note: "OpenRouter only. Video input requires base64; reasoning is on by default. No one-hour cache tier is listed. Account access untested." },
    { provider: "Kimi API", region: "Direct service", currency: "CNY", mode: "Announced · launch pending",
      accessedAt: checked, source: kimiSources.pricing, note: "Direct Kimi API pending. Future CNY rates are excluded from current comparisons and estimates." },
  ],
};

const hyLimits = { contextTokens: 1_048_576, maxOutputTokens: 65_536 };
const hyQuote = (mode: string, inputPerMillion: number, cachedInputPerMillion: number, outputPerMillion: number, note: string): PriceQuote => ({
  provider: "OpenRouter", region: "Third-party hosted API", currency: "USD", mode, accessedAt: checked,
  inputPerMillion, cachedInputPerMillion, outputPerMillion, source: hySources.hosted, note,
});
const hy: ModelRecord = {
  slug: "hy4-1-flash", name: "Hy4.1 flash", provider: "Tencent", releaseDate: "2026-12-24",
  modelId: "tencent/hy4.1-flash", nativeWeightId: "tencent/Hy4.1-flash", contextTokens: 1_048_576,
  parameters: "Approx. 220B total / 12B active", openWeights: true, lifecycle: "Current", lifecycleSource: hySources.launch,
  sources: Object.values(hySources), artifacts: [{ format: "tencent/Hy4.1-flash", source: hySources.weights }],
  summary: "Tencent’s multimodal model for frontend development, documents, visual understanding, tool calls and desktop workflows.",
  modality: "Text and image inputs; text output",
  availabilityStatus: "Official weights and OpenRouter listing. Direct Tencent API ID and native-currency pricing unconfirmed.",
  accessAndDeployment: "OpenRouter route tencent/hy4.1-flash or separately released weights. Verify Tencent Hy License terms and deployment restrictions before use.",
  licenseAndWeights: "Tencent Hy License · terms and deployment restrictions unverified",
  pricing: [
    { ...hyQuote("OpenRouter list price · tencent/hy4.1-flash", 0.07, 0.003, 0.281,
      "OpenRouter lists 1,048,576 context tokens and 65,536 maximum output tokens. Provider discounts are separate observations."), hostedLimits: hyLimits },
    hyQuote("OpenRouter · Tencent Cloud route · 50% discount", 0.035, 0.0015, 0.1405,
      "Observed December 26, 2026 on this OpenRouter route. Discount expiry undisclosed. Verify the applicable price before use."),
    hyQuote("OpenRouter · DeepInfra route · 20% discount", 0.056, 0.0024, 0.2248,
      "Observed December 26, 2026 on this OpenRouter route. Discount expiry undisclosed. Verify the applicable price before use."),
    { provider: "Self-hosted", region: "User-selected", currency: "USD", mode: "Infrastructure", accessedAt: checked,
      source: hySources.weights, note: "Self-hosting costs depend on infrastructure. Verify deployment restrictions under the Tencent Hy License." },
  ],
};

export const flashIntakeModels = [kimi, hy];
export const flashIntakeSeo = {
  [kimi.slug]: { title: "Kimi K3.2 Flash: OpenRouter Pricing and Kimi API Status", description: "Moonshot AI release, multimodal inputs, OpenRouter USD rates and announced future Kimi API CNY prices." },
  [hy.slug]: { title: "Tencent Hy4.1 flash: Weights, OpenRouter Rates and Discounts", description: "Tencent Hy4.1 flash specifications, weight license status, OpenRouter list prices and observed provider discounts." },
};
export const flashSourceScopes = {
  [kimi.slug]: [{ source: kimiSources.launch, scope: "Moonshot AI release" }],
  [hy.slug]: [{ source: hySources.launch, scope: "Tencent release" },
    { source: hySources.hosted, scope: "OpenRouter · Tencent Cloud route" },
    { source: hySources.hosted, scope: "OpenRouter · DeepInfra route" }],
};
export const flashTaskGuidance: Record<string, Record<Task, string>> = {
  [kimi.slug]: {
    coding: "Test repository edits and execution in the selected Kimi product or OpenRouter route.",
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
