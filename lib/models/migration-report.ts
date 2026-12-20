// Historical aggregate evidence retained from the December 18, 2026 document-feedback validation.
// This static example uses retained evidence and archived rates.
export type Pairing = {
  pairs: number; beforePass: number; afterPass: number;
  bothPass: number; improved: number; newFailure: number; bothFail: number;
};

export function checkedPairing(row: Pairing) {
  const counts = [row.pairs, row.beforePass, row.afterPass, row.bothPass, row.improved, row.newFailure, row.bothFail];
  if (counts.some(n => !Number.isSafeInteger(n) || n < 0) || row.pairs === 0) return null;
  if (row.bothPass + row.improved + row.newFailure + row.bothFail !== row.pairs
    || row.bothPass + row.newFailure !== row.beforePass
    || row.bothPass + row.improved !== row.afterPass) return null;
  return { ...row, change: row.afterPass - row.beforePass };
}

function knownCount(count: number | null): boolean {
  return count === null || (Number.isSafeInteger(count) && count >= 0);
}
export function reportUnitCosts(total: number | null, requests: number | null, originalTasks: number | null, qualified: number | null) {
  const unavailable = { perRequest: null, perThousandRequests: null, perThousandTasks: null, perThousandQualified: null };
  if (total === null || !Number.isFinite(total) || total < 0 || ![requests, originalTasks, qualified].every(knownCount)
    || (requests !== null && originalTasks !== null && originalTasks > requests)
    || (originalTasks !== null && qualified !== null && qualified > originalTasks)
    || (requests !== null && qualified !== null && qualified > requests)) return unavailable;
  const unit = (count: number | null, scale: number) => {
    if (!count) return null;
    const value = total / count * scale;
    return Number.isFinite(value) ? value : null;
  };
  return { perRequest: unit(requests, 1), perThousandRequests: unit(requests, 1000),
    perThousandTasks: unit(originalTasks, 1000), perThousandQualified: unit(qualified, 1000) };
}

type Count = readonly [matched: number, total: number];
type LunaUsage = { ordinaryInput: number; cacheWrite30m: number; cacheRead: number; totalInput: number; output: number; reasoning: number };
export const lunaReportRates = { ordinaryInput: 0.10, cacheWrite30m: 0.125, output: 0.50 } as const;
export function lunaReportSubtotal(usage: LunaUsage) {
  const counts = [usage.ordinaryInput, usage.cacheWrite30m, usage.cacheRead, usage.totalInput, usage.output, usage.reasoning];
  if (counts.some(n => !Number.isSafeInteger(n) || n < 0) || usage.cacheRead !== 0
    || usage.ordinaryInput + usage.cacheWrite30m !== usage.totalInput || usage.reasoning > usage.output) return null;
  const rate = lunaReportRates;
  return (usage.ordinaryInput * rate.ordinaryInput + usage.cacheWrite30m * rate.cacheWrite30m + usage.output * rate.output) / 1e6;
}
const completedRun = { originalTasks: 12, requests: 12, httpSuccess: 12, parsed: 12, httpFailures: 0, unexecuted: 0, retries: 0, applicationValid: null } as const;
const commonUsage = { ordinaryInput: 7304, cacheWrite30m: 3704, cacheRead: 0, totalInput: 11008 } as const;
export type DocumentFeedbackRun = {
  label: string; requested: string; returned: string; effort: string;
  originalTasks: number; requests: number; httpSuccess: number; parsed: number; httpFailures: number; unexecuted: number; retries: number; applicationValid: number | null; qualified: number;
  rawCitations: Count; filteredCitations: Count; deliveryCount: number; partialTopicMatches: number | null;
  scoreMismatches: number | null; p50: number; p95: number; estimatedCost: number; usage: LunaUsage | null;
};
export const documentFeedbackReport = {
  date: "2026-12-18", tasks: 12,
  pricingSource: "https://developers.openai.com/api/docs/models/gpt-6-luna",
  historicalAuth: { pairs: 0, attemptsPerSide: 1, failedPerSide: 1, unexecutedPerSide: 11 },
  runs: [
    { label: "GPT-4o mini", requested: "gpt-4o-mini", returned: "gpt-4o-mini-2024-07-18", effort: "Unreported",
      ...completedRun, qualified: 8,
      rawCitations: [98, 103], filteredCitations: [98, 98], deliveryCount: 7, partialTopicMatches: null,
      scoreMismatches: null, p50: 6.146, p95: 8.234, estimatedCost: 0.0045174, usage: null },
    { label: "Luna default", requested: "gpt-6-luna", returned: "gpt-6-luna", effort: "Omitted · medium per docs, no response echo",
      ...completedRun, qualified: 9,
      rawCitations: [105, 105], filteredCitations: [105, 105], deliveryCount: 12, partialTopicMatches: 1,
      scoreMismatches: 0, p50: 11.240, p95: 21.201, estimatedCost: 0.0085559,
      usage: { ...commonUsage, output: 14725, reasoning: 7432 } },
    { label: "Luna low", requested: "gpt-6-luna", returned: "gpt-6-luna", effort: "Low · requested and echoed",
      ...completedRun, qualified: 8,
      rawCitations: [109, 109], filteredCitations: [109, 109], deliveryCount: 12, partialTopicMatches: 0,
      scoreMismatches: 1, p50: 6.269, p95: 9.750, estimatedCost: 0.0052174,
      usage: { ...commonUsage, output: 8048, reasoning: 1038 } },
    { label: "Luna none", requested: "gpt-6-luna", returned: "gpt-6-luna", effort: "None · requested and echoed",
      ...completedRun, qualified: 8,
      rawCitations: [117, 118], filteredCitations: [117, 117], deliveryCount: 12, partialTopicMatches: 0,
      scoreMismatches: 2, p50: 4.608, p95: 5.946, estimatedCost: 0.0045859,
      usage: { ...commonUsage, output: 6785, reasoning: 0 } },
  ] satisfies DocumentFeedbackRun[],
  pairings: [
    { from: 0, to: 1, counts: { pairs: 12, beforePass: 8, afterPass: 9, bothPass: 8, improved: 1, newFailure: 0, bothFail: 3 }, decision: "Calibrate and retest" },
    { from: 1, to: 2, counts: { pairs: 12, beforePass: 9, afterPass: 8, bothPass: 8, improved: 0, newFailure: 1, bothFail: 3 }, decision: "Keep blanket effort reduction deferred" },
    { from: 1, to: 3, counts: { pairs: 12, beforePass: 9, afterPass: 8, bothPass: 8, improved: 0, newFailure: 1, bothFail: 3 }, decision: "Defer effort reduction; investigate semantic contradiction" },
  ] satisfies { from: number; to: number; counts: Pairing; decision: string }[],
  postHoc: { defaultTasks: 5, lowTasks: 7, qualified: 9, rawCitations: [103, 103], deliveryCount: 12, cost: 0.0070489, p50: 9.721, p95: 21.201 },
};
