import type { CatalogEntry } from "./identity";
import { calculateTextCost } from "./text-billing";

export const comparisonChecked = "2026-12-30";
export const decemberComparisonSources = {
  opus: { label: "Claude Opus 5.6 overview", url: "https://platform.claude.com/docs/en/models/opus-5-6/overview", accessed: comparisonChecked },
  legacy: { label: "Claude Opus 5.5 active Legacy status", url: "https://platform.claude.com/docs/en/models/opus-5-5/overview", accessed: comparisonChecked },
  sonnet: { label: "Claude Sonnet 5.6 overview", url: "https://platform.claude.com/docs/en/models/sonnet-5-6/overview", accessed: comparisonChecked },
  pricing: { label: "Claude API Standard, cache and mode prices", url: "https://platform.claude.com/docs/en/about-claude/pricing", accessed: comparisonChecked },
  migration: { label: "Claude Opus 5.6 migration requirements", url: "https://platform.claude.com/docs/en/models/opus-5-6/migration-guide", accessed: comparisonChecked },
  astra: { label: "GPT-6.3 Astra API limits and whole-request pricing", url: "https://developers.openai.com/api/docs/models/gpt-6.3-astra", accessed: comparisonChecked },
};

export const decemberComparisons = [
  { slug: "claude-opus-5-6-vs-claude-opus-5-5", a: "claude-opus-5-6", b: "claude-opus-5-5", verdict: "Evaluate Opus 5.6 for new work when retention and request compatibility fit. Keep active Legacy Opus 5.5 for constrained or not-yet-validated workflows. Equal Standard token rates do not establish equal task costs or authorize an automatic migration." },
  { slug: "claude-opus-5-6-vs-claude-sonnet-5-6", a: "claude-opus-5-6", b: "claude-sonnet-5-6", verdict: "Test whether Opus justifies its higher listed rates through task success, retries and review effort. Sonnet has half the Standard token price; neither that fact nor vendor positioning establishes the best model for every task." },
  { slug: "claude-opus-5-6-vs-gpt-6-3-astra", a: "claude-opus-5-6", b: "gpt-6-3-astra", verdict: "Choose an evaluation around your existing API, input formats, tools, retention and cache usage. Opus lists lower Standard text-token prices; Astra documents direct audio input and distinct request limits. No controlled quality or speed winner is established for this pair." },
] as const;

export const decemberComparisonSeo = {
  "claude-opus-5-6-vs-claude-opus-5-5": {
    title: "Opus 5.6 vs 5.5: Same Price, Migration and When to Switch",
    h1: "Claude Opus 5.6 vs Claude Opus 5.5",
    subtitle: "Claude API Standard · active Latest and active Legacy · official facts checked December 30, 2026; no Pairvu performance test.",
    description: "Compare Opus 5.6 and 5.5 at the same Standard token rates, including Legacy status, data retention and API migration limits.",
  },
  "claude-opus-5-6-vs-claude-sonnet-5-6": {
    title: "Opus 5.6 vs Sonnet 5.6: Pricing, Task Fit and Limits",
    h1: "Claude Opus 5.6 vs Claude Sonnet 5.6",
    subtitle: "Exact Claude API 5.6 models · Standard token and cache prices · official facts checked December 30, 2026; task outcomes untested.",
    description: "Compare Opus and Sonnet 5.6 Standard prices, cache charges, task selection and access limits without assuming equal task costs.",
  },
  "claude-opus-5-6-vs-gpt-6-3-astra": {
    title: "Opus 5.6 vs GPT-6.3 Astra: Pricing, Context and Migration",
    h1: "Claude Opus 5.6 vs GPT-6.3 Astra",
    subtitle: "Claude API and OpenAI API · Standard text billing and migration constraints · official facts checked December 30, 2026.",
    description: "Compare Opus 5.6 and GPT-6.3 Astra API rates, whole-request long-context pricing, cache retention, modalities and migration limits.",
  },
};

export const isDecemberComparison = (slug: string) => decemberComparisons.some(pair => pair.slug === slug);

/** Illustrative uncached text arithmetic, not a request, full bill or success-cost estimate. */
export function comparisonExample(model: CatalogEntry, input: number, output: number) {
  if (model.slug === "gpt-6-3-astra") {
    return calculateTextCost({ uncachedInput: input, output, cacheRead: 0, cacheWrite30m: 0, cacheWrite12h: 0 }, "Standard").models[0].total;
  }
  const quote = model.pricing[0];
  if (model.provider !== "Anthropic" || quote.currency !== "USD" || quote.inputPerMillion === undefined || quote.outputPerMillion === undefined) throw Error("Unsupported worked example");
  if (!Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0 || input + output > 1_000_000 || output > 128_000) throw Error("Example exceeds conservative shared context/output bounds");
  return (input * quote.inputPerMillion + output * quote.outputPerMillion) / 1e6;
}
