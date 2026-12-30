import type { PriceQuote, Source } from "./catalog";
import type { CatalogEntry } from "./identity";
import { fableStandardTextRates } from "./december-astra";
import { deepseekFlashPeakHours, deepseekFlashSlug, deepseekFlashTariffs } from "./deepseek-flash";
import { efficientSpecs, isEfficient } from "./efficient-models";
import { gpt6Specs, isGpt6 } from "./openai-gpt6";
import { neonCachedInputRate } from "./november-launches";
import { textBilling, tokenFields, type TextMode, type TextUsage, type TokenField } from "./text-billing";

export const workloadModes = ["Standard", "Fast", "Batch", "Flex"] as const;
export type WorkloadMode = TextMode | "Flex";
export type DeepSeekPeriod = "" | "Peak" | "Off-peak";
export const workloadFields = ["requests", ...tokenFields] as const;
export type Workload = TextUsage & { requests: number };
export type WorkloadInput = Record<typeof workloadFields[number], string>;
type Rates = readonly [number, number, number | null, number | null, number];
type Tariff =
  | { kind: "openai"; short: Rates; long: Rates; flex: boolean }
  | { kind: "deepseek"; peak: Rates; offPeak: Rates }
  | { kind: "gemini"; rates: Rates }
  | { kind: "fable"; rates: Rates };

type Review = CatalogEntry["reviews"]["service"];
export type WorkloadRecord = {
  id: string; name: string; status: string; historical: boolean; decision: boolean;
  currency: PriceQuote["currency"]; provider: string; scope: string; context: number | null; duration?: true; nominalContext?: string; quoteInput?: number; quoteOutput?: number;
  source: Source; priceDate: string; startsOn?: string; endsBefore?: string;
  review: Review; notice?: CatalogEntry["reviews"]["notice"];
  tariff?: Tariff; unsupportedReason: string;
};

// The original text calculator already holds the exact Astra 6.3 rates and the shared category order.
function gpt6Tariff(id: string): Tariff | undefined {
  if (id === "gpt-6-3-astra") return { kind: "openai", short: textBilling.astra.short, long: textBilling.astra.long, flex: false };
  if (id === "gpt-6-2-sol") return { kind: "openai", short: textBilling.sol.short, long: textBilling.sol.long, flex: false };
  if (isGpt6(id)) {
    const r = gpt6Specs[id];
    return { kind: "openai", short: [r.input, r.cached, r.write30, r.write12, r.output], long: [r.input * 2, r.cached * 2, r.write30 * 2, r.write12 * 2, r.output * 1.5], flex: false };
  }
  if (isEfficient(id)) {
    const order = (v: readonly [number, number, number, number, number]): Rates => [v[0], v[2], v[3], v[4], v[1]];
    return { kind: "openai", short: order(efficientSpecs[id].base), long: order(efficientSpecs[id].long), flex: true };
  }
}

function tariffFor(model: CatalogEntry): Tariff | undefined {
  const id = model.id;
  const quote = model.pricing[0];
  if (id === deepseekFlashSlug) {
    const [offPeak, peak] = deepseekFlashTariffs;
    const rates = (r: typeof peak): Rates => [r.inputPerMillion, r.cachedInputPerMillion, null, null, r.outputPerMillion];
    return { kind: "deepseek", offPeak: rates(offPeak), peak: rates(peak) };
  }
  if (id === "gemini-4-neon" || id === "gemini-4-carbon") {
    const read = id === "gemini-4-neon" ? neonCachedInputRate : quote.cachedInputPerMillion;
    if (quote.inputPerMillion !== undefined && quote.outputPerMillion !== undefined && read !== undefined) {
      return { kind: "gemini", rates: [quote.inputPerMillion, read, null, null, quote.outputPerMillion] };
    }
  }
  if (id === "fable-5-2") return { kind: "fable", rates: [fableStandardTextRates.input, fableStandardTextRates.cacheRead, null, null, fableStandardTextRates.output] };
  return gpt6Tariff(id);
}

