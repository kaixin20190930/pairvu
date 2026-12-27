import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { models } from "../lib/models/catalog";
import { buildRegistry } from "./model-operations/registry";
import { discover, emptyState, loadState, selectSources, withDiscoveryState, type DiscoveryState } from "./model-operations/discovery-state";
import { decideIntake, intakeCandidates, intakeReport, type Candidate, type Identity, type IdentityClaim, type Target } from "./model-operations/intake";
import { DiscoveryFailure, type PageResponse } from "./model-operations/discovery-read";
import { checkFacts, emptyFactState, evaluatePoliciesAndConflicts, factSources, recordFieldDocument } from "./model-operations/fact-state";
import { catalogFacts, flashVersion, modelScope } from "./model-operations/fact-baseline";
import { dateOnly, known, openInterval, parseFieldRows, type FieldRow } from "./model-operations/field-facts";
import { adapterFor, type FieldDocument } from "./model-operations/fact-adapters";
import { impactForExisting, runtimeBaseline } from "./model-operations/draft-impact";
import { buildDrafts, draftReport, exportDraft, reviewDraft, type Draft, type DraftReviewInput } from "./model-operations/drafts";

const registry = buildRegistry();
const baseline = runtimeBaseline();
const state = emptyState();
const hf = selectSources(registry, "weights")[0];
const deep = factSources(registry, ["deepseek-pricing"])[0];
const other = registry.sources.find(source => source.url === "https://api-docs.deepseek.com/updates")!;
const model = models.find(model => model.id === "deepseek-v4-1-flash")!;
const stamp = "2026-12-20T04:30:00Z";
const now = new Date(stamp);
const native = modelScope(model, "DeepSeek", { modelVersion: flashVersion, region: "DeepSeek API" });
const priceScope = { ...native, mode: "Off-peak", currency: "USD", unit: "1M tokens" };
const row = (scope: FieldRow["scope"], field: FieldRow["field"], value: FieldRow["value"], validity = openInterval): FieldRow => ({
  scope, field, value, validity, locator: "Explicit scoped fixture / " + field, excerpt: "Verified exact observed fixture " + field + " " + JSON.stringify(value),
});
const rate5 = row(priceScope, "price.input_uncached", known(5));
const rate3 = row(priceScope, "price.input_uncached", known(3));
const contextBefore = row({ ...native, unit: "tokens" }, "capability.context", known(1000000));
const contextAfter = row({ ...native, unit: "tokens" }, "capability.context", known(900000));
const visionBefore = row(native, "capability.vision", known(true));
const visionAfter = row(native, "capability.vision", known(false));
const sibling = [row({ ...priceScope, currency: "CNY" }, "price.input_uncached", known(30)),
  row({ ...priceScope, mode: "Peak" }, "price.input_uncached", known(9)), row(priceScope, "price.cache_read", known(0.5))];
const oldRows = [rate5, contextBefore, visionBefore, ...sibling];
const newRows = [rate3, contextAfter, visionAfter, ...sibling];

function document(rows: FieldRow[], body: string, source = deep): FieldDocument {
  const parsed = parseFieldRows(registry, source, rows, "live", stamp);
  assert.equal(parsed.manual.length, 0);
  return { ...parsed, adapter: adapterFor(source), documentHash: body, evidence: [] };
}
const page = (value: unknown): PageResponse => ({ status: 200, contentType: "application/json", body: JSON.stringify(value),
  link: null, location: null, retryAfter: null });
const id = (modelId: string): Identity => ({ developerId: "alibaba", family: "O5 fixture family", modelId,
  version: null, taskCategory: "Text generation", accessStatus: "preview" });
function identityClaim(candidate: Candidate, identity: Identity, target?: Target): IdentityClaim {
  const evidence: IdentityClaim["evidence"] = [{ sourceId: hf.id, locator: "Fixture identity", excerpt: "Official model identity " + identity.modelId,
    verifies: "identity", identity }];
  if (target) evidence.push({ sourceId: candidate.sourceId, locator: "Fixture upstream relation",
    excerpt: candidate.entry.identifier + " derivative of " + target.modelId, verifies: "relation", relation: "fine_tune", target });
  return { verification: "confirmed", relation: target ? "fine_tune" : "independent", identity, evidence,
    ...(target ? { target, derivativePurpose: "Explicit synthetic adaptation" } : {}) };
}
function item(draft: Draft, subject = state) {
  return draftReport(registry, subject, baseline, draft.id, stamp).items[0];
}
function input(draft: Draft, action: DraftReviewInput["action"] = "accept", subject = state): DraftReviewInput {
  const current = item(draft, subject);
  return { draftId: draft.id, version: current.version, expectedDecision: current.expectedDecision,
    action, actor: "fixture-operator", reason: "Explicit synthesized source and scope verification" };
}
const directReview = (draft: Draft, action: DraftReviewInput["action"], subject = state, extra: Partial<DraftReviewInput> = {}) =>
  reviewDraft(registry, subject, { ...input(draft, action, subject), ...extra }, baseline, now);

