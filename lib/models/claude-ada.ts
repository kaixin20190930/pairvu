import type { ModelRecord, Source } from "./catalog";
import type { Task } from "./task-choices";

const checked = "2026-12-26";
const source = (label: string, url: string): Source => ({ label, url, accessed: checked });
const claudeDocs = "https://platform.claude.com/docs/en/";
export const claudeSources = {
  launch: source("Anthropic Claude Opus and Sonnet 5.6 announcement", "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6"),
  opus: source("Claude Opus 5.6 overview", claudeDocs + "models/opus-5-6/overview"),
  sonnet: source("Claude Sonnet 5.6 overview", claudeDocs + "models/sonnet-5-6/overview"),
  pricing: source("Claude API pricing", claudeDocs + "about-claude/pricing"),
  status: source("Claude API model deprecations", claudeDocs + "about-claude/model-deprecations"),
  retention: source("Claude API data retention", claudeDocs + "manage-claude/api-and-data-retention"),
  migration: source("Claude Opus 5.6 migration guide", claudeDocs + "models/opus-5-6/migration-guide"),
};
export const opusRetention = "Claude API Opus 5.6 requires 30-day data retention or approved enterprise zero data retention (ZDR). Requests that fail this requirement return HTTP 400.";
export const opusMigration = "Anthropic recommends Claude Opus 5.6 when eligible under its data retention rules. Use Claude Opus 5.5 as the fallback if your organization cannot meet the 5.6 retention requirements. Migration requires an explicit model change, not automatic routing.";
export const claude56 = {
  opus: { slug: "claude-opus-5-6", name: "Claude Opus 5.6", input: 4, cached: 0.20, output: 20, write5m: 5, write1h: 8,
    summary: "Anthropic positions Opus 5.6 for long-running coding agents, complex engineering, knowledge work and visual analysis." },
  sonnet: { slug: "claude-sonnet-5-6", name: "Claude Sonnet 5.6", input: 2, cached: 0.10, output: 10, write5m: 2.5, write1h: 4,
    summary: "Anthropic positions Sonnet 5.6 for everyday coding, data analysis, content and enterprise workflows." },
} as const;
function claudeModel(kind: keyof typeof claude56): ModelRecord {
  const spec = claude56[kind];
  const opus = kind === "opus";
  return {
    slug: spec.slug, modelId: spec.slug, name: spec.name, provider: "Anthropic", releaseDate: "2026-12-21",
    lifecycle: "Current", lifecycleSource: claudeSources.status, openWeights: null, contextTokens: 1_000_000,
    nominalContext: "1M tokens (vendor nominal; exact shared capacity unconfirmed)",
    reportedOutputLimit: "128K tokens (vendor maximum; combined input/output budget unconfirmed)",
    summary: spec.summary, modality: "Text and image inputs; text output",
    availabilityStatus: "Active on the Claude API. Retirement not sooner than 2027-12-21, a lower bound rather than a shutdown date. " +
      (opus ? opusRetention : "Verify account eligibility and data handling before use."),
    accessAndDeployment: "Claude API Standard. Other cloud platforms are listed; check access and prices separately." +
      (opus ? " Microsoft Foundry requires Anthropic hosting. " + opusRetention : ""),
    licenseAndWeights: "Public weights unconfirmed",
    sources: [claudeSources[kind], claudeSources.launch, claudeSources.pricing, claudeSources.status,
      ...(opus ? [claudeSources.retention, claudeSources.migration] : [])],
    pricing: [{
      provider: "Anthropic", region: "Claude API", currency: "USD", mode: "Standard", accessedAt: checked,
      inputPerMillion: spec.input, cachedInputPerMillion: spec.cached, outputPerMillion: spec.output,
      cacheWrite5mPerMillion: spec.write5m, cacheWrite1hPerMillion: spec.write1h, source: claudeSources.pricing,
      note: "Batch base input and output are 50% of Standard. Verify cache billing and other modes separately.",
    }],
  };
}

export const adaSources = {
  launch: source("OpenAI Voyager partner access", "https://openai.com/index/voyager/"),
  safety: source("GPT-Ada system card addendum", "https://deploymentsafety.openai.com/gpt-ada/adherence-to-model-spec"),
  models: source("OpenAI public API catalog", "https://developers.openai.com/api/docs/models"),
  pricing: source("OpenAI public API pricing", "https://developers.openai.com/api/docs/pricing"),
};
export const adaAccess = "Invitation-only preview for enterprise partners vetted by eligibility, region and approved use case. Ordinary account access is unknown.";
const ada: ModelRecord = {
  slug: "gpt-ada", name: "GPT-Ada", provider: "OpenAI", familyName: "Voyager", restrictedAccess: true,
  releaseDate: "Public release date unconfirmed", lifecycle: "Preview", lifecycleSource: adaSources.launch,
  openWeights: null, contextTokens: null, modality: "Text, image and audio inputs; text output",
  summary: "GPT-Ada is the first model offered through OpenAI Voyager. " + adaAccess,
  availabilityStatus: adaAccess, accessAndDeployment: "OpenAI lists Codex, OpenAI API and partner platforms for approved use cases only. Public API ID and general access remain unconfirmed.",
  licenseAndWeights: "Weights and license unconfirmed", sources: Object.values(adaSources),
  pricing: [{ provider: "OpenAI", region: "Voyager partner preview", currency: null, mode: "Invitation-only", accessedAt: checked,
    source: adaSources.pricing, note: "Invitation-only preview. Public rates and billing currency unconfirmed." }],
};
export const claudeAdaModels = [claudeModel("opus"), claudeModel("sonnet"), ada];
export const claudeAdaSeo = {
  "claude-opus-5-6": { title: "Claude Opus 5.6: Standard Prices and Retention Rules", description: "Claude API token and cache tariffs, 1M context, 128K output and Opus 5.6 retention requirements." },
  "claude-sonnet-5-6": { title: "Claude Sonnet 5.6: API Pricing and Limits", description: "Anthropic’s Claude Sonnet 5.6 API rates, context, output and adaptive thinking settings." },
  "gpt-ada": { title: "GPT-Ada: Invitation-only Voyager Preview", description: "OpenAI GPT-Ada modalities, vetted partner access and unknown public API pricing and limits." },
};
export const claudeAdaScopes: Record<string, { source: Source; scope: string }[]> = {
  "claude-opus-5-6": [claudeSources.opus, claudeSources.launch, claudeSources.status, claudeSources.retention, claudeSources.migration].map(source => ({ source, scope: "Claude API" })),
  "claude-sonnet-5-6": [claudeSources.sonnet, claudeSources.launch, claudeSources.status].map(source => ({ source, scope: "Claude API" })),
  "claude-opus-4-5": [claudeSources.status, claudeSources.migration, claudeSources.retention].map(source => ({ source, scope: "Claude API migration" })),
  "gpt-ada": [{ source: adaSources.launch, scope: "Voyager partner access" }, { source: adaSources.safety, scope: "System card" }, { source: adaSources.models, scope: "OpenAI API" }],
};
export const claudeTaskGuidance: Record<string, Record<Task, string>> = Object.fromEntries(Object.values(claude56).map(spec => [spec.slug, {
  coding: spec.summary + " Test repository changes and tool permissions.",
  context: "Validate long-document accuracy and the shared input/output budget before sizing requests.",
  extraction: "Test text and image extraction on representative samples.",
  agents: "Measure tool calls, retries and adaptive thinking costs in the selected workflow.",
  decisions: "Dedicated decision workloads remain unverified.",
  private: "Public weights are unconfirmed. Verify deployment options separately.",
}]));
