import { reportUnitCosts } from "./migration-report";
import { attemptStatuses, type SwitchCase, type SwitchRun } from "./switch-check-input";

export type CaseOutcome = "pass" | "fail" | "unknown" | "unexecuted";
export const finalAttempt = (item: SwitchCase) => item.attempts.at(-1);
export function applicationValid(item: SwitchCase) {
  const last = finalAttempt(item);
  return last?.status === "ok" && last.parsed === true && last.delivered === true;
}
export function endToEnd(item: SwitchCase): CaseOutcome {
  const last = finalAttempt(item);
  if (!last) return "unexecuted";
  if (last.status !== "ok" || last.parsed === false || last.delivered === false) return "fail";
  if (last.parsed !== true || last.delivered !== true) return "unknown";
  return item.qualified;
}
export function nearestRank(values: number[], quantile: number) {
  if (!values.length || !Number.isFinite(quantile) || quantile <= 0 || quantile > 1 || values.some(n => !Number.isFinite(n) || n < 0)) return null;
  return [...values].sort((a, b) => a - b)[Math.ceil(quantile * values.length) - 1];
}
export function summarizeSwitchRun(run: SwitchRun, cases = run.cases) {
  const attempts = cases.flatMap(item => item.attempts);
  const attempted = cases.filter(item => item.attempts.length > 0).length;
  const successes = cases.filter(item => finalAttempt(item)?.status === "ok").length;
  const parsed = cases.filter(item => finalAttempt(item)?.parsed === true).length;
  const delivered = cases.filter(applicationValid).length;
  const judged = cases.filter(item => applicationValid(item) && item.qualified !== "unknown").length;
  const qualified = cases.filter(item => endToEnd(item) === "pass").length;
  const uncertain = cases.filter(item => endToEnd(item) === "unknown").length;
  const statuses = Object.fromEntries(attemptStatuses.map(status => [status, attempts.filter(attempt => attempt.status === status).length])) as Record<typeof attemptStatuses[number], number>;
  const amounts = attempts.filter(attempt => attempt.cost !== null).map(attempt => attempt.cost!);
  const sum = amounts.reduce((total, cost) => total + cost, 0);
  const knownCost = amounts.length && Number.isFinite(sum) && sum <= Number.MAX_SAFE_INTEGER ? sum : null;
  const totalCost = attempts.length && amounts.length === attempts.length && run.currency && run.costScope !== "unknown" && run.costBasis !== "unknown" ? knownCost : null;
  const duration = attempts.flatMap(attempt => attempt.seconds === null ? [] : [attempt.seconds]);
  const successfulAttempts = attempts.filter(attempt => attempt.status === "ok");
  const successfulDuration = successfulAttempts.flatMap(attempt => attempt.seconds === null ? [] : [attempt.seconds]);
  const costs = reportUnitCosts(totalCost, attempts.length, attempted, uncertain ? null : qualified);
  return {
    planned: cases.length, attempted, unexecuted: cases.length - attempted, attempts: attempts.length, retries: attempts.length - attempted,
    successes, parsed, delivered, judged, qualified, uncertain,
    applicationUnjudged: delivered - judged, contentFailed: judged - qualified, e2eNonqualified: attempted - qualified,
    criticalFailed: cases.filter(item => item.critical === "fail").length, criticalUnknown: cases.filter(item => item.critical === "unknown").length,
    statuses, knownCosts: amounts.length, knownCost, totalCost,
    units: { perAttempt: costs.perRequest, perThousandAttempts: costs.perThousandRequests, perThousandTasks: costs.perThousandTasks, perThousandQualified: costs.perThousandQualified },
    durationCount: duration.length, p50: nearestRank(duration, .5), p95: nearestRank(duration, .95),
    successfulDurationCount: successfulDuration.length, successfulAttempts: successfulAttempts.length,
    successfulP50: nearestRank(successfulDuration, .5), successfulP95: nearestRank(successfulDuration, .95),
  };
}
export type SwitchStats = ReturnType<typeof summarizeSwitchRun>;
export type Alignment = "matched" | "provisional" | "single" | "missing-baseline" | "missing-candidate" | "format-mismatch" | "version-missing" | "task-changed" | "rubric-changed" | "split-changed" | "scenario-changed" | "fingerprint-missing" | "fingerprint-changed" | "legacy-metadata-changed" | "same-run";
export type PairOutcome = "both-pass" | "improved" | "new-failure" | "both-fail" | "operational" | "unresolved" | "unaligned" | "single";
export type SwitchRow = { index: number; baseline?: SwitchCase; candidate?: SwitchCase; alignment: Alignment; outcome: PairOutcome; newIssue: boolean; changed: boolean };

