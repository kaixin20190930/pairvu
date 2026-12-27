import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { models } from "../lib/models/catalog";
import { buildRegistry, readTaskKey } from "./model-operations/registry";
import { emptyState, loadState, withDiscoveryState } from "./model-operations/discovery-state";
import { collectFactPage, DiscoveryFailure, type PageResponse } from "./model-operations/discovery-read";
import { checkFacts, emptyFactState, evaluatePoliciesAndConflicts, factReport, factSources, recordFieldDocument } from "./model-operations/fact-state";
import { catalogFacts, flashVersion, modelScope } from "./model-operations/fact-baseline";
import { adapterFor, extractFields, type FieldDocument } from "./model-operations/fact-adapters";
import { asOfPhase, dateOnly, known, openInterval, parseFieldRows, unknown, type FieldRow, type Scope } from "./model-operations/field-facts";

const registry = buildRegistry();
const source = factSources(registry, ["deepseek-pricing"])[0];
const other = registry.sources.find(source => source.url === "https://api-docs.deepseek.com/updates")!;
const claude = factSources(registry, ["claude-lifecycle"])[0];
const weights = registry.sources.find(source => source.url === "https://huggingface.co/Qwen/Qwen3-8B")!;
const model = models.find(model => model.id === "deepseek-v4-1-flash")!;
const stamp = "2026-12-20T05:00:00Z";
const effective = "2027-01-01";
const priceScope = modelScope(model, "DeepSeek", { modelVersion: flashVersion, region: "DeepSeek API",
  mode: "Off-peak", currency: "USD", unit: "1M tokens" });
const currentValidity = { from: null, until: dateOnly(effective) };
const futureValidity = { from: dateOnly(effective), until: null };
const start: FieldRow = { scope: priceScope, field: "price.input_uncached", value: known(5), validity: currentValidity,
  locator: "fixture rate row", excerpt: "Off-peak USD per 1M input tokens: 5" };
const future: FieldRow = { ...start, value: known(3), validity: futureValidity, excerpt: "Off-peak USD per 1M input tokens from 2027-01-01: 3" };
const native = modelScope(model, "DeepSeek", { modelVersion: flashVersion, region: "DeepSeek API" });
const noWait = async () => {};
const make = (scope: Scope, field: FieldRow["field"], value: FieldRow["value"]): FieldRow => ({
  scope, field, value, validity: openInterval, locator: "fixture " + field, excerpt: "Explicit scoped fixture " + field,
});
const typedRows = [
  start, make({ ...priceScope, mode: "Peak" }, "price.input_uncached", known(9)),
  make({ ...priceScope, currency: "CNY" }, "price.input_uncached", known(30)),
  make({ ...priceScope, tier: "input <= 200K" }, "price.input_uncached", known(6)),
  make(priceScope, "price.cache_read", known(0.5)), make(priceScope, "price.cache_write", known(1.25)),
  make({ ...native, unit: "tokens" }, "capability.context", known(1000000)),
  make({ ...native, unit: "tokens" }, "capability.max_output", known(384000)),
  make(native, "capability.vision", known(true)), make(native, "capability.tools", known(false)),
  make(native, "access.restriction", known("Existing eligible accounts only")),
  make({ ...native, tier: "Existing aliases" }, "route.target", known("deepseek-v4-pro")),
  make(native, "lifecycle.state", known("deprecated")),
];
function document(rows: FieldRow[], digest: string, registered = source): FieldDocument {
  const parsed = parseFieldRows(registry, registered, rows, "live", stamp);
  return { ...parsed, adapter: adapterFor(registered), documentHash: digest, evidence: [] };
}
const page = (body: string, type = "text/html"): PageResponse => ({
  status: 200, contentType: type, body, location: null, link: null, retryAfter: null,
});
const fields = (state: ReturnType<typeof emptyFactState>) => state.sources[readTaskKey(source.url, source.accessScope)];

