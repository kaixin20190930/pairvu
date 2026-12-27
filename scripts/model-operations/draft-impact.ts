import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { models, modelMap, publishedModelSlugs, relatedComparisons, relatedSpecialComparisons, relatedFamilyModels,
  relatedBenchmarks, cursorBench, browseComp, sweBenchVerified, comparisons, bestChinese, bestOpen } from "../../lib/models/catalog";
import { bestRows } from "../../lib/models/best-content";
import { tasks, type Task } from "../../lib/models/task-choices";
import { workloadRecord, workloadUnavailableReason } from "../../lib/models/workload-billing";
import { documentFeedbackReport } from "../../lib/models/migration-report";
import { isGpt6 } from "../../lib/models/openai-gpt6";
import { isEfficient } from "../../lib/models/efficient-models";
import { hashText } from "./discovery-adapters";
import { asOfPhase, operationsDay, type Fact } from "./field-facts";

const repo = fileURLToPath(new URL("../../", import.meta.url));
// Explicit model-related runtime allowlist. No traversal of arbitrary paths or archived customer data.
const paths = [
  "lib/models/catalog.ts", "lib/models/identity.ts", "lib/models/supplier-reviews.ts", "lib/models/task-choices.ts",
  "lib/models/workload-billing.ts", "lib/models/text-billing.ts", "lib/models/migration-report.ts", "lib/models/best-content.ts",
  "lib/models/decision-models.ts", "lib/models/decision-pilot.ts", "lib/models/efficient-models.ts", "lib/models/astra-upgrades.ts",
  "lib/models/astra-versions.ts", "lib/models/december-astra.ts", "lib/models/deepseek-flash.ts", "lib/models/ergo.ts",
  "lib/models/november-launches.ts", "lib/models/openai-gpt6.ts",
  "app/page.tsx", "app/models/page.tsx", "app/models/[slug]/page.tsx", "app/llm-pricing/page.tsx",
  "app/leaderboard/page.tsx", "app/compare/page.tsx", "app/compare/[slug]/page.tsx",
  "app/compare/chatgpt-vs-claude-vs-gemini/page.tsx", "app/best/chinese-models/page.tsx",
  "app/best/open-source-models/page.tsx", "app/benchmarks/page.tsx", "app/benchmarks/[bench]/page.tsx", "app/sitemap.ts",
  "components/ModelTable.tsx", "components/ModelDirectory.tsx", "components/IdentityFacts.tsx", "components/SourceList.tsx",
  "components/PairSelector.tsx", "components/CompareEditor.tsx", "components/TaskChoices.tsx",
  "components/WorkloadCostEstimator.tsx", "components/TextTokenCalculator.tsx", "components/MigrationReportExample.tsx",
  "components/DecisionModels.tsx", "components/DecisionPilot.tsx", "components/DeepSeekFlashDetails.tsx",
  "components/Gemini4Details.tsx", "components/EfficientModelDetails.tsx", "components/ErgoDetails.tsx",
  "components/AstraIndependentEvidence.tsx", "components/AstraUpgradeDetails.tsx", "components/AstraVersions.tsx",
  "components/DecemberAstraDetails.tsx", "components/FableProfile.tsx", "components/NovemberLaunchDetails.tsx",
  "components/OpenAIComparisonDetails.tsx", "components/OpenAIModelDetails.tsx", "components/CursorBenchHistoryNotice.tsx",
] as const;

export type RuntimeBaseline = { commit: string; fingerprint: string; clean: boolean; files: { path: string; digest: string }[] };
export type BaselineContext = { baseline: RuntimeBaseline; texts: Record<string, string> };