function sameRunReason(baseline: SwitchRun, candidate: SwitchRun) {
  if (baseline.format !== "native" || candidate.format !== "native") return null;
  if (baseline.runId === candidate.runId) return "Both files declare the same run ID.";
  const a = baseline.identity, b = candidate.identity;
  if (baseline.kind === "model" && candidate.kind === "model" && a.route && a.route === b.route && a.configHash && a.configHash === b.configHash) return "Both files declare the same effective route and configuration. Choose a distinct route or configuration.";
  if (baseline.kind === candidate.kind && baseline.kind !== "model" && a.configHash && a.configHash === b.configHash) return "Both files declare the same workflow configuration. Choose a distinct workflow configuration.";
  return null;
}
function align(a: SwitchRun, b: SwitchRun, x: SwitchCase | undefined, y: SwitchCase | undefined, blocked: boolean): Alignment {
  if (blocked) return "same-run";
  if (!x) return "missing-baseline";
  if (!y) return "missing-candidate";
  if (a.format !== b.format) return "format-mismatch";
  if (a.format === "legacy") return x.legacyMetadata === y.legacyMetadata ? "provisional" : "legacy-metadata-changed";
  if (!a.taskVersion || !b.taskVersion || !a.rubricVersion || !b.rubricVersion) return "version-missing";
  if (a.taskVersion !== b.taskVersion) return "task-changed";
  if (a.rubricVersion !== b.rubricVersion) return "rubric-changed";
  if (x.split !== y.split) return "split-changed";
  if (x.scenario !== y.scenario) return "scenario-changed";
  if (!x.inputHash || !y.inputHash || !x.alignmentHash || !y.alignmentHash) return "fingerprint-missing";
  return x.inputHash === y.inputHash && x.alignmentHash === y.alignmentHash ? "matched" : "fingerprint-changed";
}
function pairOutcome(alignment: Alignment, x?: SwitchCase, y?: SwitchCase): PairOutcome {
  if (alignment === "single") return "single";
  if (!x || !y || !["matched", "provisional"].includes(alignment)) return "unaligned";
  if (!x.attempts.length || !y.attempts.length) return "unresolved";
  if (!applicationValid(x) || !applicationValid(y)) return endToEnd(x) === "fail" || endToEnd(y) === "fail" ? "operational" : "unresolved";
  if (x.qualified === "unknown" || y.qualified === "unknown") return "unresolved";
  if (x.qualified === "pass") return y.qualified === "pass" ? "both-pass" : "new-failure";
  return y.qualified === "pass" ? "improved" : "both-fail";
}
export function switchScenarios(baseline: SwitchRun | undefined, candidate: SwitchRun) {
  return [...new Set([...(baseline?.cases ?? []), ...candidate.cases].flatMap(item => item.scenario === null ? [] : [item.scenario]))];
}
function rowsFor(baseline: SwitchRun | undefined, candidate: SwitchRun, scenario: string | null, blocked: boolean): SwitchRow[] {
  const a = new Map((baseline?.cases ?? []).map(item => [item.id, item]));
  const b = new Map(candidate.cases.map(item => [item.id, item]));
  return [...new Set([...a.keys(), ...b.keys()])].flatMap((id, index) => {
    const x = a.get(id), y = b.get(id);
    if (scenario !== null && x?.scenario !== scenario && y?.scenario !== scenario) return [];
    // Include a case on the other side only if it belongs to the same declared scope.
    const left = scenario !== null && x?.scenario !== scenario ? undefined : x;
    const right = scenario !== null && y?.scenario !== scenario ? undefined : y;
    const alignment = baseline ? align(baseline, candidate, left, right, blocked) : "single";
    const outcome = pairOutcome(alignment, left, right);
    const comparable = alignment === "matched" || alignment === "provisional";
    const newIssue = Boolean(comparable && left && right && (
      (endToEnd(left) === "pass" && endToEnd(right) === "fail") || (right.critical === "fail" && left.critical !== "fail")
    ));
    const changed = Boolean(outcome === "improved" || newIssue || outcome === "unaligned" || (left && right && (
      endToEnd(left) !== endToEnd(right) || left.critical !== right.critical || finalAttempt(left)?.status !== finalAttempt(right)?.status
      || left.reason !== right.reason || left.evidence !== right.evidence || left.diagnostics !== right.diagnostics
    )));
    return [{ index: index + 1, baseline: left, candidate: right, alignment, outcome, newIssue, changed }];
  });
}
export type SwitchGates = {
  sameConditions: boolean; identityConfirmed: boolean; holdoutConfirmed: boolean; rollbackConfirmed: boolean; baselineCurrentConfirmed: boolean; thresholdsFrozen: boolean;
  minQualifiedPercent: number | null; maxP95Seconds: number | null; maxCost: number | null;
};
export const emptySwitchGates: SwitchGates = { sameConditions: false, identityConfirmed: false, holdoutConfirmed: false, rollbackConfirmed: false, baselineCurrentConfirmed: false, thresholdsFrozen: false,
  minQualifiedPercent: null, maxP95Seconds: null, maxCost: null };
