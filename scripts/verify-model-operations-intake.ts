import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRegistry } from "./model-operations/registry";
import { discover, emptyState, loadState, selectSources, withDiscoveryState } from "./model-operations/discovery-state";
import type { PageResponse, Transport } from "./model-operations/discovery-read";
import { decideIntake, intakeCandidates, intakeReport, modelIdentityId, type Candidate, type Identity,
  type IdentityClaim, type Relation, type ReviewInput, type Target } from "./model-operations/intake";
import { assessMaintenance, gradeForScore, maintenanceWeights, type Dimension, type Signal } from "./model-operations/intake-score";

const registry = buildRegistry();
const state = emptyState();
const weights = selectSources(registry, "weights")[0];
const channel = selectSources(registry, "commercial")[0];
const release = selectSources(registry, "release")[0];
const stamp = new Date("2026-12-20T04:00:00Z");
const at = () => stamp;
const weightNames = ["Fixture-NewFamily", "Fixture-Regular", "gpt-5-2", "fixture-quant-GGUF", "fixture-mirror",
  "fixture-fine-tune", "fixture-checkpoint", "fixture-rumor", "qwen3-8b", "fixture-missing", "fixture-dependent-derivative"];
const channelIds = ["~qwen/qwen-latest", "qwen/qwen-fixture-uk", "qwen/qwen-fixture-cn", "qwen/Fixture-LinkAlternative",
  "qwen/Fixture-NewFamily-Hosted", "qwen/fixture-dependent-derivative-hosted"];
const changelog = '<article><h1>Change Log</h1><h2>Date: 2026-12-14</h2><h3 id="deepseek-v32-v2">DeepSeek-V3.2-v2 Update</h3><p>Fixture entry</p></article>';
function jsonResponse(body: unknown): PageResponse {
  return { status: 200, contentType: "application/json", body: JSON.stringify(body), link: null, location: null, retryAfter: null };
}
const transport: Transport = async (_url, source) => source.id === weights.id
  ? jsonResponse(weightNames.map(name => ({ id: "Qwen/" + name })))
  : source.id === channel.id ? jsonResponse({ data: channelIds.map(id => ({ id })) })
  : { ...jsonResponse({}), contentType: "text/html", body: changelog };

function item(identifier: string) {
  const match = intakeCandidates(registry, state).find(candidate => candidate.entry.identifier === identifier);
  assert.ok(match, identifier);
  return match;
}
function identity(modelId: string, family = "Qwen", developerId = "alibaba", version: string | null = null): Identity {
  return { modelId, family, developerId, version, taskCategory: "Text generation", accessStatus: "preview" };
}
const qwenTarget: Target = { id: modelIdentityId("alibaba", "qwen3-8b"), developerId: "alibaba", modelId: "qwen3-8b", approvalDecisionId: null };
const deepseekTarget: Target = { id: modelIdentityId("deepseek", "deepseek-v3-2"), developerId: "deepseek", modelId: "deepseek-v3-2", approvalDecisionId: null };

function claim(candidate: Candidate, relation: Relation, id: Identity, target?: Target): IdentityClaim {
  const sourceId = id.developerId === "deepseek" ? release.id : weights.id;
  const evidence: IdentityClaim["evidence"] = [
    { sourceId, locator: "fixture-identity", excerpt: "Verified fixture identity " + id.modelId + (id.version ? " version " + id.version : ""), verifies: "identity", identity: id },
  ];
  if (target) evidence.push({ sourceId: candidate.sourceId, locator: candidate.entry.evidence.locator,
    excerpt: candidate.entry.identifier + " explicitly " + relation + " " + target.modelId,
    verifies: "relation", target, relation });
  return { verification: "confirmed", identity: id, relation, evidence, ...(target ? { target } : {}) };
}
function entryClassification(candidate: Candidate, input?: IdentityClaim) {
  return intakeReport(registry, state, candidate.id, input).items[0].suggestion;
}
function submit(candidate: Candidate, action: ReviewInput["action"], claim?: IdentityClaim, extra: Partial<ReviewInput> = {}) {
  const expectedDecision = intakeReport(registry, state, candidate.id).items[0].expectedDecision;
  return decideIntake(registry, state, { candidateId: candidate.id, evidenceVersion: candidate.evidenceVersion,
    expectedDecision, action, actor: "fixture-reviewer", reason: "Explicit fixture reason", ...(claim ? { claim } : {}), ...extra }, stamp);
}
function channelClaim(candidate: Candidate, relation: "channel" | "alias_forwarding", region: string) {
  return { ...claim(candidate, relation, identity("qwen3-8b"), qwenTarget),
    channel: { provider: "OpenRouter", region, requestId: candidate.entry.identifier } };
}