export function runtimeBaseline(): BaselineContext {
  const texts = Object.fromEntries(paths.map(path => {
    const stat = lstatSync(repo + path);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw new Error("Model runtime reference is not an allowed regular file");
    return [path, readFileSync(repo + path, "utf8")];
  }));
  const files = Object.entries(texts).map(([path, text]) => ({ path, digest: hashText(text) }));
  // The baseline is the newest commit touching model runtime. Controller evidence/docs commits don't rotate it.
  const commit = execFileSync("git", ["--literal-pathspecs", "log", "-1", "--format=%H", "--", ...paths], {
    cwd: repo, encoding: "utf8", timeout: 5000, maxBuffer: 4096,
  }).trim();
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("Cannot identify the model runtime baseline");
  const dirty = execFileSync("git", ["--literal-pathspecs", "status", "--porcelain", "--untracked-files=all", "--", ...paths],
    { cwd: repo, encoding: "utf8", timeout: 5000, maxBuffer: 128 * 1024 }).trim();
  return { baseline: { commit, fingerprint: hashText(JSON.stringify(files)), clean: !dirty, files }, texts };
}

type Propagation = "shared_data_reference" | "manual_prose_review" | "historical_evidence" | "unpublished_candidate";
export type AffectedView = {
  route: string | null; purpose: string; propagation: Propagation; references: string[];
  reason: string;
};

function literalReferences(context: BaselineContext, id: string, name: string) {
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\\\$&");
  const literal = new RegExp("(^|[^A-Za-z0-9_-])(?:" + escape(id) + "|" + escape(name) + ")(?=$|[^A-Za-z0-9_-])", "i");
  return Object.entries(context.texts).flatMap(([file, source]) => {
    const lines = source.split(/\r?\n/).flatMap((line, index) => literal.test(line) ? [index + 1] : []).slice(0, 8);
    return lines.length ? [{ file, lines, reason: "Exact model-name/ID literal; inspect surrounding rendered prose and conditions." }] : [];
  });
}

function estimateImpact(id: string, fact: Fact | null, catalogQuoteMatches: boolean, at: string, currentProposal: boolean) {
  const model = modelMap.get(id);
  if (!model) return { applicable: false, tariffKind: null, reason: "Model has no current integrated tariff or published baseline.", references: [] as string[] };
  const record = workloadRecord(model);
  const tariff = record.tariff;
  const references = ["lib/models/workload-billing.ts", "components/WorkloadCostEstimator.tsx",
    ...(tariff?.kind === "deepseek" ? ["lib/models/deepseek-flash.ts"] : tariff?.kind === "openai"
      ? ["lib/models/text-billing.ts", "lib/models/openai-gpt6.ts", "lib/models/efficient-models.ts"]
      : tariff?.kind === "gemini" ? ["lib/models/november-launches.ts", "lib/models/catalog.ts"]
        : tariff?.kind === "fable" ? ["lib/models/december-astra.ts"] : [])];
  const fieldSupported = !!fact && ["price.input_uncached", "price.output", "price.cache_read", "capability.context"].includes(fact.field);
  const nativeChannel = !!fact && fact.scope.channel === model.pricing[0].channel &&
    (!fact.field.startsWith("price.") || fact.scope.currency === "USD" && fact.scope.region === model.pricing[0].region &&
      (tariff?.kind !== "deepseek" || fact.scope.mode === "Peak" || fact.scope.mode === "Off-peak"));
  const day = operationsDay(at);
  const reasonUnavailable = workloadUnavailableReason(record, day);
  const currentField = !!fact && asOfPhase(fact, at).phase === "current" && currentProposal;
  const priceField = !!fact?.field.startsWith("price.");
  // The estimator consumes the first native quote except DeepSeek's explicitly modelled peak/off-peak pair.
  // An old quote in the historical catalog is not a current estimator tariff, even for the same channel.
  const currentQuotes = tariff?.kind === "deepseek" ? model.pricing.filter(quote => quote.mode === "Peak" || quote.mode === "Off-peak")
    : model.pricing.slice(0, 1);
  const currentQuoteScope = priceField && !!fact && currentQuotes.some(quote => {
    const tier = /(?:input )?prompts?\s*(?:≤|>|<=|>=|<)[^·,;]*/i.exec(quote.mode)?.[0] ?? null;
    return quote.channel === fact.scope.channel && quote.region === fact.scope.region && quote.mode === fact.scope.mode &&
      quote.currency === fact.scope.currency && quote.unit === fact.scope.unit && tier === fact.scope.tier &&
      (!quote.startsOn || quote.startsOn <= day) && (!quote.endsBefore || quote.endsBefore > day);
  });
  const applicable = !!tariff && !reasonUnavailable && fieldSupported && nativeChannel && currentField &&
    (!priceField || catalogQuoteMatches && currentQuoteScope);
  return { applicable, tariffKind: tariff?.kind ?? null,
    fieldSupported, nativeChannel, catalogQuoteMatches, currentQuoteScope, currentField,
    reason: applicable ? "Integrated native tariff or context constraint matches this scoped field. Recheck tariff implementation and conditions before delivery." :
      !currentField ? "Historical, future or unresolved proposal is review-only; no current estimator recalculation." :
      reasonUnavailable ?? (!fieldSupported ? "Field has no exact supported estimator category." : "Scoped field does not match the current integrated native tariff/quote."),
    references };
}

