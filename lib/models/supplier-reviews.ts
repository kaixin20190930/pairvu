import type { ModelRecord, Source } from "./catalog";

// A review covers only the named channel and scope. Original field dates stay on the catalog.
type ReviewState = "verified" | "pending" | "historical" | "expired" | "conflict";
type Review = {
  state: ReviewState;
  scope: string;
  source: Source;
  due: string;
  endsBefore?: string;
};
const review20261218 = { checked: "2026-12-18", due: "2026-12-21" };
const claude = {
  label: "Anthropic Claude API lifecycle",
  url: "https://platform.claude.com/docs/en/about-claude/model-deprecations",
};
const glm = { label: "GLM-5 API and context", url: "https://docs.z.ai/guides/llm/glm-5" };
export const geminiCacheChange = {
  effective: "2027-01-12",
  scope: "Gemini 4 on the Gemini API, including Carbon and Neon: Standard, Flex and Priority; Batch excepted for now. Cache writes will cost 1.25× the applicable base input rate. Reads stay at 0.05×. Writes can be disabled. Batch is unchanged.",
  source: { label: "Google cache pricing notice", url: "https://aistudio.google.com/docs/caching#gemini-4-caching-pricing-changes", accessed: "2026-12-30" },
};

type ReviewPlan = {
  scope: string;
  state?: ReviewState;
  source?: "model" | "policy" | Pick<Source, "url" | "label">;
  checked?: string;
  due?: string;
  endsBefore?: string;
};
const openai = { scope: "OpenAI API model listing, window and Standard rates. Confirm account eligibility.", source: "model" } as const;
const anthropic = { scope: "Active on the Claude API. Check the selected billing tier.", source: claude };
const beijing = { scope: "Alibaba Model Studio hosted pricing in Beijing. Verify regional access and input tier." };

const verified20261227 = { checked: "2026-12-27", due: "2027-01-03" };
const pending20261227 = { checked: "2026-12-27", due: "2026-12-28" };
const routing20261227 = { checked: "2026-12-27", due: "2026-12-31" };

// Explicit membership avoids inheriting a review just by matching a developer or family.
const hosted: Record<string, ReviewPlan> = {
  "claude-opus-5-6": { checked: "2026-12-26", due: "2027-01-02", scope: "Claude API Standard. Verify 30-day retention or approved enterprise ZDR before use." },
  "claude-sonnet-5-6": { checked: "2026-12-26", due: "2027-01-02", scope: "Claude API Standard. Check account access and data handling." },
  "gpt-ada": { checked: "2026-12-26", due: "2027-01-02", source: "policy", state: "pending", scope: "Invitation-only Voyager preview. Vetted partner, region and use-case approval required." },
  "kimi-k3-2-flash": { checked: "2026-12-30", due: "2027-01-02", scope: "OpenRouter listed rates only. Direct Kimi API documented available with CNY rates and unknown cache-write fees; weights pending. Verify account access." },
  "hy4-1-flash": { checked: "2026-12-30", due: "2027-01-02", scope: "OpenRouter list price and provider discounts observed December 26. Expiry undisclosed. TokenHub Guangzhou hy4-flash CNY rates documented; account access untested." },
  "mistral-5-nano": { state: "pending", source: "model", checked: "2026-12-21", due: "2026-12-28", scope: "Mistral API public preview and published Standard base quote. Verify account, region and request limits." },
  "mistral-5-flash": { state: "pending", source: "model", checked: "2026-12-21", due: "2026-12-28", scope: "Mistral API public preview and published Standard base quote. Verify account, region and request limits." },
  "intellect-4": { checked: "2026-12-21", due: "2026-12-28", scope: "OpenRouter exact paid INTELLECT-4 route and published tariff. Direct Prime Inference price, free-route conditions and actual access unverified." },
  "gpt-6-3-astra": { ...verified20261227, ...openai },
  "gpt-6-2-astra": { ...verified20261227, ...openai },
  "gpt-6-astra": { ...verified20261227, ...openai },
  "gpt-6-2-sol": { ...verified20261227, ...openai },
  "gpt-6-luna": { ...verified20261227, ...openai },
  "gpt-6-1-terra": { ...verified20261227, ...openai },
  "gpt-5-2": { ...verified20261227, ...openai },
  "claude-opus-5-5": { checked: "2026-12-30", due: "2027-01-03", scope: "Active Legacy on the Claude API; still selectable. Verify account access and billing tier.", source: { label: "Claude Opus 5.5 lifecycle", url: "https://platform.claude.com/docs/en/models/opus-5-5/overview" } },
  "claude-sonnet-5-5": { ...verified20261227, ...anthropic },
  "claude-haiku-5-5": { ...verified20261227, ...anthropic },
  "fable-5-2": { ...verified20261227, ...anthropic },
  "claude-opus-4-5": { state: "historical", source: "policy", checked: "2026-12-26", due: "2027-01-02", scope: "Deprecated on the Claude API. Tentative retirement 2027-01-22. Prefer Opus 5.6 if retention-eligible; otherwise review Opus 5.5." },
  "gemini-4-argon": { ...routing20261227, state: "historical", source: "policy", scope: "Gemini Developer API forwards existing projects to Carbon and blocks new projects." },
  "gemini-4-carbon": { ...verified20261227, scope: "Paid Gemini Developer API Standard rate and migration target." },
  "gemini-4-neon": { ...verified20261227, scope: "Gemini API paid tier, Standard rates and window." },
  "gemini-3-1-pro-preview": { ...pending20261227, state: "pending", source: "model", scope: "Gemini API Preview. Confirm endpoint continuity before use." },
  "gemini-decision-2": { ...pending20261227, state: "pending", source: "policy", scope: "Google Decisions API Preview. Check eligibility and data residency." },
  "nemotron-3-5-decision": { ...verified20261227, scope: "DeepInfra third-party NVFP4 decision inference. Input-only billing." },
  "amazon-ergo": { ...verified20261227, scope: "Active on Amazon Bedrock. Global is the first quote. US cross-Region has separate rates." },
  "deepseek-v4-1-flash": { ...verified20261227, scope: "DeepSeek Flash-1214 pricing. Check peak hours and cache status." },
  "deepseek-v3-2": { ...pending20261227, state: "pending", scope: "DeepSeek lists newer API versions. Verify a V3.2 endpoint and exact rate." },
  "kimi-k2-5": { ...pending20261227, state: "pending", scope: "Kimi K2 is restricted to existing users with retirement planned by end of December 2026. Exact rate unconfirmed." },
  "minimax-m2-1": { ...pending20261227, state: "pending", scope: "MiniMax lists newer rates. Confirm M2.1 access and its own price." },
  "qwen3-8-27b": { ...verified20261227, ...beijing },
  "qwen3-8-2-4t-a95b": { ...verified20261227, ...beijing },
  "qwen3-5-397b-a17b": { ...verified20261227, ...beijing },
  "qwen3-8b": { ...pending20261227, state: "pending", scope: "Beijing LoRA custom deployment only. No ordinary base-model API rate confirmed." },
  "qwen-4-max-preview": { ...routing20261227, state: "historical", source: "policy", scope: "Alibaba Model Studio retired the Preview ID and forwards it to Qwen4-Max." },
  "glm-5": { ...verified20261227, scope: "Z.ai international API listing and published window.", source: glm },
  "mai-code-2-flash": { ...pending20261227, state: "pending", endsBefore: "2027-05-17", scope: "GitHub Copilot promotional credits only. Verify Foundry preview access and pricing separately." },
  "gpt-live-1-2": { checked: "2026-12-20", due: "2026-12-27", scope: "OpenAI Live Sessions published duration tariff; account eligibility and calls unverified." },
  "muse-glimmer-1-5": { checked: "2026-12-20", due: "2026-12-27", scope: "DeepInfra third-party hosted token rates; verify service limits and access." },
  "muse-wonder": { ...pending20261227, state: "pending", scope: "Meta Model API Preview, Standard only. Check location restrictions." },
};