// Serialize the public facts needed for local arithmetic, leaving the full catalog on the server.
export function workloadRecord(model: CatalogEntry): WorkloadRecord {
  const quote = model.pricing[0];
  const unsupportedReason = model.restrictedAccess ? "Invitation-only preview. Public rates and limits are unknown; no cost estimate is available."
    : model.id === "claude-opus-5-6" || model.id === "claude-sonnet-5-6" ? "Claude API Standard rates are listed. The estimator does not cover 5-minute or 1-hour cache writes or unverified shared request limits. Check access and retention requirements."
    : quote.durationRates ? "This model is priced by Live Sessions duration (USD/min, billed per second). A text-token workload cannot estimate this tariff."
    : model.id === "kimi-k3-2-flash" ? "OpenRouter token rates are listed, but request limits and cache-write conditions are unverified. Current direct Kimi API CNY rates are documented, but cache-write fees are unknown; no complete total or cross-channel price winner is inferred."
    : model.id === "hy4-1-flash" ? "OpenRouter provider discounts have undisclosed expiry. Request and cache-write conditions are unverified; no channel estimate is available."
    : model.id === "mistral-5-nano" || model.id === "mistral-5-flash" ? "Standard public-preview rates are listed, but exact combined context, request caps and cache conditions are unverified. No text-token estimate is available."
    : model.id === "intellect-4" ? "OpenRouter paid rates and channel limits are listed. Exact request acceptance and cache-write conditions for that route are unverified; Prime Inference and free-route prices are outside the estimator."
    : model.id === "muse-glimmer-1-5" ? "DeepInfra hosted token rates are published, but exact hosted request/output limits and cache-write conditions are unconfirmed in this estimator."
    : model.id === "claude-haiku-5-5" ? "Complete cache and request-limit conditions for both Haiku prompt-length tiers are unavailable in this estimator."
    : model.id === "amazon-ergo" ? "The Bedrock Global and US cross-Region profiles require separate channel, cache and mode conditions. No regional rate is assumed."
    : "The exact current text-request limits, processing modes or cache tariffs are not covered by this estimator.";
  return {
    id: model.id, name: model.name, status: model.status, historical: model.historical,
    decision: model.task === "Decision", currency: quote.currency, provider: quote.provider, scope: `${quote.channel} · ${quote.region}`,
    quoteInput: quote.inputPerMillion, quoteOutput: quote.outputPerMillion,
    context: model.contextTokens, ...(quote.durationRates ? { duration: true as const } : {}), ...(model.nominalContext ? { nominalContext: model.nominalContext } : {}), source: quote.source, priceDate: quote.accessedAt, startsOn: quote.startsOn,
    endsBefore: quote.endsBefore, review: model.reviews.service, notice: model.reviews.notice,
    tariff: tariffFor(model), unsupportedReason,
  };
}

function workloadError(workload: Workload): string | null {
  if (workloadFields.some(field => !Number.isSafeInteger(workload[field]) || workload[field] < 0)) return "Enter finite nonnegative whole numbers for all counts.";
  const total = tokenFields.reduce((sum, field) => sum + workload[field], 0);
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(total * workload.requests)) return "The request or monthly token count exceeds the supported integer range.";
  return null;
}

export function parseWorkload(input: WorkloadInput): { usage: Workload } | { error: string } {
  if (workloadFields.some(field => typeof input[field] !== "string" || !/^\d+$/.test(input[field].trim()))) return { error: "Enter a whole number in every field. Enter 0 for categories you do not use." };
  const usage = Object.fromEntries(workloadFields.map(field => [field, Number(input[field])])) as Workload;
  const error = workloadError(usage);
  return error ? { error } : { usage };
}

type CostLine = { field: TokenField; tokens: number; rate: number | null; subtotal: number };
export type AvailableEstimate = {
  available: true; currency: "USD"; workload: Workload; mode: WorkloadMode; period: DeepSeekPeriod; asOf: string;
  perRequest: number; monthly: number; lines: CostLine[]; tier: string; conditions: string;
};
export type WorkloadEstimate = AvailableEstimate | { available: false; reason: string };
const unavailable = (reason: string): WorkloadEstimate => ({ available: false, reason });