function checkScoring() {
  const dimensions = Object.keys(maintenanceWeights) as Dimension[];
  const known = (selected: Dimension[]) => Object.fromEntries(dimensions.map(dimension => [
    dimension, { level: selected.includes(dimension) ? "sufficient" : "none", evidence: "Explicit fixture signal" } satisfies Signal,
  ]));
  for (const [value, grade, selected] of [
    [30, "C", ["demand", "credibility"]],
    [50, "B", ["demand", "adoption", "technicalValue"]],
    [70, "A", ["demand", "adoption", "credibility", "technicalValue", "timeliness"]],
    [85, "S", ["demand", "adoption", "credibility", "technicalValue", "completeness", "timeliness"]],
  ] as const) {
    const scored = assessMaintenance({ signals: known([...selected]) }, stamp.toISOString());
    assert.equal(scored.score, value);
    assert.equal(scored.grade, grade);
    assert.equal(gradeForScore(value - 0.00001), ({ C: "D", B: "C", A: "B", S: "A" })[grade]);
  }
  const demandUnknown = assessMaintenance({ signals: {
    demand: { level: "unknown" }, credibility: { level: "sufficient", evidence: "Official source" },
    adoption: { level: "not_applicable" }, technicalValue: { level: "limited", evidence: "One signal" },
  } }, stamp.toISOString());
  assert.equal(demandUnknown.evaluatedWeight, 25);
  assert.equal(demandUnknown.points, 17.5);
  assert.equal(demandUnknown.score, 70);
  assert.equal(demandUnknown.status, "provisional");
  assert.equal(demandUnknown.provisionalReviewAt, "2026-12-27T04:00:00.000Z");
  const pending = assessMaintenance({}, stamp.toISOString());
  assert.equal(pending.evaluatedWeight, 0);
  assert.equal(pending.score, null);
  assert.equal(pending.grade, null);
  assert.equal(pending.status, "pending");
  const urgent = assessMaintenance({ signals: known([]), urgency: { reason: "retirement", evidence: "Fixture policy notice" } }, stamp.toISOString());
  assert.equal(urgent.grade, "D");
  assert.equal(urgent.queuePriority, "urgent");
  assert.equal(urgent.firstReviewDue, "2026-12-21T04:00:00.000Z");
  assert.equal(assessMaintenance({ priority: "routine_priority" }, stamp.toISOString()).firstReviewDue, "2026-12-23T04:00:00.000Z");
  assert.equal(assessMaintenance({ priority: "niche" }, stamp.toISOString()).firstReviewDue, "2026-12-27T04:00:00.000Z");
  assert.equal(assessMaintenance({}, "2026-01-31T12:00:00Z").firstReviewDue, "2026-02-28T12:00:00.000Z");
  assert.throws(() => assessMaintenance({ signals: { demand: { level: "none" } } }, stamp.toISOString()), /evidence/);
  assert.throws(() => assessMaintenance({ signals: { demand: null } } as never, stamp.toISOString()), /signal/);
  assert.throws(() => assessMaintenance({ signals: { demand: { level: "high" } } } as never, stamp.toISOString()), /level/);
  assert.throws(() => assessMaintenance({ signals: { demand: { level: ["sufficient"], evidence: "Invalid fixture" } } } as never,
    stamp.toISOString()), /Invalid signal level/);
  assert.throws(() => assessMaintenance({ signals: { madeUp: { level: "none" } } } as never, stamp.toISOString()), /dimension/);
}