export function impactForExisting(id: string, fact: Fact | null, catalogQuoteMatches: boolean, context: BaselineContext,
  at = new Date().toISOString(), currentProposal = true) {
  const model = modelMap.get(id);
  if (!model || !publishedModelSlugs.includes(id)) throw new Error("No existing published model for impact mapping");
  const affected: AffectedView[] = [];
  const first = model.pricing[0];
  const priceField = fact?.field.startsWith("price.");
  const primaryPriceShown = !!fact && ["price.input_uncached", "price.output", "price.cache_read"].includes(fact.field) &&
    fact.scope.channel === first.channel && fact.scope.region === first.region && fact.scope.mode === first.mode &&
    fact.scope.currency === first.currency && fact.scope.unit === first.unit;
  const matrixFieldShown = !fact || priceField ? !fact || primaryPriceShown :
    ["capability.context", "weights.available", "lifecycle.state", "access.restriction"].includes(fact.field);
  const matrixPropagation: Propagation = matrixFieldShown ? "shared_data_reference" : "manual_prose_review";
  const matrixReason = matrixFieldShown ? "Current table renders its first listed quote and shared context/status/weight fields." :
    "This exact field or pricing condition is not directly displayed in the primary row; retain the listed primary quote and check only related references.";
  function add(route: string, purpose: string, propagation: Propagation, references: string[], reason: string) {
    affected.push({ route, purpose, propagation, references, reason });
  }
  if (id !== "qwen-4-max-preview") add("/", "home price matrix", matrixPropagation,
    ["app/page.tsx", "components/ModelTable.tsx", "lib/models/catalog.ts"], matrixReason);
  if (comparisons.slice(0, 6).some(pair => [pair.a, pair.b].includes(id))) add("/", "quick editorial comparison links", "manual_prose_review",
    ["app/page.tsx", "lib/models/catalog.ts"], "Model appears in the home comparison shortlist.");
  add("/models", "directory",
    fact?.field === "identity.request_id" ? "shared_data_reference" : matrixPropagation,
    ["app/models/page.tsx", "components/ModelDirectory.tsx"], "Directory uses published identity fields and the first listed quote. " + matrixReason);
  add("/models/" + id, "model profile", "shared_data_reference", ["app/models/[slug]/page.tsx", "components/IdentityFacts.tsx", "lib/models/catalog.ts"],
    "Exact published profile; check field conditions and source labels.");
  const profileDetails = [
    ...(isGpt6(id) ? ["components/OpenAIModelDetails.tsx", "lib/models/openai-gpt6.ts"] : []),
    ...(isEfficient(id) ? ["components/EfficientModelDetails.tsx", "lib/models/efficient-models.ts"] : []),
    ...(["gemini-4-argon", "gemini-4-carbon"].includes(id) ? ["components/Gemini4Details.tsx"] : []),
    ...(id === "deepseek-v4-1-flash" ? ["components/DeepSeekFlashDetails.tsx", "lib/models/deepseek-flash.ts"] : []),
    ...(id === "amazon-ergo" ? ["components/ErgoDetails.tsx", "lib/models/ergo.ts"] : []),
    ...(["gpt-6-3-astra", "fable-5-2"].includes(id) ? ["components/DecemberAstraDetails.tsx", "lib/models/december-astra.ts"] : []),
    ...(["gemini-4-neon", "mai-code-2-flash", "claude-opus-5-5", "gemini-3-1-pro-preview"].includes(id) ? ["components/NovemberLaunchDetails.tsx"] : []),
    ...(model.pricing[0].decisionOnly ? ["components/DecisionModels.tsx", "lib/models/decision-models.ts"] : []),
    ...(id === "fable-5-2" ? ["components/FableProfile.tsx"] : []),
  ];
  add("/models/" + id, "profile editorial text and details", "manual_prose_review", ["app/models/[slug]/page.tsx", ...profileDetails], "Model-specific narrative and specialized profile components may need manual corrections.");
  add("/llm-pricing", "shared price table", matrixPropagation, ["app/llm-pricing/page.tsx", "components/ModelTable.tsx"], matrixReason);
  add("/leaderboard", "model facts matrix", matrixPropagation, ["app/leaderboard/page.tsx", "components/ModelTable.tsx"],
    matrixReason + " Benchmark scores remain separate historical evidence.");
  add("/compare", "dynamic comparison and selector", "shared_data_reference", ["app/compare/page.tsx", "components/PairSelector.tsx", "components/CompareEditor.tsx"], "Dynamic comparison uses shared catalog entries; a forwarded route cannot form an independent A/B.");
  add("/compare#tasks", "six task choices", "manual_prose_review", ["app/compare/page.tsx", "components/TaskChoices.tsx", "lib/models/task-choices.ts"],
    "Shared eligibility and manual task notes may be affected; no new ranking is proposed.");
  add("/compare?replacement=" + encodeURIComponent(id) + "#tasks", "replacement entry", "manual_prose_review",
    ["app/compare/page.tsx", "components/TaskChoices.tsx", "lib/models/task-choices.ts"], "Actual replacement query for this published model; review retirement, route and conditions.");
  for (const pair of relatedComparisons(id)) add("/compare/" + pair.slug, "editorial comparison", "manual_prose_review",
    ["app/compare/[slug]/page.tsx", "lib/models/catalog.ts"], "Exact pair exists; shared facts and editorial verdict need separate checks.");
  for (const special of relatedSpecialComparisons(id)) add("/compare/" + special.slug, "fixed editorial comparison", "manual_prose_review",
    ["app/compare/chatgpt-vs-claude-vs-gemini/page.tsx"], "Model is included in this fixed three-model view.");
  for (const family of relatedFamilyModels(id)) add("/models/" + family.id, "related family profile link", "manual_prose_review",
    ["app/models/[slug]/page.tsx", "lib/models/catalog.ts"], "Family relationship and manual selection guidance may reference this model.");
  if (bestRows.some(row => row.slug === id)) {
    for (const route of ["/best/chinese-models", "/best/open-source-models"]) add(route, "curated list row", "manual_prose_review",
      ["app" + route + "/page.tsx", "lib/models/best-content.ts"], "Actual curated row mixes shared price facts and independent editorial terms.");
  }
  const bench = new Set(relatedBenchmarks(id));
  if (cursorBench.rows.some(row => row.slug === id)) bench.add("cursorbench");
  if (browseComp.latest.some(row => row.slug === id)) bench.add("browsecomp");
  if (sweBenchVerified.rows.some(row => row.slug === id)) {
    add("/benchmarks#swe-bench-verified", "historical SWE-bench evidence", "historical_evidence", ["app/benchmarks/page.tsx", "lib/models/catalog.ts"],
      "Fixed named benchmark result; review applicability, do not recalculate.");
  }
  for (const slug of bench) add("/benchmarks/" + slug, "related benchmark evidence", "historical_evidence",
    ["app/benchmarks/[bench]/page.tsx", "lib/models/catalog.ts"], "Existing benchmark link; verify exact configuration independently, preserve historical results.");
  if (bench.size) add("/benchmarks", "benchmark overview", "historical_evidence",
    ["app/benchmarks/page.tsx", "lib/models/catalog.ts"], "Overview references historical evidence separately from current pricing.");
  const cost = estimateImpact(id, fact, catalogQuoteMatches, at, currentProposal);
  for (const route of ["/compare#workload-cost", "/llm-pricing#workload-cost"]) add(route, "3B workload estimator", cost.applicable ? "manual_prose_review" : "shared_data_reference", cost.references,
    cost.reason);
  const fixedText = ["gpt-6-3-astra", "gpt-6-2-sol"].includes(id);
  if (fixedText) add("/llm-pricing", "original exact-model text token calculator", "manual_prose_review",
    ["components/TextTokenCalculator.tsx", "lib/models/text-billing.ts"], "Review fixed Astra/Sol token rules only for their exact supported conditions.");
  const reportMatch = documentFeedbackReport.runs.some(run => run.requested === model.requestId || run.returned === model.requestId || run.requested === model.id);
  if (reportMatch) add("/compare#migration-report", "3C fixed historical migration report", "historical_evidence",
    ["components/MigrationReportExample.tsx", "lib/models/migration-report.ts"], "Dated retained observation; do not recalculate with a new tariff.");
  const routeChecks = relatedComparisons(id).flatMap(pair => {
    const a = modelMap.get(pair.a)!, b = modelMap.get(pair.b)!;
    return a.route && b.route && a.route === b.route && a.routeChannel === b.routeChannel
      ? [{ pair: pair.slug, channel: a.routeChannel, actualRoute: a.route, independentComparison: false,
        reason: "Documented shared route; preserve the provider/account conditions and block independent A/B." }] : [];
  });
  return { existingModel: id, affected, staticReviewHints: literalReferences(context, id, model.name), routeChecks,
    curatedMembership: { actualBestRows: bestRows.some(row => row.slug === id), bestChinese: bestChinese.includes(id), bestOpen: bestOpen.includes(id) },
    taskChecks: (Object.keys(tasks) as Task[]).map(task => ({ task, title: tasks[task].title,
      status: "manual_recheck", reason: "Review existing scoped task judgment and workload test; no performance conclusion is inferred.", check: tasks[task].check })),
    workloadEstimator: cost, fixedMigrationReport: { relevant: reportMatch, date: documentFeedbackReport.date,
      route: "/compare#migration-report", recalculate: false, reason: "3C is dated historical evidence." } };
}