export function workloadUnavailableReason(record: WorkloadRecord, on = new Date().toISOString().slice(0, 10)): string | null {
  if (record.tariff?.kind === "gemini" && record.notice && on >= record.notice.effective) return `Unavailable from ${record.notice.effective}: implicit cache-write quantities and rates are not fully modeled. A zero explicit-write field does not mean zero implicit writes. Policy: ${record.notice.source.url}. This is a date-level safety gate; the precise switch timezone is unconfirmed.`;
  if (record.duration || record.nominalContext || record.currency === null) return record.unsupportedReason;
  if (record.historical || record.status === "Retired" || record.status === "Deprecated") return "Historical, retired or forwarded ID. The old route is not a current standalone rate.";
  if (record.decision) return "Decision-only API. Its billed input and structured decisions do not use this text generation tariff.";
  if (record.currency !== "USD") return `The original quote is ${record.currency}. No currency conversion or USD estimate is applied.`;
  const { review, tariff } = record;
  if (record.status !== "Current" || !review || review.state !== "verified" || !review.source?.url || !review.source.accessed
    || review.source.accessed > on || (review.endsBefore && review.endsBefore <= on)) return `Current hosted eligibility or pricing remains unconfirmed. ${review?.scope ?? ""}`;
  if (!record.source.url || !record.source.accessed || record.source.accessed > on || !record.priceDate || record.priceDate > on
    || (record.startsOn && record.startsOn > on) || (record.endsBefore && record.endsBefore <= on)) return "The quoted tariff is outside its documented effective or source-check period.";
  if (!tariff || record.context === null) return record.unsupportedReason;
  const expectedProvider = { openai: "OpenAI", deepseek: "DeepSeek", gemini: "Google", fable: "Anthropic" }[tariff.kind];
  const listedRates = tariff.kind === "openai" ? tariff.short : tariff.kind === "deepseek" ? tariff.offPeak : tariff.rates;
  if (record.provider !== expectedProvider || record.quoteInput !== listedRates[0] || record.quoteOutput !== listedRates[4]) {
    return "The current native quote and the estimator's tariff evidence no longer agree. Recheck the provider and rates.";
  }
  return null;
}

