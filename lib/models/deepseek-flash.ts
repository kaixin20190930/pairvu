import type { ModelRecord, PriceQuote, Source } from "./catalog";

export const deepseekFlashSlug = "deepseek-v4-1-flash";
export const deepseekFlashPairSlug = "deepseek-v4-1-flash-vs-deepseek-v3-2";
export const deepseekFlashLegacyPairs = ["deepseek-vs-chatgpt", "kimi-k2-5-vs-deepseek-v3-2"];
export const deepseekFlashChecked = "2026-12-15";
export const deepseekFlashUpdate = "2026-12-14";
export const deepseekFlashMaxOutput = "384K";
export const deepseekFlashPeakHours = "Peak applies Monday–Friday, 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays. All other hours, including weekends and Chinese public holidays, are off-peak.";

export const deepseekFlashSources = {
  pricing: { label: "DeepSeek official API pricing and specifications", url: "https://api-docs.deepseek.com/quick_start/pricing/", accessed: deepseekFlashChecked },
  updates: { label: "DeepSeek December 14 API and model update", url: "https://api-docs.deepseek.com/updates/", accessed: deepseekFlashChecked },
  release: { label: "DeepSeek September 10 family release (Chinese)", url: "https://api-docs.deepseek.com/zh-cn/updates/", accessed: deepseekFlashChecked },
  weights: { label: "DeepSeek official Flash-1214 model card and MIT weights", url: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214", accessed: deepseekFlashChecked },
} satisfies Record<string, Source>;

const hosted = {
  provider: "DeepSeek",
  region: "DeepSeek API",
  currency: "USD",
  accessedAt: deepseekFlashChecked,
  source: deepseekFlashSources.pricing,
} as const;

export const deepseekFlashTariffs = [
  { ...hosted, mode: "Off-peak", inputPerMillion: 0.15, cachedInputPerMillion: 0.003, outputPerMillion: 0.60, detailsHref: `/models/${deepseekFlashSlug}#api-pricing` },
  { ...hosted, mode: "Peak", inputPerMillion: 0.30, cachedInputPerMillion: 0.006, outputPerMillion: 1.20 },
] satisfies PriceQuote[];

export const deepseekFlashModel: ModelRecord = {
  slug: deepseekFlashSlug,
  name: "DeepSeek V4.1 Flash-1214",
  provider: "DeepSeek",
  lifecycle: "Current",
  lifecycleSource: deepseekFlashSources.updates,
  releaseDate: "2026-09-10 (V4.1 Flash family)",
  openWeights: true,
  parameters: "Architecture total and active parameter counts unverified",
  contextTokens: 1000000,
  modelId: "deepseek-flash",
  aliases: ["deepseek-v4-flash", "deepseek-v4-flash-vision-exp"],
  availabilityStatus: "Current DeepSeek API version since the 2026-12-14 update",
  summary: "DeepSeek-V4.1-Flash-1214 is the current V4.1 Flash version served as deepseek-flash, with a 1M context window, 384K maximum output and native visual input.",
  sources: Object.values(deepseekFlashSources),
  pricing: [
    ...deepseekFlashTariffs,
    {
      provider: "Self-hosted", region: "User-selected", currency: "USD", mode: "Open weights / self-hosted",
      accessedAt: deepseekFlashChecked, note: "Infrastructure-dependent. The hosted rates apply to DeepSeek API calls.",
      source: deepseekFlashSources.weights,
    },
  ],
  modality: "Text and image input, text output",
  licenseAndWeights: "Downloadable weights, MIT according to DeepSeek’s official model card",
  accessAndDeployment: "DeepSeek API (deepseek-flash) or self-hosting with downloadable weights",
};

export const deepseekFlashComparison = {
  slug: deepseekFlashPairSlug,
  a: deepseekFlashSlug,
  b: "deepseek-v3-2",
  verdict: "Choose Flash-1214 when you need a documented hosted endpoint, native image input or a 1M context window. Consider V3.2 for an existing text-only self-hosted workflow that already meets your requirements. Its current hosted access and pricing are unconfirmed, so there is no verified hosted cost comparison. No shared harness establishes a quality winner for these exact versions.",
} as const;

export const deepseekFlashModelSeo = {
  title: "DeepSeek V4.1 Flash-1214: Pricing, Specs & API",
  h1: "DeepSeek V4.1 Flash-1214: pricing, specs and API access",
  description: "DeepSeek V4.1 Flash-1214 API pricing, 1M context, 384K max output, vision support and API model name. Compare peak and off-peak rates with official sources.",
};

export const deepseekFlashComparisonSeo = {
  title: "DeepSeek V4.1 Flash-1214 vs DeepSeek-V3.2: Specs & Availability",
  h1: "DeepSeek V4.1 Flash-1214 vs DeepSeek-V3.2",
  description: "Compare DeepSeek V4.1 Flash-1214 and DeepSeek-V3.2 on context, pricing, vision, API access and deployment. V3.2 availability is unconfirmed; no unsupported quality ranking.",
  subtitle: "Flash-1214 has a documented hosted endpoint, native image input and a 1M context window. DeepSeek-V3.2 has downloadable text-model weights and historical API documentation. Current V3.2 hosted access and price are unconfirmed.",
};