async function run() {
  const baseline = catalogFacts(registry);
  const argon = baseline.facts.find(fact => fact.scope.modelId === "gemini-4-argon" && fact.field === "route.target")!;
  assert.equal(argon.scope.channel, "Gemini Developer API");
  assert.deepEqual(argon.value, known("gemini-4-carbon"));
  assert.equal(argon.scope.tier, "Existing projects only");
  assert.ok(!baseline.facts.some(fact => fact.scope.modelId === "gemini-4-argon" && fact.scope.channel === "Google Cloud" && fact.field === "route.target"));
  assert.ok(baseline.unsupported.some(item => item.modelId === "gemini-4-argon" && item.channel === "Google Cloud"));
  const writes = baseline.facts.filter(fact => fact.field === "price.cache_write_multiplier");
  assert.equal(writes.length, 2);
  assert.ok(writes.every(fact => fact.scope.channel === "Gemini Developer API" && fact.validity.from?.value === "2027-01-12"));
  assert.equal(baseline.facts.filter(fact => fact.field === "price.cache_read_multiplier").length, 2);
  assert.ok(baseline.facts.some(fact => fact.scope.modelId === "deepseek-v3-2" && fact.field === "price.input_uncached" && fact.value.state === "unknown"));
  const weightModel = models.find(model => model.id === "qwen3-8b")!;
  const license = make(modelScope(weightModel, "Weights"), "weights.license", known("Apache-2.0"));
  assert.equal(parseFieldRows(registry, weights, [license], "live", stamp).facts.length, 1);
  assert.equal(parseFieldRows(registry, source, [license], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, source, [{ ...start, scope: { ...priceScope, unit: "per request" } }], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, source, [{ ...start, scope: { ...priceScope, mode: null } }], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, source, [{ ...start, scope: { ...priceScope, currency: null } }], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, source, [{ ...start, value: known("unknown") }], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, source, [{ ...start, scope: { ...priceScope, channel: "Another cloud" } }], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, source, [make(native, "capability.context", known(1000))], "live", stamp).facts.length, 0);

  // Exact version evidence is namespace- and source-bound; a null catalog snapshot is not a wildcard.
  const invented = parseFieldRows(registry, source, [{ ...start, scope: { ...priceScope, modelVersion: "invented-version" } }], "live", stamp);
  assert.equal(invented.facts.length, 0);
  assert.equal(invented.manual[0]?.code, "model_version_not_bound");
  assert.equal(parseFieldRows(registry, source, [start], "live", stamp).facts.length, 1);
  assert.equal(parseFieldRows(registry, other, [start], "live", stamp).facts.length, 1);
  assert.equal(parseFieldRows(registry, source, [{ ...start, scope: { ...priceScope, modelVersion: null } }], "live", stamp).facts.length, 0);
  assert.equal(parseFieldRows(registry, weights, [{ ...license, scope: { ...license.scope, modelVersion: flashVersion } }], "live", stamp).facts.length, 0);

  // Contradictory claims on overlapping intervals from the same source require review.
  const overlap = emptyFactState();
  const openRate = { ...start, validity: openInterval };
  const advance = "2026-12-25T05:00:00Z";
  const due = effective + "T05:00:00Z";
  recordFieldDocument(registry, overlap, source, document([openRate, future], "same-source-overlap"), advance);
  evaluatePoliciesAndConflicts(registry, overlap, advance);
  const conflictBefore = factReport(registry, { ...emptyState(), facts: overlap }, advance);
  assert.equal(conflictBefore.activeConflicts.length, 1);
  assert.equal(conflictBefore.currentObservedFacts.filter(fact => fact.phase === "current").length, 1);
  assert.equal(conflictBefore.currentObservedFacts.filter(fact => fact.phase === "future").length, 1);
  evaluatePoliciesAndConflicts(registry, overlap, due);
  const conflictDue = factReport(registry, { ...emptyState(), facts: overlap }, due);
  assert.equal(conflictDue.activeConflicts.length, 1);
  assert.equal(conflictDue.currentObservedFacts.filter(fact => fact.phase === "conflict" && fact.temporalPhase === "current").length, 2);
  assert.equal(conflictDue.pending.filter(event => event.kind === "conflict").length, 1);
  recordFieldDocument(registry, overlap, source, document([start, future], "explicit-closure"), due);
  evaluatePoliciesAndConflicts(registry, overlap, due);
  const resolvedOverlap = factReport(registry, { ...emptyState(), facts: overlap }, due);
  assert.equal(resolvedOverlap.activeConflicts.length, 0);
  assert.equal(resolvedOverlap.currentObservedFacts.filter(fact => fact.phase === "historical").length, 1);
  assert.equal(resolvedOverlap.currentObservedFacts.filter(fact => fact.phase === "current").length, 1);
  assert.equal(resolvedOverlap.pending.filter(event => event.kind === "conflict").length, 1);

  // Shared policy scope/date uses one reference set, including fields discovered later.
  const multi = emptyFactState();
  const outputExpiry = { ...start, field: "price.output" as const, value: known(8), excerpt: "Output rate ends on the same day" };
  const firstExpiry = document([start], "one-expiry");
  recordFieldDocument(registry, multi, source, firstExpiry, advance);
  evaluatePoliciesAndConflicts(registry, multi, advance);
  const multiDoc = document([start, outputExpiry], "two-expiry");
  recordFieldDocument(registry, multi, source, multiDoc, due);
  evaluatePoliciesAndConflicts(registry, multi, due);
  const policyView = factReport(registry, { ...emptyState(), facts: multi }, due);
  const expectedLinks = multiDoc.facts.map(fact => fact.id).sort();
  const expiry = policyView.policies.filter(policy => policy.kind === "expiry" && policy.sourceId === source.id &&
    policy.date.value === effective && JSON.stringify(policy.scope) === JSON.stringify(priceScope));
  assert.equal(expiry.length, 1);
  assert.deepEqual(expiry[0].facts, expectedLinks);
  const stages = policyView.pending.filter(event => event.policy?.id === expiry[0].id);
  assert.equal(stages.length, 2);
  assert.ok(stages.every(event => JSON.stringify(event.policy?.facts) === JSON.stringify(expectedLinks)));
  evaluatePoliciesAndConflicts(registry, multi, due);
  assert.equal(multi.events.filter(event => event.policy?.id === expiry[0].id).length, 2);

  const state = emptyFactState();
  const first = recordFieldDocument(registry, state, source, document(typedRows, "initial"), stamp);
  assert.equal(first.latest.facts.length, typedRows.length);
  assert.equal(new Set(first.latest.facts.map(fact => fact.key)).size, typedRows.length);
  assert.ok(state.events.every(event => event.kind.startsWith("initial")));
  const initialRate = first.latest.facts[0];
  const confirmed = initialRate.lastHumanConfirmedAt;
  const count = state.events.length;
  recordFieldDocument(registry, state, source, document([...typedRows].reverse(), "initial"), "2026-12-21T05:00:00Z");
  assert.equal(state.events.length, count);
  assert.equal(fields(state).latest?.version, first.latest.version);
  assert.equal(fields(state).lastKnown.find(fact => fact.field === start.field && fact.scope.mode === "Off-peak" && fact.scope.currency === "USD")?.lastHumanConfirmedAt, confirmed);

  const day = "2026-12-25T05:00:00Z";
  recordFieldDocument(registry, state, source, document([...typedRows, future], "future"), day);
  const futureEvent = state.events.find(event => event.after?.validity.from?.value === effective && event.after.field === "price.input_uncached")!;
  assert.equal(futureEvent.kind, "changed");
  assert.deepEqual(futureEvent.before?.value, known(5));
  assert.deepEqual(futureEvent.after?.value, known(3));
  assert.equal(asOfPhase(futureEvent.after!, day).phase, "future");
  assert.equal(asOfPhase(futureEvent.after!, effective + "T05:00:00Z").phase, "current");
  assert.equal(asOfPhase(futureEvent.before!, effective + "T05:00:00Z").phase, "historical");
  assert.ok(asOfPhase(futureEvent.after!, effective + "T05:00:00Z").uncertainty);
  evaluatePoliciesAndConflicts(registry, state, day);
  assert.ok(state.events.some(event => event.policy?.scope.modelId === model.id && event.policy.date.value === effective && event.policyStage === "seven_day"));
  const policyEvents = state.events.filter(event => event.kind === "policy_due").length;
  evaluatePoliciesAndConflicts(registry, state, day);
  assert.equal(state.events.filter(event => event.kind === "policy_due").length, policyEvents);
  evaluatePoliciesAndConflicts(registry, state, effective + "T05:00:00Z");
  assert.ok(state.events.some(event => event.policy?.scope.modelId === model.id && event.policy.date.value === effective && event.policyStage === "due_or_overdue"));

  const changedRows = [...typedRows.slice(1), { ...start, value: known(4), excerpt: "Observed changed current fixture rate: 4" }, future];
  recordFieldDocument(registry, state, source, document(changedRows, "current-changed"), "2026-12-26T05:00:00Z");
  const changed = state.events.find(event => event.after?.value.state === "known" && event.after.value.value === 4);
  assert.equal(changed?.kind, "changed");
  recordFieldDocument(registry, state, source, document([...typedRows, future], "current-reverted"), "2026-12-27T05:00:00Z");
  assert.ok(state.events.some(event => event.kind === "reverted" && event.after?.value.state === "known" && event.after.value.value === 5));
  const unknownRows = [{ ...start, value: unknown("Current rate removed from source") }, ...typedRows.slice(1), future];
  recordFieldDocument(registry, state, source, document(unknownRows, "unknown"), "2026-12-28T05:00:00Z");
  assert.ok(state.events.some(event => event.kind === "unknown" && event.after?.value.state === "unknown"));
  assert.ok(fields(state).lastKnown.some(fact => fact.field === start.field && fact.value.state === "known" && fact.value.value === 5));
  assert.ok(!fields(state).lastKnown.some(fact => fact.field === start.field && fact.value.state === "known" && fact.value.value === 0));
  const unknownCount = state.events.filter(event => event.kind === "unknown").length;
  recordFieldDocument(registry, state, source, document(unknownRows, "unknown-unrelated-page-copy-change"), "2026-12-29T05:00:00Z");
  assert.equal(state.events.filter(event => event.kind === "unknown").length, unknownCount);
  assert.ok(state.events.some(event => event.kind === "document_changed"));


  recordFieldDocument(registry, state, other, document([{ ...start, value: known(7), excerpt: "Conflicting fixture source 7" }], "conflict", other), stamp);
  evaluatePoliciesAndConflicts(registry, state, stamp);
  const report = factReport(registry, { ...emptyState(), facts: state }, stamp);
  assert.ok(report.routeWarnings.some(warning => warning.scope.modelId === "gemini-4-argon" &&
    warning.scope.channel === "Gemini Developer API" && /not independent/.test(warning.warning)));
  assert.ok(report.activeConflicts.some(pair => pair.some(f => f.value.state === "known" && f.value.value === 7) && pair.some(f => f.value.state === "known" && f.value.value === 5)));
  assert.ok(report.pending.some(event => event.kind === "conflict" && event.phase === "conflict" && event.priority === "urgent"));
  const conflictCount = state.events.filter(event => event.kind === "conflict").length;
  evaluatePoliciesAndConflicts(registry, state, stamp);
  assert.equal(state.events.filter(event => event.kind === "conflict").length, conflictCount);
  const discovery = { ...emptyState(), facts: state };
  const last = JSON.stringify(fields(state).lastKnown);
  const snapshot = JSON.stringify(fields(state).latest);
  const failures = await checkFacts(registry, discovery, [source], async () => { throw new DiscoveryFailure("timeout", false, true); },
    { now: () => new Date(stamp), delay: noWait });
  assert.equal(failures.items[0].status, "failed");
  assert.equal(JSON.stringify(fields(state).lastKnown), last);
  assert.equal(JSON.stringify(fields(state).latest), snapshot);
  assert.equal(factReport(registry, discovery, stamp).activeConflicts.length, report.activeConflicts.length);
  recordFieldDocument(registry, state, source, document([...typedRows, future], "current-reverted"), stamp);
  assert.equal(fields(state).lastError, undefined);

  const genericSource = registry.sources.find(source => source.url === "https://developers.openai.com/api/docs/changelog")!;
  const baseHtml = "<main><h1>Model pricing and context review</h1><p>" + "Model documentation clarifies the API context window and price conditions. ".repeat(4) + "</p></main>";
  const genericA = extractFields(registry, genericSource, page(baseHtml + "<footer>Page footer v1</footer>"), stamp);
  const genericB = extractFields(registry, genericSource, page(baseHtml + "<footer>Page footer v2</footer>"), stamp);
  assert.equal(genericA.documentHash, genericB.documentHash);
  assert.equal(genericA.facts.length, 0);
  recordFieldDocument(registry, state, genericSource, genericA, stamp);
  const beforeNoise = state.events.length;
  recordFieldDocument(registry, state, genericSource, genericB, stamp);
  assert.equal(state.events.length, beforeNoise);
  const genericC = extractFields(registry, genericSource, page(baseHtml.replace("price conditions", "updated API availability")), stamp);
  recordFieldDocument(registry, state, genericSource, genericC, stamp);
  assert.ok(state.events.some(event => event.kind === "document_changed" && event.sourceIds.includes(genericSource.id)));

  const lifecycle = "| API model name | Current state | Deprecated | Tentative retirement date |\n| --- | --- | --- | --- |\n| claude-opus-4-5-20251101 | Deprecated | November 23, 2026 | January 22, 2027 |\n| claude-fable-5-2 | Active | N/A | Not sooner than November 9, 2027 |";
  const parsed = extractFields(registry, claude, page(lifecycle, "text/markdown"), stamp);
  assert.ok(parsed.facts.some(fact => fact.field === "lifecycle.retirement" && fact.value.state === "known" && fact.value.value === "2027-01-22"));
  assert.ok(parsed.manual.some(signal => signal.code === "retirement_not_exact"));
  assert.ok(!parsed.facts.some(fact => fact.scope.modelId === "fable-5-2" && fact.field === "lifecycle.retirement"));

  let attempts = 0;
  await assert.rejects(() => collectFactPage(registry, source, async () => {
    attempts++; return { ...page(""), status: 302, location: "https://unapproved.example/anything" };
  }, noWait), /outside/);
  assert.equal(attempts, 1);
  const glm = registry.sources.find(source => source.status === "manual_review")!;
  await assert.rejects(() => collectFactPage(registry, glm, async () => { throw new Error("must not request"); }, noWait), /approved/);
  assert.throws(() => factSources(registry, ["https://unapproved.example/anything"]), /approved/);
  const dir = mkdtempSync(join(tmpdir(), "pairvu-o4-fixture-"));
  try {
    await withDiscoveryState(dir, async current => { Object.assign(current, JSON.parse(JSON.stringify(discovery))); });
    const saved = readFileSync(join(dir, "state.json"), "utf8");
    const cliReport = JSON.parse(execFileSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", "facts-report", "--state-dir", dir],
      { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }));
    assert.equal(cliReport.pending.length, state.events.length);
    assert.equal(readFileSync(join(dir, "state.json"), "utf8"), saved);
    const rejected = spawnSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", "facts-check", "--source", "unknown", "--state-dir", dir]);
    assert.equal(rejected.status, 1);
    assert.equal(readFileSync(join(dir, "state.json"), "utf8"), saved);
    mkdirSync(join(dir, "lock"));
    try {
      await assert.rejects(() => withDiscoveryState(dir, async () => {}), /locked/);
      assert.equal(loadState(dir).facts?.events.length, state.events.length);
    } finally { rmdirSync(join(dir, "lock")); }
  } finally { rmSync(dir, { recursive: true, force: true }); }

  console.log("PASS O4 exact scope and units, future pricing/dated policies, conflicts, failure and reversion, manual/noise, source guards and CLI isolation");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