export function estimateWorkload(record: WorkloadRecord, usage: Workload, mode: WorkloadMode, period: DeepSeekPeriod = "", on = new Date().toISOString().slice(0, 10)): WorkloadEstimate {
  const error = workloadError(usage);
  if (error) return unavailable(error);
  if (!workloadModes.includes(mode)) return unavailable("Choose the actual processing mode.");
  if (!["", "Peak", "Off-peak"].includes(period)) return unavailable("Choose a valid DeepSeek billing period.");
  if (record.tariff?.kind === "gemini" && mode !== "Standard") return unavailable("Only Standard Gemini estimates are supported here. Batch is outside the January 12 cache-write change, but Batch, Flex and Priority estimates are not implemented.");
  const reason = workloadUnavailableReason(record, on);
  if (reason) return unavailable(reason);
  const tariff = record.tariff!;

  const totalInput = usage.uncachedInput + usage.cacheRead + usage.cacheWrite30m + usage.cacheWrite12h;
  let rates: Rates, tier: string, conditions: string;
  let multiplier = 1;
  if (tariff.kind === "openai") {
    if (totalInput > 922000) return unavailable("Total input exceeds the documented 922,000-token input limit.");
    if (usage.output > 128000) return unavailable("Billed output exceeds the documented 128,000-token output limit.");
    if (mode === "Flex" && !tariff.flex) return unavailable("Flex pricing is not documented for this model in the estimator. Choose a supported mode.");
    const long = totalInput > 272000;
    rates = long ? tariff.long : tariff.short;
    multiplier = mode === "Fast" ? 2 : mode === "Batch" || mode === "Flex" ? 0.5 : 1;
    tier = long ? "Long-context, entire request" : "Base tier (input ≤272,000)";
    conditions = "Native OpenAI API. Separate input limit 922,000, output limit 128,000. Cache writes use 30-minute and 12-hour retention as entered. No regional, Ultrafast or other mode premiums included.";
  } else {
    if (mode !== "Standard") return unavailable("Only the documented ordinary hosted text-request tariff is covered for this model.");
    if (record.context === null || totalInput + usage.output > record.context) return unavailable("Input and billed output together exceed the published context window.");
    if (usage.cacheWrite30m || usage.cacheWrite12h) return unavailable(tariff.kind === "fable"
      ? "Fable uses 5-minute and 1-hour cache-write tariffs. The requested 30-minute or 12-hour retention is unsupported; no write subtotal is inferred."
      : "No verified separate cache-write prices for the selected 30-minute or 12-hour retention on this API. A positive write count cannot be priced.");
    if (tariff.kind === "deepseek") {
      if (!period) return unavailable("Explicitly choose DeepSeek Peak or Off-peak for all billed requests in this workload.");
      if (usage.output > 384000) return unavailable("Billed output exceeds the estimator's conservative 384,000-token cap (provider lists 384K maximum output).");
      rates = period === "Peak" ? tariff.peak : tariff.offPeak;
      tier = period;
      conditions = `DeepSeek API only. ${deepseekFlashPeakHours} The provider publishes 1M context and 384K maximum output; a separate maximum input is unconfirmed. Use separate estimates for each billing period.`;
    } else if (tariff.kind === "fable") {
      if (usage.output > 128000) return unavailable("Billed output exceeds the estimator's conservative 128,000-token cap (provider lists 128K maximum output).");
      rates = tariff.rates;
      tier = "Global Claude Standard";
      conditions = "Native Claude API, without a regional premium or separately billed writes. The published default context is 1M and maximum output is 128K; the subtotal uses a conservative combined bound, but the separate maximum input is unconfirmed and request acceptance is not established. Fable's 5-minute and 1-hour cache-write retention is outside this estimator.";
    } else {
      if (usage.output > 65536) return unavailable("Billed output exceeds the documented default synchronous 65,536-token allowance. Long decode is not modeled.");
      rates = tariff.rates;
      tier = "Paid Standard · synchronous";
      conditions = "Gemini Developer API. Input, thinking and output share the 1,048,576-token context. Includes published cached reads only; enter zero separately billed cache writes. Other modes and extended decode are excluded.";
    }
  }

  if (tokenFields.some((field, index) => rates[index] === null && usage[field] !== 0)) return unavailable("A nonzero billing category has no supported rate.");
  const lines = tokenFields.map((field, index) => {
    const tokens = usage[field];
    const rate = rates[index] === null ? null : rates[index]! * multiplier;
    return { field, tokens, rate, subtotal: rate === null ? 0 : tokens * rate / 1e6 };
  });
  const perRequest = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const monthly = perRequest * usage.requests;
  if (!Number.isFinite(monthly) || monthly > Number.MAX_SAFE_INTEGER) return unavailable("The estimated monthly subtotal exceeds the supported numeric range.");
  return { available: true, currency: "USD", workload: usage, mode, period, asOf: on, lines, tier, conditions, perRequest, monthly };
}

export function monthlyDifference(baseline: WorkloadEstimate | undefined, candidate: WorkloadEstimate) {
  if (!baseline?.available || !candidate.available || baseline.currency !== candidate.currency
    || baseline.mode !== candidate.mode || baseline.period !== candidate.period || baseline.asOf !== candidate.asOf
    || workloadFields.some(field => baseline.workload[field] !== candidate.workload[field])) return null;
  const amount = candidate.monthly - baseline.monthly;
  const percent = baseline.monthly > 0 ? amount / baseline.monthly * 100 : null;
  return { amount, percent };
}