async function run() {
  await discover(registry, state, [weights, channel, release], transport, { now: at, delay: async () => {} });
  assert.equal(intakeCandidates(registry, state).length, weightNames.length + channelIds.length + 1);
  const originalSources = JSON.stringify({ sources: state.sources, runs: state.runs });
  const originalRegistry = JSON.stringify(registry);
  const familyCandidate = item("Qwen/Fixture-NewFamily");
  const family = claim(familyCandidate, "independent", identity("Fixture-NewFamily", "Fixture family"));
  assert.equal(entryClassification(familyCandidate, family).classification, "new_family");
  assert.ok(!entryClassification(familyCandidate).eligible);
  const approved = submit(familyCandidate, "approve_independent", family);
  assert.equal(approved.after.status, "approved_independent");
  assert.equal(approved.after.record?.id, modelIdentityId("alibaba", "Fixture-NewFamily"));

  const regular = item("Qwen/Fixture-Regular");
  assert.equal(entryClassification(regular, claim(regular, "independent", identity("Fixture-Regular"))).classification, "independent_model");
  const sameName = item("Qwen/gpt-5-2");
  const same = claim(sameName, "independent", identity("gpt-5-2"));
  assert.equal(entryClassification(sameName, same).classification, "same_name_different_developer");
  const distinct = submit(sameName, "approve_independent", same);
  assert.notEqual(distinct.after.record?.id, modelIdentityId("openai", "gpt-5-2"));

  const version = intakeCandidates(registry, state).find(candidate => candidate.entry.kind === "release_entry")!;
  const versionClaim = claim(version, "version_snapshot", identity("deepseek-v3-2", "DeepSeek", "deepseek", "v2"), deepseekTarget);
  assert.equal(entryClassification(version, versionClaim).classification, "version_snapshot");
  assert.equal(submit(version, "approve_link", versionClaim).after.record?.namespace, "version");
  assert.throws(() => submit(version, "approve_link", claim(version, "version_snapshot",
    identity("deepseek-v3-2", "DeepSeek", "deepseek", "v"), deepseekTarget)), /verified/);

  const alias = item("~qwen/qwen-latest");
  assert.equal(entryClassification(alias).classification, "alias_forwarding");
  const aliasClaim = channelClaim(alias, "alias_forwarding", "global");
  assert.equal(submit(alias, "approve_link", aliasClaim).after.record?.namespace, "route");
  assert.throws(() => submit(alias, "approve_link", channelClaim(alias, "channel", "global")), /verified/);
  assert.throws(() => submit(alias, "approve_independent", claim(alias, "independent", identity("qwen-latest"))), /verified/);
  const aliasDerivative = { ...claim(alias, "fine_tune", identity("qwen-latest"), qwenTarget), derivativePurpose: "Fixture adaptation" };
  assert.equal(entryClassification(alias, aliasDerivative).eligible, false);
  assert.throws(() => submit(alias, "approve_link", aliasDerivative), /verified/);
  assert.throws(() => submit(alias, "approve_link", channelClaim(alias, "channel", "global") as never,
    { evidenceVersion: "evidence-incorrect" }), /Stale/);

  const uk = item("qwen/qwen-fixture-uk"), cn = item("qwen/qwen-fixture-cn");
  const ukResult = submit(uk, "approve_link", channelClaim(uk, "channel", "UK"));
  const cnResult = submit(cn, "approve_link", channelClaim(cn, "channel", "China"));
  assert.equal(ukResult.classification, "channel");
  assert.notEqual(ukResult.after.record?.id, cnResult.after.record?.id);
  const sameEntryDifferentRegion = submit(uk, "approve_link", channelClaim(uk, "channel", "Germany"));
  assert.notEqual(sameEntryDifferentRegion.after.record?.id, ukResult.after.record?.id);
  assert.equal(sameEntryDifferentRegion.before?.record?.id, ukResult.after.record?.id);
  const wrongTarget = { ...qwenTarget, developerId: "openai" };
  const incorrect = { ...claim(uk, "channel", identity("qwen3-8b"), wrongTarget),
    channel: { provider: "OpenRouter", region: "US", requestId: uk.entry.identifier } };
  assert.throws(() => submit(uk, "approve_link", incorrect), /verified/);

  const quant = item("Qwen/fixture-quant-GGUF");
  const quantClaim = { ...claim(quant, "official_quantization", identity("qwen3-8b"), qwenTarget),
    artifact: { publisher: "alibaba", repositoryId: quant.entry.identifier, format: "GGUF" } };
  assert.equal(submit(quant, "approve_link", quantClaim).classification, "official_quantization");
  const mirror = item("Qwen/fixture-mirror");
  const mirrorClaim = { ...claim(mirror, "mirror", identity("qwen3-8b"), qwenTarget),
    artifact: { publisher: "mirror-fixture", repositoryId: mirror.entry.identifier, format: "safetensors" } };
  assert.equal(submit(mirror, "approve_link", mirrorClaim).classification, "mirror");
  const derivative = item("Qwen/fixture-fine-tune");
  const tune = { ...claim(derivative, "fine_tune", identity("fixture-fine-tune"), qwenTarget), derivativePurpose: "Independent extraction adaptation" };
  const fine = submit(derivative, "approve_link", tune);
  assert.equal(fine.classification, "fine_tune");
  assert.equal(fine.after.record?.namespace, "model");
  assert.notEqual(fine.after.record?.id, qwenTarget.id);

  const checkpoint = item("Qwen/fixture-checkpoint");
  const checkpointClaim = claim(checkpoint, "intermediate_checkpoint", identity("fixture-checkpoint"));
  assert.equal(entryClassification(checkpoint, checkpointClaim).classification, "intermediate_checkpoint");
  assert.throws(() => submit(checkpoint, "approve_independent", checkpointClaim), /verified/);
  const rumor = item("Qwen/fixture-rumor");
  const rumorClaim = { verification: "unknown", relation: "rumor" } as const;
  assert.equal(entryClassification(rumor, rumorClaim).classification, "rumor");
  assert.equal(submit(rumor, "reject", rumorClaim).after.status, "rejected");
  const ambiguous = item("Qwen/qwen3-8b");
  assert.equal(entryClassification(ambiguous, claim(ambiguous, "independent", identity("qwen3-8b"))).classification, "ambiguous");
  assert.throws(() => submit(ambiguous, "approve_independent", claim(ambiguous, "independent", identity("qwen3-8b"))), /verified/);
  const missing = item("Qwen/fixture-missing");
  const incomplete = { verification: "confirmed", relation: "independent", identity: identity("fixture-missing") } as const;
  assert.ok(!entryClassification(missing, incomplete).eligible);
  assert.throws(() => submit(missing, "approve_independent", incomplete), /verified/);
  const conflict = { ...incomplete, verification: "conflict" } as const;
  assert.equal(entryClassification(missing, conflict).classification, "ambiguous");
  assert.throws(() => submit(missing, "approve_independent", conflict), /verified/);
  assert.throws(() => submit(missing, "approve_independent", claim(missing, "independent", identity("unrelated-fixture"))), /verified/);
  const wrongProof = claim(missing, "independent", identity("fixture-missing"));
  wrongProof.evidence![0].excerpt = "Verified fixture identity fixture-missing-OTHER";
  assert.ok(!entryClassification(missing, wrongProof).eligible);
  const changedProof = claim(missing, "independent", identity("fixture-missing"));
  changedProof.evidence![0].identity = identity("fixture-missing", "Different family");
  assert.throws(() => submit(missing, "approve_independent", changedProof), /complete scoped claim/);
  const returned = submit(missing, "request_evidence");
  assert.equal(returned.after.status, "needs_evidence");
  const deferred = submit(missing, "defer", undefined, { deferredUntil: "2026-12-27T04:00:00Z" });
  assert.equal(deferred.after.status, "deferred");
  const restored = submit(missing, "undo");
  assert.equal(restored.after.status, "needs_evidence");
  assert.equal(restored.priorDecision, deferred.id);

  const splitCandidate = item("qwen/Fixture-LinkAlternative");
  const linked = submit(splitCandidate, "approve_link", channelClaim(splitCandidate, "channel", "global"));
  assert.equal(linked.after.status, "approved_link");
  const independent = claim(splitCandidate, "independent", identity("Fixture-LinkAlternative"));
  assert.throws(() => submit(splitCandidate, "approve_independent", independent), /Use split/);
  const split = submit(splitCandidate, "split", independent);
  assert.equal(split.before?.record?.id, linked.after.record?.id);
  assert.equal(split.after.record?.id, modelIdentityId("alibaba", "Fixture-LinkAlternative"));
  const undone = submit(splitCandidate, "undo");
  assert.equal(undone.after.record?.id, linked.after.record?.id);
  assert.equal(undone.priorDecision, split.id);
  assert.equal(undone.sourceEventId, splitCandidate.sourceEventId);
  assert.equal(undone.sourceEvidence.contentDigest, splitCandidate.entry.evidence.contentDigest);
  assert.throws(() => submit(splitCandidate, "undo", undefined, { expectedDecision: split.id }), /revision/);
  assert.equal(JSON.stringify({ sources: state.sources, runs: state.runs }), originalSources);
  assert.equal(JSON.stringify(registry), originalRegistry);

  // A dependent must bind to the exact current internal target approval revision.
  const upstream: Target = { id: approved.after.record!.id, developerId: "alibaba", modelId: "Fixture-NewFamily", approvalDecisionId: approved.id };
  const direct = item("qwen/Fixture-NewFamily-Hosted");
  const directClaim = { ...claim(direct, "channel", identity(upstream.modelId, "Fixture family"), upstream),
    channel: { provider: "OpenRouter", region: "global", requestId: direct.entry.identifier } };
  const directApproval = submit(direct, "approve_link", directClaim);
  assert.equal(directApproval.after.record?.targetApprovalId, approved.id);
  const oldPreview = intakeReport(registry, state, direct.id, directClaim);
  assert.deepEqual(oldPreview.items[0].suggestion.target, upstream);
  assert.deepEqual(oldPreview.knownTargets.find(target => target.id === upstream.id), upstream);
  assert.deepEqual(oldPreview.knownTargets.find(target => target.id === qwenTarget.id), qwenTarget);
  const preparedInput: ReviewInput = {
    candidateId: direct.id, evidenceVersion: oldPreview.items[0].evidenceVersion,
    expectedDecision: oldPreview.items[0].expectedDecision, action: "approve_link", claim: directClaim,
    actor: "fixture-reviewer", reason: "Prepared before target revision",
  };

  const intermediate = item("Qwen/fixture-dependent-derivative");
  const intermediateClaim = { ...claim(intermediate, "fine_tune", identity("fixture-dependent-derivative"), upstream),
    derivativePurpose: "Synthetic adaptation" };
  const intermediateApproval = submit(intermediate, "approve_link", intermediateClaim);
  const downstream = item("qwen/fixture-dependent-derivative-hosted");
  const intermediateTarget: Target = { id: intermediateApproval.after.record!.id, developerId: "alibaba",
    modelId: "fixture-dependent-derivative", approvalDecisionId: intermediateApproval.id };
  const downstreamClaim = { ...claim(downstream, "channel", identity(intermediateTarget.modelId), intermediateTarget),
    channel: { provider: "OpenRouter", region: "global", requestId: downstream.entry.identifier } };
  const downstreamApproval = submit(downstream, "approve_link", downstreamClaim);
  assert.equal(downstreamApproval.after.record?.targetApprovalId, intermediateApproval.id);

  const staleReview = (candidate: Candidate) => intakeReport(registry, state, candidate.id).items[0].review!;
  for (const candidate of [direct, intermediate, downstream]) assert.equal(staleReview(candidate).stale, false);
  const originalDependentAudits = JSON.stringify([directApproval, intermediateApproval, downstreamApproval]);
  const withdrawal = submit(familyCandidate, "undo");
  assert.equal(withdrawal.after.status, "pending");
  for (const candidate of [direct, intermediate, downstream]) {
    const review = staleReview(candidate);
    assert.equal(review.stale, true);
    assert.equal(review.effectiveStatus, "needs_evidence");
    assert.match(review.staleReason!, /approval was withdrawn, changed or became stale/);
  }
  assert.ok(!intakeReport(registry, state, downstream.id).knownTargets.some(target => target.id === intermediateTarget.id));
  assert.throws(() => submit(direct, "approve_link", directClaim), /verified/);
  assert.throws(() => submit(downstream, "approve_link", downstreamClaim), /verified/);

  const restoredUpstream = submit(familyCandidate, "undo");
  assert.equal(restoredUpstream.after.record?.id, upstream.id);
  for (const candidate of [direct, intermediate, downstream]) assert.equal(staleReview(candidate).stale, true);
  const newPreview = intakeReport(registry, state, direct.id, directClaim);
  const currentUpstream = newPreview.knownTargets.find(target => target.id === upstream.id)!;
  assert.equal(currentUpstream.approvalDecisionId, restoredUpstream.id);
  assert.deepEqual(newPreview.items[0].suggestion.target, currentUpstream);
  assert.equal(newPreview.items[0].suggestion.eligible, false);
  assert.equal(newPreview.items[0].evidenceVersion, preparedInput.evidenceVersion);
  assert.equal(newPreview.items[0].expectedDecision, preparedInput.expectedDecision);
  const auditCount = state.intake!.audit.length;
  assert.throws(() => decideIntake(registry, state, preparedInput, stamp), /Target approval revision changed/);
  const raceDir = mkdtempSync(join(tmpdir(), "pairvu-o3-target-race-"));
  try {
    await withDiscoveryState(raceDir, async current => { Object.assign(current, JSON.parse(JSON.stringify(state))); });
    const original = readFileSync(join(raceDir, "state.json"), "utf8");
    writeFileSync(join(raceDir, "stale.json"), JSON.stringify(preparedInput), { mode: 0o600 });
    const oldRequest = spawnSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", "decide", "--input", "stale.json", "--state-dir", raceDir]);
    assert.equal(oldRequest.status, 1);
    assert.match(oldRequest.stderr.toString(), /Target approval revision changed/);
    assert.equal(readFileSync(join(raceDir, "state.json"), "utf8"), original);
  } finally { rmSync(raceDir, { recursive: true, force: true }); }
  const omitted = JSON.parse(JSON.stringify(directClaim));
  delete omitted.target.approvalDecisionId;
  delete omitted.evidence[1].target.approvalDecisionId;
  assert.throws(() => submit(direct, "approve_link", omitted), /explicit approval revision/);
  const currentDirectClaim = { ...claim(direct, "channel", identity(currentUpstream.modelId, "Fixture family"), currentUpstream), channel: directClaim.channel };
  const mismatchedRevision = JSON.parse(JSON.stringify(currentDirectClaim));
  mismatchedRevision.evidence[1].target.approvalDecisionId = approved.id;
  assert.throws(() => submit(direct, "approve_link", mismatchedRevision), /Relation evidence must name exact target and relation/);
  assert.equal(state.intake!.audit.length, auditCount);

  const refreshedDirect = submit(direct, "approve_link", currentDirectClaim);
  assert.equal(refreshedDirect.after.record?.targetApprovalId, restoredUpstream.id);
  assert.equal(staleReview(direct).stale, false);
  assert.throws(() => submit(intermediate, "approve_link", intermediateClaim), /Target approval revision changed/);
  const refreshedIntermediate = submit(intermediate, "approve_link",
    { ...claim(intermediate, "fine_tune", identity("fixture-dependent-derivative"), currentUpstream), derivativePurpose: intermediateClaim.derivativePurpose });
  assert.equal(staleReview(intermediate).stale, false);
  assert.equal(staleReview(downstream).stale, true);
  assert.throws(() => submit(downstream, "approve_link", downstreamClaim), /Target approval revision changed/);
  const currentIntermediate = intakeReport(registry, state, downstream.id).knownTargets.find(target => target.id === intermediateTarget.id)!;
  const refreshedDownstream = submit(downstream, "approve_link",
    { ...claim(downstream, "channel", identity(currentIntermediate.modelId), currentIntermediate), channel: downstreamClaim.channel });
  assert.equal(refreshedDownstream.after.record?.targetApprovalId, refreshedIntermediate.id);
  assert.equal(staleReview(downstream).stale, false);
  assert.equal(JSON.stringify([directApproval, intermediateApproval, downstreamApproval]), originalDependentAudits);
  assert.equal(JSON.stringify({ sources: state.sources, runs: state.runs }), originalSources);
  assert.equal(JSON.stringify(registry), originalRegistry);

  const before = state.intake?.audit.length;
  const repeat = await discover(registry, state, [weights], transport, { now: at, delay: async () => {} });
  assert.equal(repeat.items[0].snapshotVersion, familyCandidate.sourceSnapshotVersion);
  assert.equal(item("Qwen/Fixture-NewFamily").evidenceVersion, familyCandidate.evidenceVersion);
  await discover(registry, state, [weights], async () => jsonResponse([...weightNames, "Fixture-Added"].map(name => ({ id: "Qwen/" + name }))),
    { now: at, delay: async () => {} });
  assert.notEqual(item("Qwen/Fixture-NewFamily").evidenceVersion, familyCandidate.evidenceVersion);
  assert.ok(intakeReport(registry, state, familyCandidate.id).items[0].review?.stale);
  assert.throws(() => submit(familyCandidate, "reject"), /Stale/);
  assert.equal(state.intake?.audit.length, before);
  checkScoring();
  const liveScore = intakeReport(registry, state, version.id).items[0].score;
  assert.equal(liveScore.status, "provisional");
  assert.ok(liveScore.evaluatedWeight > 0);
  const aliasScore = intakeReport(registry, state, alias.id).items[0].score;
  assert.equal(aliasScore.signals.find(signal => signal.dimension === "demand")?.level, "unknown");
  assert.equal(aliasScore.signals.find(signal => signal.dimension === "timeliness")?.level, "unknown");

  const dir = mkdtempSync(join(tmpdir(), "pairvu-o3-fixture-"));
  try {
    await withDiscoveryState(dir, async current => { Object.assign(current, JSON.parse(JSON.stringify(state))); });
    const readOnlyBefore = readFileSync(join(dir, "state.json"), "utf8");
    const fresh = item("Qwen/Fixture-Added");
    const cli = (args: string[]) => execFileSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", ...args], { encoding: "utf8" });
    const previewFile = { claim: claim(fresh, "independent", identity("Fixture-Added")) };
    writeFileSync(join(dir, "preview.json"), JSON.stringify(previewFile), { mode: 0o600 });
    const report = JSON.parse(cli(["intake", "--candidate", fresh.id, "--input", "preview.json", "--state-dir", dir]));
    assert.equal(report.items[0].suggestion.eligible, true);
    assert.equal(readFileSync(join(dir, "state.json"), "utf8"), readOnlyBefore);
    const input = { candidateId: fresh.id, evidenceVersion: fresh.evidenceVersion, expectedDecision: null,
      action: "approve_independent", actor: "fixture-reviewer", reason: "Fixture CLI review", ...previewFile };
    writeFileSync(join(dir, "decision.json"), JSON.stringify(input), { mode: 0o600 });
    const result = JSON.parse(cli(["decide", "--input", "decision.json", "--state-dir", dir]));
    assert.equal(result.after.status, "approved_independent");
    const saved = loadState(dir);
    assert.deepEqual(saved.intake?.audit.at(-1), result);
    assert.deepEqual(saved.sources, JSON.parse(JSON.stringify(state.sources)));
    const duplicate = spawnSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", "decide", "--input", "decision.json", "--state-dir", dir]);
    assert.equal(duplicate.status, 1);
    assert.match(duplicate.stderr.toString(), /Stale intake decision revision/);
    mkdirSync(join(dir, "lock"));
    try {
      await assert.rejects(() => withDiscoveryState(dir, async () => {}), /locked/);
      assert.deepEqual(loadState(dir), saved);
    } finally { rmdirSync(join(dir, "lock")); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log("PASS O3 classification, namespaces, human claim/review/reversal, stale version/target, exact scores/deadlines, CLI, isolation and lock");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