const cli = (args: string[]) => execFileSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", ...args],
  { encoding: "utf8", maxBuffer: 12 * 1024 * 1024 });
const cliResult = (args: string[]) => spawnSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", ...args],
  { encoding: "utf8", maxBuffer: 12 * 1024 * 1024 });

async function run() {
  const beforeRegistry = JSON.stringify(registry);
  await discover(registry, state, [hf], async () => page([{ id: "Qwen/O5-New" }, { id: "Qwen/O5-Derivative" }]),
    { now: () => now, delay: async () => {} });
  const root = intakeCandidates(registry, state).find(candidate => candidate.entry.identifier === "Qwen/O5-New")!;
  const derivative = intakeCandidates(registry, state).find(candidate => candidate.entry.identifier === "Qwen/O5-Derivative")!;
  const rootApproval = decideIntake(registry, state, { candidateId: root.id, evidenceVersion: root.evidenceVersion, expectedDecision: null,
    action: "approve_independent", actor: "fixture-reviewer", reason: "Explicit fixture identity", claim: identityClaim(root, id("O5-New")) }, now);
  const target = intakeReport(registry, state, derivative.id).knownTargets.find(target => target.id === rootApproval.after.record!.id)!;
  const derivativeApproval = decideIntake(registry, state, { candidateId: derivative.id, evidenceVersion: derivative.evidenceVersion,
    expectedDecision: null, action: "approve_link", actor: "fixture-reviewer", reason: "Explicit fixture derivative", claim: identityClaim(derivative, id("O5-Derivative"), target) }, now);
  state.facts = emptyFactState();
  recordFieldDocument(registry, state.facts, deep, document(oldRows, "old"), stamp);
  recordFieldDocument(registry, state.facts, deep, document(newRows, "new"), stamp);
  evaluatePoliciesAndConflicts(registry, state.facts, stamp);
  const originalSources = JSON.stringify({ sources: state.sources, runs: state.runs, intake: state.intake, facts: state.facts });

  const drafts = buildDrafts(registry, state, baseline, stamp).drafts;
  const profile = drafts.find(draft => draft.referenceId === root.id)!;
  const derivativeProfile = drafts.find(draft => draft.referenceId === derivative.id)!;
  const price = drafts.find(draft => draft.patch?.field === "price.input_uncached" && draft.patch.after.value.state === "known" &&
    draft.patch.after.value.value === 3)!;
  const context = drafts.find(draft => draft.patch?.field === "capability.context" && draft.patch.after.value.state === "known" &&
    draft.patch.after.value.value === 900000)!;
  const vision = drafts.find(draft => draft.patch?.field === "capability.vision" && draft.patch.after.value.state === "known" &&
    draft.patch.after.value.value === false)!;
  assert.equal(profile.eligibility, "eligible");
  assert.equal(derivativeProfile.eligibility, "eligible");
  assert.equal(profile.profile?.publicSlug, null);
  assert.equal(profile.profile?.profileModules.length, 7);
  assert.equal(profile.profile?.tasks.length, 6);
  assert.ok(profile.profile?.tasks.every(task => task.status === "pending" && !!task.reason && !!task.check));
  assert.ok(profile.profile?.profileModules.some(module => module.status === "unknown"));
  assert.ok(profile.impact.affected.every(view => view.route === null));
  assert.equal(derivativeProfile.profile?.sourceRecord.targetApprovalId, rootApproval.id);
  assert.equal(price.eligibility, "eligible");
  assert.equal(price.risk, "high");
  assert.deepEqual(price.patch?.before.value, known(5));
  assert.deepEqual(price.patch?.after.value, known(3));
  assert.equal(price.patch?.differencePercent, -40);
  assert.deepEqual(price.patch?.scope, priceScope);
  assert.ok(price.patch?.catalogBaseline.some(fact => fact.value.state === "known" && fact.value.value === 0.15));
  assert.ok(price.patch?.unaffected.some(text => text.includes("cache")));
  const routes = new Set(price.impact.affected.map(view => view.route));
  for (const route of ["/", "/models", "/models/deepseek-v4-1-flash", "/llm-pricing", "/leaderboard", "/compare",
    "/compare#tasks", "/compare?replacement=deepseek-v4-1-flash#tasks", "/compare#workload-cost", "/llm-pricing#workload-cost"]) assert.ok(routes.has(route), route);
  assert.ok([...routes].some(route => route === "/compare/deepseek-v4-1-flash-vs-deepseek-v3-2"));
  assert.ok(price.impact.affected.some(view => view.references.includes("components/DeepSeekFlashDetails.tsx")));
  assert.equal(price.impact.taskChecks.length, 6);
  assert.equal(price.impact.workloadEstimator.applicable, true);
  assert.equal(price.impact.workloadEstimator.tariffKind, "deepseek");
  assert.equal(price.impact.fixedMigrationReport.recalculate, false);
  const peakQuote = catalogFacts(registry).facts.find(fact => fact.scope.modelId === model.id &&
    fact.field === "price.input_uncached" && fact.scope.mode === "Peak")!;
  const peakImpact = impactForExisting(model.id, peakQuote, true, baseline);
  assert.equal(peakImpact.affected.find(view => view.purpose === "home price matrix")?.propagation, "manual_prose_review");
  assert.equal(peakImpact.workloadEstimator.applicable, true);
  const lunaQuote = catalogFacts(registry).facts.find(fact => fact.scope.modelId === "gpt-6-luna" && fact.field === "price.input_uncached")!;
  const lunaImpact = impactForExisting("gpt-6-luna", lunaQuote, true, baseline);
  assert.equal(lunaImpact.workloadEstimator.applicable, true);
  assert.equal(lunaImpact.fixedMigrationReport.relevant, true);
  assert.equal(lunaImpact.fixedMigrationReport.recalculate, false);
  assert.ok(lunaImpact.affected.some(view => view.route === "/compare#migration-report" && view.propagation === "historical_evidence"));
  const carbonHistory = catalogFacts(registry).facts.find(fact => fact.scope.modelId === "gemini-4-carbon" &&
    fact.field === "price.input_uncached" && fact.validity.until)!;
  const carbonCurrent = catalogFacts(registry).facts.find(fact => fact.scope.modelId === "gemini-4-carbon" &&
    fact.field === "price.input_uncached" && !fact.validity.until)!;
  const historicalImpact = impactForExisting("gemini-4-carbon", carbonHistory, true, baseline, stamp);
  assert.equal(historicalImpact.workloadEstimator.applicable, false);
  assert.match(historicalImpact.workloadEstimator.reason, /review-only/);
  assert.equal(historicalImpact.affected.find(view => view.purpose === "3B workload estimator")?.propagation, "shared_data_reference");
  assert.equal(impactForExisting("gemini-4-carbon", carbonCurrent, true, baseline, stamp).workloadEstimator.applicable, true);
  assert.equal(impactForExisting("gemini-4-carbon", carbonCurrent, true, baseline, "2026-11-30T04:30:00Z").workloadEstimator.applicable, false);
  assert.equal(impactForExisting("gemini-4-carbon", carbonCurrent, true, baseline, stamp, false).workloadEstimator.applicable, false);

  assert.equal(context.risk, "low");
  assert.equal(vision.risk, "low");

  // Accepted synthetic new and old draft packages through actual isolated CLI, including mixed partial batch.
  const dir = mkdtempSync(join(tmpdir(), "pairvu-o5-fixture-"));
  try {
    await withDiscoveryState(dir, async local => { Object.assign(local, JSON.parse(JSON.stringify(state))); });
    const readOnlyBefore = readFileSync(join(dir, "state.json"), "utf8");
    const preview = JSON.parse(cli(["drafts", "--draft", price.id, "--state-dir", dir]));
    assert.equal(preview.items[0].version, price.version);
    assert.equal(readFileSync(join(dir, "state.json"), "utf8"), readOnlyBefore);
    for (const draft of [profile, price]) {
      const file = draft.kind === "new_model" ? "profile.json" : "price.json";
      writeFileSync(join(dir, file), JSON.stringify(input(draft)), { mode: 0o600 });
      const decision = JSON.parse(cli(["draft-review", "--input", file, "--state-dir", dir]));
      assert.equal(decision.after.status, "accepted");
      const pkg = JSON.parse(cli(["draft-export", "--draft", draft.id, "--state-dir", dir]));
      assert.equal(pkg.approval.id, decision.id);
      assert.equal(pkg.draftVersion, draft.version);
      assert.equal(pkg.baseline.fingerprint, baseline.baseline.fingerprint);
      assert.equal(pkg.baseline.commit, baseline.baseline.commit);
      assert.ok(pkg.rollback.length);
      assert.ok(pkg.requiredTests.length);
      if (draft.kind === "field_patch") assert.equal(pkg.proposed.differencePercent, -40);
      else assert.equal(pkg.proposed.publicSlug, null);
    }
    const local = loadState(dir);
    const low1 = input(context, "accept", local), low2 = input(vision, "accept", local);
    const high = input(price, "accept", local);
    const batch = { items: [low1, high, low1, { ...low2, version: "stale-draft-version" }, low2] };
    writeFileSync(join(dir, "batch.json"), JSON.stringify(batch), { mode: 0o600 });
    const result = cliResult(["draft-review-batch", "--input", "batch.json", "--state-dir", dir]);
    assert.equal(result.status, 2);
    const rows = JSON.parse(result.stdout);
    assert.deepEqual(rows.map((item: { status: string }) => item.status), ["recorded", "rejected", "rejected", "rejected", "recorded"]);
    assert.match(rows[1].error, /High-risk/);
    const saved = readFileSync(join(dir, "state.json"), "utf8");
    const retry = cliResult(["draft-review-batch", "--input", "batch.json", "--state-dir", dir]);
    assert.equal(retry.status, 2);
    assert.equal(readFileSync(join(dir, "state.json"), "utf8"), saved);
    assert.equal(loadState(dir).drafts?.audit.length, 4);
    assert.equal(JSON.stringify({ sources: loadState(dir).sources, runs: loadState(dir).runs, intake: loadState(dir).intake,
      facts: loadState(dir).facts }), originalSources);
    mkdirSync(join(dir, "lock"));
    try {
      const busy = cliResult(["draft-review", "--input", "price.json", "--state-dir", dir]);
      assert.equal(busy.status, 1);
      assert.match(busy.stderr, /locked/);
      assert.equal(readFileSync(join(dir, "state.json"), "utf8"), saved);
    } finally { rmdirSync(join(dir, "lock")); }
  } finally { rmSync(dir, { recursive: true, force: true }); }

  const firstPrice = directReview(price, "accept");
  const firstProfile = directReview(profile, "accept");
  directReview(derivativeProfile, "accept");
  const rejected = directReview(price, "reject");
  assert.equal(rejected.before?.status, "accepted");
  assert.throws(() => exportDraft(registry, state, price.id, baseline, stamp), /effective current acceptance/);
  const undone = directReview(price, "undo");
  assert.equal(undone.after.status, "accepted");
  assert.equal(undone.priorDecision, rejected.id);
  assert.equal(exportDraft(registry, state, price.id, baseline, stamp).approval.id, firstPrice.id);
  const secondAcceptance = directReview(price, "accept", state, { actor: "second-fixture-reviewer" });
  assert.equal(exportDraft(registry, state, price.id, baseline, stamp).approval.id, secondAcceptance.id);
  const undoAcceptance = directReview(price, "undo");
  assert.equal(undoAcceptance.after.acceptanceId, firstPrice.id);
  assert.equal(exportDraft(registry, state, price.id, baseline, stamp).approval.id, firstPrice.id);
  const deferred = directReview(price, "defer", state, { deferredUntil: "2026-12-27T04:30:00Z" });
  assert.equal(deferred.after.status, "deferred");
  const returned = directReview(price, "return_evidence");
  assert.equal(returned.after.status, "needs_evidence");
  directReview(price, "undo");
  directReview(price, "accept");
  assert.throws(() => reviewDraft(registry, state, { ...input(price), expectedDecision: firstPrice.id }, baseline, now), /Stale draft review revision/);
  assert.equal(exportDraft(registry, state, profile.id, baseline, stamp).approval.id, firstProfile.id);

  // Unrelated page copy / refreshed timestamps do not rotate an exact draft.
  const previous = item(price).version;
  recordFieldDocument(registry, state.facts, deep, document([...newRows].reverse(), "new-unrelated-document-copy"), stamp);
  assert.equal(item(price).version, previous);
  assert.doesNotThrow(() => exportDraft(registry, state, price.id, baseline, stamp));
  const changedBase = { ...baseline, baseline: { ...baseline.baseline, fingerprint: "changed-runtime-content" } };
  assert.ok(draftReport(registry, state, changedBase, price.id, stamp).items[0].review?.stale);
  assert.throws(() => exportDraft(registry, state, price.id, changedBase, stamp), /effective current acceptance/);

  await checkFacts(registry, state, [deep], async () => { throw new DiscoveryFailure("timeout"); }, { now: () => now, delay: async () => {} });
  assert.ok(item(price).review?.stale);
  assert.throws(() => exportDraft(registry, state, price.id, baseline, stamp), /effective current acceptance/);
  recordFieldDocument(registry, state.facts, deep, document(newRows, "new"), stamp);
  assert.equal(item(price).eligibility, "eligible");
  assert.ok(item(price).review?.stale);
  directReview(price, "accept");

  recordFieldDocument(registry, state.facts, other, document([row(priceScope, "price.input_uncached", known(4))], "conflict", other), stamp);
  evaluatePoliciesAndConflicts(registry, state.facts, stamp);
  assert.equal(item(price).phase, "conflict");
  assert.equal(item(price).eligibility, "blocked");
  assert.throws(() => directReview(price, "accept"), /not eligible/);
  assert.throws(() => exportDraft(registry, state, price.id, baseline, stamp), /effective current acceptance/);

  // Exact value reversion is a new transition, not permission to reapprove an older before/after pair.
  const reversion = { ...emptyState(), facts: emptyFactState() };
  recordFieldDocument(registry, reversion.facts, deep, document(oldRows, "before-five"), stamp);
  recordFieldDocument(registry, reversion.facts, deep, document(newRows, "first-three"), stamp);
  const oldTransition = buildDrafts(registry, reversion, baseline, stamp).drafts.find(draft =>
    draft.patch?.field === "price.input_uncached" && draft.patch.before.value.state === "known" &&
    draft.patch.before.value.value === 5 && draft.patch.after.value.state === "known" && draft.patch.after.value.value === 3)!;
  const unrelated = buildDrafts(registry, reversion, baseline, stamp).drafts.find(draft =>
    draft.patch?.field === "capability.context" && draft.patch.after.value.state === "known" && draft.patch.after.value.value === 900000)!;
  const oldAcceptance = directReview(oldTransition, "accept", reversion);
  const unrelatedAcceptance = directReview(unrelated, "accept", reversion);
  const unrelatedVersion = item(unrelated, reversion).version;
  const rate4 = row(priceScope, "price.input_uncached", known(4));
  recordFieldDocument(registry, reversion.facts, deep, document([rate4, contextAfter, visionAfter, ...sibling], "four"), stamp);
  recordFieldDocument(registry, reversion.facts, deep, document(newRows, "return-three"), stamp);
  const oldReverted = item(oldTransition, reversion);
  assert.equal(oldReverted.phase, "historical");
  assert.equal(oldReverted.eligibility, "blocked");
  assert.ok(oldReverted.review?.stale);
  assert.equal(oldReverted.patch?.currentRate, false);
  assert.equal(oldReverted.impact.workloadEstimator.applicable, false);
  assert.match(oldReverted.reasons.join(" "), /Superseded/);
  assert.throws(() => directReview(oldTransition, "accept", reversion), /not eligible/);
  assert.throws(() => exportDraft(registry, reversion, oldTransition.id, baseline, stamp), /effective current acceptance/);
  assert.equal(reversion.drafts!.audit[0].id, oldAcceptance.id);
  const latestTransition = buildDrafts(registry, reversion, baseline, stamp).drafts.find(draft =>
    draft.patch?.field === "price.input_uncached" && draft.patch.before.value.state === "known" &&
    draft.patch.before.value.value === 4 && draft.patch.after.value.state === "known" && draft.patch.after.value.value === 3)!;
  assert.equal(latestTransition.eligibility, "eligible");
  assert.equal(latestTransition.patch?.differencePercent, -25);
  directReview(latestTransition, "accept", reversion);
  const latestPackage = exportDraft(registry, reversion, latestTransition.id, baseline, stamp);
  assert.ok(latestPackage.proposed && "differencePercent" in latestPackage.proposed && latestPackage.proposed.differencePercent === -25);
  assert.equal(item(unrelated, reversion).version, unrelatedVersion);
  assert.equal(exportDraft(registry, reversion, unrelated.id, baseline, stamp).approval.id, unrelatedAcceptance.id);

  // A stale or wrong internal target invalidates the dependent new record.
  decideIntake(registry, state, { candidateId: root.id, evidenceVersion: root.evidenceVersion, expectedDecision: rootApproval.id,
    action: "undo", actor: "fixture-reviewer", reason: "Withdraw fixture upstream identity" }, now);
  assert.ok(item(derivativeProfile).review?.stale);
  assert.equal(item(derivativeProfile).eligibility, "needs_evidence");
  assert.throws(() => exportDraft(registry, state, derivativeProfile.id, baseline, stamp), /effective current acceptance/);
  assert.equal(item(profile).eligibility, "blocked");
  assert.throws(() => exportDraft(registry, state, profile.id, baseline, stamp), /effective current acceptance/);
  assert.equal(derivativeApproval.after.record?.targetApprovalId, rootApproval.id);

  // A future rate is a proposal only until a due-day observation, even if the date boundary passed.
  const futureState = { ...emptyState(), facts: emptyFactState() };
  const effective = dateOnly("2027-01-01");
  const ending = { ...rate5, validity: { from: null, until: effective } };
  const announced = { ...rate3, validity: { from: effective, until: null } };
  recordFieldDocument(registry, futureState.facts, deep, document([ending], "ending"), stamp);
  recordFieldDocument(registry, futureState.facts, deep, document([ending, announced], "announced"), stamp);
  const future = buildDrafts(registry, futureState, baseline, stamp).drafts.find(draft => draft.patch?.after.validity.from?.value === effective.value)!;
  assert.equal(future.phase, "future");
  assert.equal(future.eligibility, "blocked");
  assert.equal(future.patch?.currentRate, false);
  const due = "2027-01-01T04:30:00Z";
  const dueBefore = draftReport(registry, futureState, baseline, future.id, due).items[0];
  assert.equal(dueBefore.phase, "current");
  assert.equal(dueBefore.eligibility, "needs_evidence");
  recordFieldDocument(registry, futureState.facts, deep, document([ending, announced], "announced"), due);
  const dueAfter = draftReport(registry, futureState, baseline, future.id, due).items[0];
  assert.equal(dueAfter.eligibility, "eligible");
  assert.equal(dueAfter.patch?.currentObservation?.observedAt, due);
  assert.notEqual(dueAfter.version, future.version);

  const corrupt = JSON.parse(JSON.stringify(futureState)) as DiscoveryState;
  const corruptEvent = corrupt.facts!.events.find(event => event.id === future.referenceId)!;
  corruptEvent.after!.scope.currency = "CNY";
  const broken = draftReport(registry, corrupt, baseline, future.id, due).items[0];
  assert.equal(broken.eligibility, "needs_evidence");

  // A forwarded native quote cannot be approved as a distinct current price.
  const argon = models.find(model => model.id === "gemini-4-argon")!;
  const google = registry.sources.find(source => source.url === "https://aistudio.google.com/docs/pricing")!;
  const quote = argon.pricing[0];
  const argonScope = modelScope(argon, quote.channel, { region: quote.region, mode: quote.mode, currency: quote.currency, unit: quote.unit });
  const forwarded = { ...emptyState(), facts: emptyFactState() };
  recordFieldDocument(registry, forwarded.facts, google, document([row(argonScope, "price.input_uncached", known(5))], "before", google), stamp);
  recordFieldDocument(registry, forwarded.facts, google, document([row(argonScope, "price.input_uncached", known(3))], "after", google), stamp);
  const forwardedDraft = buildDrafts(registry, forwarded, baseline, stamp).drafts.find(draft => draft.patch?.after.value.state === "known" &&
    draft.patch.after.value.value === 3)!;
  assert.equal(forwardedDraft.eligibility, "blocked");
  assert.match(forwardedDraft.routeWarning!, /gemini-4-carbon/);
  assert.match(forwardedDraft.routeWarning!, /do not compare/);
  assert.ok(forwardedDraft.impact.routeChecks.some(check => check.pair === "gemini-4-argon-vs-gemini-4-carbon" &&
    check.channel === "Gemini Developer API" && check.independentComparison === false));
  assert.equal(JSON.stringify(registry), beforeRegistry);
  console.log("PASS O5 synthetic profile/price, exact impact and -40%, current package and partial CLI batch, source/base/target staleness, policy/conflict/route and isolation");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