function knownIdentity(run: SwitchRun) {
  const i = run.identity;
  if (run.format !== "native" || !i.verified || !i.configHash) return false;
  return run.kind !== "model" || Boolean(i.requestedId && i.returnedId && i.snapshot && i.channel && i.route);
}
function declaredChange(a: SwitchRun | undefined, b: SwitchRun) {
  if (!a) return "Single-side evaluation";
  if (a.kind !== b.kind) return "Declared change in workflow type";
  if (a.format !== "native" || b.format !== "native" || !a.identity.configHash || !b.identity.configHash) return "Configuration or effective route unconfirmed";
  if (a.kind !== "model") return a.identity.configHash === b.identity.configHash ? "Same declared workflow configuration" : "Declared workflow configuration change";
  if (!a.identity.route || !b.identity.route) return "Effective route unconfirmed";
  if (a.identity.route === b.identity.route) return a.identity.configHash === b.identity.configHash ? "Identical declared route and configuration" : "Same declared route, different configuration";
  return a.identity.configHash === b.identity.configHash ? "Declared route change" : "Declared route and configuration change";
}
function limitValue(value: number | null, upper = Number.MAX_SAFE_INTEGER) { return value !== null && Number.isFinite(value) && value >= 0 && value <= upper; }
export type Decision = "insufficient" | "retain" | "defer" | "shadow" | "partial-shadow";
export function buildSwitchReport(baseline: SwitchRun | undefined, candidate: SwitchRun, gates: SwitchGates = emptySwitchGates, scenario: string | null = null) {
  const comparisonError = baseline ? sameRunReason(baseline, candidate) : null;
  const rows = rowsFor(baseline, candidate, scenario, Boolean(comparisonError));
  const includedA = rows.flatMap(row => row.baseline ? [row.baseline] : []);
  const includedB = rows.flatMap(row => row.candidate ? [row.candidate] : []);
  const a = baseline ? summarizeSwitchRun(baseline, includedA) : undefined;
  const b = summarizeSwitchRun(candidate, includedB);
  const grid = { bothPass: 0, improved: 0, newFailure: 0, bothFail: 0, operational: 0, unresolved: 0, unaligned: 0 };
  for (const row of rows) {
    if (row.outcome === "both-pass") grid.bothPass++;
    else if (row.outcome === "improved") grid.improved++;
    else if (row.outcome === "new-failure") grid.newFailure++;
    else if (row.outcome === "both-fail") grid.bothFail++;
    else if (row.outcome === "operational") grid.operational++;
    else if (row.outcome === "unresolved") grid.unresolved++;
    else if (row.outcome === "unaligned") grid.unaligned++;
  }
  const alignment = { exact: rows.filter(row => row.alignment === "matched").length, provisional: rows.filter(row => row.alignment === "provisional").length,
    unaligned: grid.unaligned, contentPairs: grid.bothPass + grid.improved + grid.newFailure + grid.bothFail };
  const comparablePopulation = Boolean(baseline && rows.length && !comparisonError && rows.every(row => row.alignment === "matched" && row.baseline?.attempts.length && row.candidate?.attempts.length));
  const knownConditions = comparablePopulation && gates.sameConditions;
  const costComparable = Boolean(knownConditions && a && a.totalCost !== null && b.totalCost !== null && baseline?.currency === candidate.currency
    && baseline?.costScope === candidate.costScope && baseline?.costBasis === candidate.costBasis
    && (baseline?.kind === "model" && candidate.kind === "model" || candidate.costScope === "full"));
  const timingComparable = Boolean(knownConditions && a && baseline?.timing === candidate.timing && candidate.timing !== "unknown"
    && (baseline?.kind === "model" && candidate.kind === "model" || candidate.timing === "end-to-end")
    && a.durationCount === a.attempts && b.durationCount === b.attempts && a.p95 !== null && b.p95 !== null);
  const fullCostComparable = Boolean(costComparable && baseline?.costScope === "full" && a && a.qualified > 0 && b.qualified > 0 && !a.uncertain && !b.uncertain);
  const reasons: string[] = [];
  const knownFailures: string[] = [];
  if (!baseline || !a) reasons.push("No comparison baseline. Review this candidate independently; migration approval and comparative savings are unavailable.");
  if (comparisonError) reasons.push(comparisonError);
  if (baseline && !comparisonError && (!rows.length || rows.some(row => row.alignment !== "matched"))) reasons.push("Exact native alignment is incomplete or provisional. Review missing, mismatched and unconfirmed inputs or versions.");
  const authInRun = [baseline, candidate].some(run => run?.cases.some(item => item.attempts.some(attempt => attempt.status === "auth")));
  if (authInRun) knownFailures.push("Authentication failure recorded anywhere in the imported runs, including outside this scope. Stop the affected batch, reconcile attempts and resume only after a verified preflight.");
  if (b.qualified === 0) knownFailures.push("Candidate has zero known qualified tasks. Retest before any pilot; cost per qualified task is unavailable.");
  if (b.criticalFailed) knownFailures.push("Candidate has a reported critical failure. Review the case and retest before any pilot.");
  if (rows.some(row => row.newIssue)) knownFailures.push("A new candidate failure or critical regression is present, even if aggregate pass counts are unchanged.");
  if (baseline && (grid.operational || grid.unresolved || a?.unexecuted || b.unexecuted || a?.criticalUnknown || b.criticalUnknown)) reasons.push("Some outcomes, deliveries, critical checks or executions remain unresolved. Keep them outside the content-quality grid.");
  if (!baseline || !knownIdentity(baseline) || !knownIdentity(candidate) || !gates.identityConfirmed) reasons.push("Confirm the actual route, returned identity and frozen configuration (including a dated snapshot for model runs). Importer-declared verification alone is insufficient.");
  if (!rows.length || [...includedA, ...includedB].some(item => item.split !== "holdout" || item.scenario === null) || !gates.holdoutConfirmed) reasons.push("Use an independently held-out, predeclared sample and confirm that it was excluded from tuning.");
  if (!gates.sameConditions) reasons.push("Confirm matched workload, criteria, conditions and cost/timing boundaries.");
  if (!gates.rollbackConfirmed) reasons.push("Verify a recoverable original configuration or tested fallback and an owner who can pause and reconcile.");
  if (!gates.thresholdsFrozen) reasons.push("Confirm that the quality, latency and budget thresholds were fixed before this evaluation.");
  if (!limitValue(gates.minQualifiedPercent, 100) || !limitValue(gates.maxP95Seconds) || !limitValue(gates.maxCost)) reasons.push("Enter all applicable quality, P95 and candidate cost limits.");
  if (!costComparable) reasons.push("Comparable complete costs require all original tasks attempted and the same currency, cost scope and basis.");
  if (!timingComparable) reasons.push("Comparable P95 requires the same timing boundary and a duration for every recorded attempt.");
  if (limitValue(gates.minQualifiedPercent, 100) && b.attempted > 0 && b.qualified / b.attempted * 100 < gates.minQualifiedPercent!) knownFailures.push("Candidate end-to-end qualification misses the declared threshold.");
  if (limitValue(gates.maxP95Seconds) && b.p95 !== null && b.p95 > gates.maxP95Seconds!) knownFailures.push("Candidate P95 exceeds the declared limit.");
  if (limitValue(gates.maxCost) && b.totalCost !== null && b.totalCost > gates.maxCost!) knownFailures.push("Candidate recorded cost exceeds the declared budget.");
  const decision: Decision = !baseline || comparisonError ? "insufficient" : knownFailures.length ? (gates.baselineCurrentConfirmed && gates.rollbackConfirmed && gates.identityConfirmed && knownIdentity(baseline) && !authInRun && a && !a.criticalFailed && !a.criticalUnknown && !a.unexecuted && a.delivered === a.attempted ? "retain" : "defer") : reasons.length ? "insufficient" : scenario === null ? "shadow" : "partial-shadow";
  const basis = (run: SwitchRun) => ({ kind: run.kind, currency: run.currency, costScope: run.costScope, costBasis: run.costBasis, timing: run.timing });
  const safeGates: SwitchGates = { sameConditions: gates.sameConditions === true, identityConfirmed: gates.identityConfirmed === true, holdoutConfirmed: gates.holdoutConfirmed === true,
    rollbackConfirmed: gates.rollbackConfirmed === true, baselineCurrentConfirmed: gates.baselineCurrentConfirmed === true, thresholdsFrozen: gates.thresholdsFrozen === true,
    minQualifiedPercent: limitValue(gates.minQualifiedPercent, 100) ? gates.minQualifiedPercent : null,
    maxP95Seconds: limitValue(gates.maxP95Seconds) ? gates.maxP95Seconds : null, maxCost: limitValue(gates.maxCost) ? gates.maxCost : null };
  return { rows, baseline: a, candidate: b, gates: safeGates, basis: { baseline: baseline ? basis(baseline) : null, candidate: basis(candidate) }, grid, alignment, comparisonError, change: declaredChange(baseline, candidate), scenario,
    comparablePopulation, costComparable, timingComparable, fullCostComparable, reasons, knownFailures, decision };
}
export type SwitchReport = ReturnType<typeof buildSwitchReport>;
export type EconomicsInput = { monthlyQualified: number; sharePercent: number; fixedMonthly: number; oneTime: number };
export function switchEconomics(report: SwitchReport, input: EconomicsInput) {
  if (!report.fullCostComparable || !report.baseline || !Number.isSafeInteger(input.monthlyQualified) || input.monthlyQualified < 0
    || !limitValue(input.sharePercent, 100) || !limitValue(input.fixedMonthly) || !limitValue(input.oneTime)) return null;
  const a = report.baseline.units.perThousandQualified, b = report.candidate.units.perThousandQualified;
  if (a === null || b === null) return null;
  const applicable = input.monthlyQualified * input.sharePercent / 100;
  const gross = applicable / 1000 * (a - b);
  const net = gross - input.fixedMonthly;
  const paybackMonths = net > 0 ? input.oneTime / net : null;
  if (![applicable, gross, net].every(value => Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER) || (paybackMonths !== null && !Number.isFinite(paybackMonths))) return null;
  return { applicable, gross, net, paybackMonths };
}