export function impactForUnpublished() {
  const affected: AffectedView[] = [
    { route: null, purpose: "internal model profile", propagation: "unpublished_candidate", references: ["lib/models/catalog.ts", "app/models/[slug]/page.tsx"],
      reason: "No existing slug or public URL. Separate delivery would require an explicit catalog and routing review." },
    { route: null, purpose: "future directory, pricing, comparison and task integration", propagation: "unpublished_candidate",
      references: ["app/models/page.tsx", "components/ModelTable.tsx", "components/PairSelector.tsx", "lib/models/task-choices.ts"],
      reason: "No current public records or automatic inclusion." },
  ];
  return { existingModel: null, affected, staticReviewHints: [], routeChecks: [], curatedMembership: null,
    taskChecks: (Object.keys(tasks) as Task[]).map(task => ({ task, title: tasks[task].title,
      status: "pending", reason: "Verified identity does not establish task performance or operating constraints.", check: tasks[task].check })),
    workloadEstimator: { applicable: false, tariffKind: null, reason: "No integrated exact native quote and tariff.", references: [] },
    fixedMigrationReport: { relevant: false, date: documentFeedbackReport.date, route: "/compare#migration-report", recalculate: false,
      reason: "3C is dated historical evidence." } };
}
export type Impact = ReturnType<typeof impactForExisting> | ReturnType<typeof impactForUnpublished>;