type WeightReview = { checked: string; due: string; path?: string; state?: ReviewState; endsBefore?: string };
const downloads: Record<string, WeightReview> = {
  "hy4-1-flash": { checked: "2026-12-26", due: "2027-01-02" },
  "mistral-5-nano": { checked: "2026-12-21", due: "2026-12-28" },
  "mistral-5-flash": { checked: "2026-12-21", due: "2026-12-28" },
  "intellect-4": { checked: "2026-12-21", due: "2026-12-28" },
  "muse-glimmer-1-5": { checked: "2026-12-20", due: "2026-12-27" },
  "deepseek-v3-2": { ...review20261218, path: "deepseek-ai/DeepSeek-V3.2" },
  "minimax-m2-1": { ...review20261218, path: "MiniMaxAI/MiniMax-M2.1" },
  "glm-5": { ...review20261218, path: "zai-org/GLM-5/tree/main" },
  "amazon-ergo": review20261218, "nemotron-3-5-decision": review20261218,
  "deepseek-v4-1-flash": review20261218, "kimi-k2-5": review20261218,
  "qwen3-8b": review20261218, "qwen3-8-27b": review20261218,
  "qwen3-8-2-4t-a95b": review20261218, "qwen3-5-397b-a17b": review20261218,
};

export function supplierReviews(m: ModelRecord) {
  const plan: ReviewPlan | undefined = hosted[m.slug];
  const quote = m.pricing[0];
  const source = plan?.source === "policy" ? m.lifecycleSource : plan?.source === "model" ? m.sources[0]
    : plan?.source ?? quote.source;
  const service: Review | undefined = plan && source && {
    state: plan.state ?? "verified", scope: plan.scope,
    source: { ...source, accessed: plan.checked ?? review20261218.checked },
    due: plan.due ?? review20261218.due, endsBefore: plan.endsBefore ?? quote.endsBefore,
  };
  const download = downloads[m.slug];
  const path = download?.path;
  const owner = path ? { label: m.name + " official weights", url: "https://huggingface.co/" + path }
    : m.artifacts?.[0]?.source ?? m.sources.find(s => s.url.startsWith("https://huggingface.co/"));
  const weights: Review | undefined = m.openWeights && download && owner ? {
    state: download.state ?? "verified", endsBefore: download.endsBefore, scope: "Owner weight release. Verify license and local runtime requirements.",
    source: { ...owner, accessed: download.checked }, due: download.due,
  } : undefined;
  const notice = m.slug === "gemini-4-carbon" || m.slug === "gemini-4-neon" ? geminiCacheChange : undefined;
  return { service, weights, notice };
}