// Export only fixed vocabulary, counts, numeric metrics and anonymous indexes. Never spread source case data.
export const switchRecovery = [
  "Preflight one authorized case for access, returned identity and configuration.",
  "Stop on authentication or critical failure, latency or budget breach; reconcile incomplete, failed and retried work.",
  "Repeat with untouched held-out evidence before a limited shadow test.",
  "Restore only a confirmed, available and tested original configuration or fallback. Otherwise pause affected traffic and reconcile before resuming.",
  "Operational release requires separate authorization.",
] as const;
export const fictionalSwitchNotice = "Fictional example · No models were called";
export function sanitizedSwitchReport(report: SwitchReport, input?: EconomicsInput | null, source?: "fictional-example" | "unverified-template") {
  const projection = input ? switchEconomics(report, input) : null;
  const economics = projection && input ? { assumptions: { monthlyQualified: input.monthlyQualified, sharePercent: input.sharePercent, fixedMonthly: input.fixedMonthly, oneTime: input.oneTime }, ...projection } : null;
  return { schemaVersion: 1, ...(source === "fictional-example" ? { fictionalExample: true, exampleNotice: fictionalSwitchNotice } : source === "unverified-template" ? { templateSourceUnverified: true } : {}),
    decision: report.decision, scope: report.scenario === null ? "all" : "declared-scenario",
    change: report.change, reasons: report.reasons, knownFailures: report.knownFailures, recovery: switchRecovery,
    gates: report.gates, basis: report.basis, baseline: report.baseline ?? null, candidate: report.candidate, grid: report.grid, alignment: report.alignment,
    costComparable: report.costComparable, timingComparable: report.timingComparable, fullCostComparable: report.fullCostComparable, economics,
    cases: report.rows.map(row => ({ case: row.index, alignment: row.alignment, outcome: row.outcome, newIssue: row.newIssue,
      baseline: row.baseline ? endToEnd(row.baseline) : null, candidate: row.candidate ? endToEnd(row.candidate) : null })) };
}
