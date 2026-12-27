import { hashText } from "./discovery-adapters";
import { runtimeBaseline, impactForExisting, impactForUnpublished, type RuntimeBaseline, type BaselineContext, type Impact } from "./draft-impact";
import { intakeReport, latestDecisions, type InternalRecord, type AuditDecision } from "./intake";
import { catalogFacts } from "./fact-baseline";
import { factReport, type FieldEvent } from "./fact-state";
import { asOfPhase, factSlot, intervalsOverlap, operationsDay, parseFieldRows, semanticFact, type Fact, type EffectiveDate } from "./field-facts";
import { readTaskKey, type Registry } from "./registry";
import type { DiscoveryState } from "./discovery-state";
import { modelMap } from "../../lib/models/catalog";

export const draftRuleVersion = "draft-v1";
export type DraftRisk = "high" | "low";
export type DraftEligibility = "eligible" | "blocked" | "needs_evidence";
export type DraftPhase = "current" | "future" | "historical" | "unknown" | "conflict";
type CatalogBinding = Pick<RuntimeBaseline, "commit" | "fingerprint" | "clean">;
type FieldPatch = {
  field: Fact["field"]; scope: Fact["scope"]; before: Fact; after: Fact; currentObservation: Fact | null;
  catalogBaseline: Fact[]; differencePercent: number | null;
  interpretation: "observed_transition" | "initial_reconciliation";
  currentRate: boolean; unaffected: string[];
};
type EvidenceRef = { sourceId: string; url: string; locator: string; digest: string; eventId: string | null };
type ProfileModule = { section: string; status: "confirmed" | "pending" | "unknown"; data: unknown; reason: string };
type ProfileDraft = {
  internalId: string; identity: InternalRecord["identity"]; sourceRecord: InternalRecord;
  profileModules: ProfileModule[]; tasks: Impact["taskChecks"]; publicSlug: null;
};
export type Draft = {
  id: string; version: string; kind: "new_model" | "field_patch"; modelId: string; risk: DraftRisk;
  eligibility: DraftEligibility; phase: DraftPhase; reasons: string[]; baseline: CatalogBinding;
  sourceVersion: string; referenceId: string; evidence: EvidenceRef[]; profile: ProfileDraft | null;
  patch: FieldPatch | null; impact: Impact; requiredTests: string[]; rollback: string[];
  routeWarning: string | null;
};

const idFor = (kind: string, value: string) => "draft-" + hashText(JSON.stringify([kind, value]));
const digest = (...values: unknown[]) => hashText(JSON.stringify(values));
const binding = (context: BaselineContext) => ({ commit: context.baseline.commit, fingerprint: context.baseline.fingerprint, clean: context.baseline.clean });
const lowRisk = new Set(["capability.context", "capability.max_output", "capability.vision", "capability.tools"]);

function evidenceRef(fact: Fact, eventId: string): EvidenceRef {
  return { sourceId: fact.evidence.sourceId, url: fact.evidence.url, locator: fact.evidence.locator, digest: fact.evidence.digest, eventId };
}
function exactFact(registry: Registry, fact: Fact) {
  const source = registry.sources.find(source => source.id === fact.evidence.sourceId);
  if (!source || source.status !== "public_eligible" || source.url !== fact.evidence.url || !source.purposes.includes("fact_review")) return false;
  const parsed = parseFieldRows(registry, source, [{
    scope: fact.scope, field: fact.field, value: fact.value, validity: fact.validity, locator: fact.evidence.locator,
    excerpt: fact.evidence.excerpt, note: fact.evidence.note,
  }], fact.evidence.origin, fact.observedAt, fact.lastHumanConfirmedAt, fact.due).facts[0];
  return !!parsed && parsed.key === fact.key && parsed.id === fact.id && parsed.evidence.digest === fact.evidence.digest;
}
function sameBoundary(a: EffectiveDate | null, b: EffectiveDate | null) {
  return !!a && !!b && a.value === b.value && a.precision === b.precision && a.timezone === b.timezone;
}
function observedOnOrAfter(fact: Fact) {
  const at = fact.observedAt;
  const from = fact.validity.from;
  if (!at || !Number.isFinite(Date.parse(at))) return false;
  if (!from) return true;
  return from.precision === "date" ? operationsDay(at) >= from.value : Date.parse(at) >= Date.parse(from.value);
}
function priceDifference(before: Fact, after: Fact) {
  if (!before.field.startsWith("price.") || before.value.state !== "known" || after.value.state !== "known" ||
      typeof before.value.value !== "number" || typeof after.value.value !== "number" || before.value.value <= 0 ||
      before.key !== after.key) return null;
  const result = (after.value.value - before.value.value) / before.value.value * 100;
  return Number.isFinite(result) ? result : null;
}

function patchDraft(registry: Registry, state: DiscoveryState, event: FieldEvent, context: BaselineContext,
  baselineFacts: Fact[], conflicts: Fact[][], at: string): Draft {
  const before = event.before!;
  const after = event.after!;
  const model = modelMap.get(after.scope.modelId);
  const scopeSource = registry.sources.find(source => source.id === after.evidence.sourceId);
  const latest = scopeSource && state.facts?.sources[readTaskKey(scopeSource.url, scopeSource.accessScope)];
  const current = latest?.latest?.facts.find(fact => semanticFact(fact) === semanticFact(after) && fact.evidence.digest === after.evidence.digest);
  const relevantConflicts = conflicts.filter(pair => pair.some(fact => fact.key === after.key && intervalsOverlap(fact.validity, after.validity)));
  const lastFailure = state.facts?.runs.filter(run => run.items.some(item => item.sourceId === after.evidence.sourceId &&
    ["failed", "blocked"].includes(item.status))).at(-1)?.id ?? null;
  const relevantEvents = (state.facts?.events ?? []).filter(item => {
    // The resulting interval, not an earlier wider before-interval, defines the transition's applicability.
    const scoped = item.after ?? item.before;
    return item.sourceIds.includes(after.evidence.sourceId) && scoped?.key === after.key &&
      intervalsOverlap(scoped.validity, after.validity) &&
      ["changed", "reverted", "introduced", "initial_discrepancy", "initial_unmatched", "unknown"].includes(item.kind);
  });
  const relevantEvent = relevantEvents.at(-1)?.id;
  const latestTransition = relevantEvents.filter(item => item.kind !== "unknown" && item.after?.value.state === "known").at(-1)?.id;
  const superseded = !!latestTransition && latestTransition !== event.id;
  const catalogMatches = baselineFacts.filter(fact => fact.key === after.key && intervalsOverlap(fact.validity, after.validity));
  const temporal = asOfPhase(after, at);
  const phase: DraftPhase = superseded ? "historical" : relevantConflicts.length ? "conflict" : temporal.phase;
  const reasons: string[] = [];
  if (!context.baseline.clean) reasons.push("Model runtime baseline contains uncommitted changes.");
  if (!model || model.developer.id !== after.scope.developerId) reasons.push("Model is not an exact existing catalog identity.");
  if (!exactFact(registry, before) || !exactFact(registry, after) || after.evidence.origin !== "live" ||
      event.sourceIds.length !== 1 || event.sourceIds[0] !== after.evidence.sourceId || before.evidence.sourceId !== after.evidence.sourceId) {
    reasons.push("Field evidence is unavailable, mismatched or outside the admitted source scope.");
  }
  if (before.evidence.origin === "catalog" && !baselineFacts.some(fact =>
    fact.id === before.id && semanticFact(fact) === semanticFact(before) && fact.evidence.digest === before.evidence.digest)) {
    reasons.push("The stated catalog-before evidence does not exist in this baseline.");
  }
  if (before.value.state !== "known" || after.value.state !== "known") reasons.push("Exact before and after values are required; unknown is not a zero rate.");
  if (before.key !== after.key || before.field !== after.field) reasons.push("Before and after must share the identical model/version, channel, region, mode, tier, currency and unit.");
  if (factSlot(before) !== factSlot(after) && !sameBoundary(before.validity.until, after.validity.from)) {
    reasons.push("Effective boundaries differ without an exact documented adjacent transition.");
  }
  if (!current || latest?.lastError) reasons.push("Current source evidence no longer supports this observation or the latest source read failed.");
  if (relevantConflicts.length) reasons.push("Unresolved conflicting evidence in this exact scope; no selected value.");
  if (superseded) reasons.push("Superseded by a later observed transition in the same scope and overlapping effective interval. Review the latest draft.");
  if (temporal.phase !== "current") reasons.push(temporal.phase === "future"
    ? "Future proposal only. Verify at the effective date before current approval." : "Only a current effective field proposal can be accepted.");
  if (temporal.phase === "current" && current && !observedOnOrAfter(current)) reasons.push("Effective date has arrived; a fresh successful observation on or after the stated boundary is required.");
  const route = model?.forwarding;
  const forwarded = route && route.channel === after.scope.channel && (!route.effective || operationsDay(at) >= route.effective);
  if (forwarded && after.field.startsWith("price.")) reasons.push("Forwarded request ID is not a standalone current quote for this channel.");
  const routeWarning = forwarded ? "Documented forwarding on " + route.channel + " (" + route.condition + ") to " + route.replacement +
    "; do not compare the requested ID independently with that destination." :
    after.field === "route.target" ? "A documented route relationship is not independent A/B evidence; keep exact channel and account condition." : null;
  const percentage = priceDifference(before, after);
  const localized = catalogMatches.filter(fact => fact.value.state === "known");
  const sourceVersion = digest(event.id, event.kind, semanticFact(before), before.evidence.digest, semanticFact(after), after.evidence.digest,
    current?.evidence.digest ?? null, latest?.lastError ?? null, lastFailure, relevantEvent ?? null, latestTransition ?? null,
    relevantConflicts.map(pair => pair.map(fact => [fact.evidence.sourceId, semanticFact(fact)]).sort()).sort(), phase,
    current ? observedOnOrAfter(current) : false);
  const eligibility: DraftEligibility = phase === "conflict" || phase === "future" || phase === "historical" || forwarded && after.field.startsWith("price.")
    ? "blocked" : reasons.length ? "needs_evidence" : "eligible";
  const id = idFor("field", event.id);
  const baseline = binding(context);
  const patch: FieldPatch = { field: after.field, scope: after.scope, before, after, currentObservation: current ?? null, catalogBaseline: catalogMatches,
    differencePercent: percentage, interpretation: event.kind === "initial_discrepancy" ? "initial_reconciliation" : "observed_transition",
    currentRate: eligibility === "eligible" && phase === "current" && after.field.startsWith("price."),
    unaffected: ["Other exact model versions and service channels", "Other regions, processing modes, tiers, currencies and billing units",
      "Separate cache-read, cache-write, uncached-input and output fields", "Previously effective or historical records"] };
  const impact = model ? impactForExisting(model.id, after, !!catalogMatches.length, context, at,
    eligibility === "eligible" && phase === "current") : impactForUnpublished();
  const version = "draft-version-" + digest(id, sourceVersion, baseline, eligibility, reasons, patch.interpretation,
    impact.workloadEstimator.applicable);
  return { id, version, kind: "field_patch", modelId: after.scope.modelId, risk: lowRisk.has(after.field) ? "low" : "high",
    eligibility, phase, reasons, baseline, sourceVersion, referenceId: event.id,
    evidence: [evidenceRef(before, event.id), evidenceRef(after, event.id)], profile: null, patch, impact,
    requiredTests: ["Verify exact source evidence and field scope", "Review localized before/after and temporal application",
      "Check affected shared views and manual prose; do not recalculate unrelated conditions or historical evidence",
      "Verify independent route eligibility and current estimator tariff conditions when applicable"],
    rollback: ["Restore the prior exact catalog fact(s), if any, listed in catalogBaseline. Do not substitute the observed before value for a different published baseline.",
      "Preserve the original source observations and all other scopes; revert any future delivered code through separately reviewed release."],
    routeWarning };
}

function candidateProfile(record: InternalRecord, decision: AuditDecision): ProfileDraft {
  const identity = record.identity;
  const modules: ProfileModule[] = [
    { section: "Overview, recent changes and lifecycle status", status: "confirmed", data: {
      developerId: identity.developerId, family: identity.family, modelId: identity.modelId, version: identity.version,
      taskCategory: identity.taskCategory, accessStatus: identity.accessStatus, reviewAt: decision.at,
    }, reason: "Human-confirmed identity and release/access classification only." },
    { section: "Specifications, capabilities, API and access", status: "pending", data: { requestId: null, context: null, modality: null, eligibility: null },
      reason: "No confirmed exact capability, API route, context or eligibility facts in the identity approval." },
    { section: "Price and cost", status: "unknown", data: { quotes: [], estimate: null },
      reason: "No exact priced channel, region, currency, tariff or effective date confirmed." },
    { section: "Task fit, selection and benchmarks", status: "pending", data: { results: [] },
      reason: "Identity evidence does not establish benchmark performance or recommendations." },
    { section: "Weights and deployment", status: "unknown", data: { availability: null, license: null, artifacts: [] },
      reason: "Publisher identity alone does not establish weight access, license or deployment requirements." },
    { section: "Family, alternatives, upgrades and migration", status: record.target ? "confirmed" : "pending",
      data: { family: identity.family, target: record.target, relation: record.classification, derivativePurpose: record.derivativePurpose ?? null },
      reason: record.target ? "Only the human-confirmed upstream relation is recorded; no deployment route equivalence or migration recommendation inferred." :
        "Family identity recorded; alternative and migration evidence still required." },
    { section: "History, questions, sources and method", status: "pending",
      data: { decisionId: decision.id, evidence: decision.claimEvidence, sourceEventId: decision.sourceEventId },
      reason: "Retain exact review evidence; content-specific history and questions need further source-backed review." },
  ];
  return { internalId: record.id, identity, sourceRecord: record, profileModules: modules,
    tasks: impactForUnpublished().taskChecks, publicSlug: null };
}

function newDraft(registry: Registry, context: BaselineContext, state: DiscoveryState, record: InternalRecord, decision: AuditDecision,
  candidate: ReturnType<typeof intakeReport>["items"][number]): Draft {
  const id = idFor("model", candidate.id);
  const baseline = binding(context);
  const approval = (state.intake?.audit ?? []).filter(entry => entry.candidateId === decision.candidateId &&
    JSON.stringify(entry.after.record) === JSON.stringify(record) &&
    entry.after.evidenceVersion === decision.after.evidenceVersion && entry.claimEvidence.length &&
    ["approve_independent", "approve_link", "split"].includes(entry.action)).at(-1);
  const profile = candidateProfile(record, approval ?? decision);
  const lastFailure = state.runs.filter(run => run.items.some(item => item.sourceId === candidate.sourceId &&
    ["failed", "blocked"].includes(item.status))).at(-1)?.id ?? null;
  const reasons = candidate.review?.stale || candidate.sourceError || candidate.sourceStatus !== "current"
    ? ["Identity or upstream approval is stale; obtain an effective human intake approval again."] : [];
  if (record.namespace !== "model" || !["approved_independent", "approved_link"].includes(candidate.review?.effectiveStatus ?? "")) reasons.push("No effective approved model identity.");
  if (!approval) reasons.push("Original human identity evidence is unavailable.");
  if (!context.baseline.clean) reasons.push("Model runtime baseline contains uncommitted changes.");
  const manualEvidence = (approval?.claimEvidence ?? []).map(item => ({ sourceId: item.sourceId,
    url: registry.sources.find(source => source.id === item.sourceId)?.url ?? "", locator: item.locator,
    digest: item.digest, eventId: candidate.sourceEventId }));
  if (manualEvidence.some(item => !item.url)) reasons.push("Manual identity evidence refers to an unavailable registered source.");
  const eligibility: DraftEligibility = reasons.length ? "needs_evidence" : "eligible";
  const sourceVersion = digest(candidate.id, candidate.evidenceVersion, decision.id, decision.after.evidenceVersion, approval?.id,
    record.targetApprovalId, candidate.review?.effectiveStatus, candidate.review?.staleReason, lastFailure, manualEvidence);
  return { id, version: "draft-version-" + digest(id, sourceVersion, baseline, eligibility, reasons), kind: "new_model",
    modelId: record.id, risk: "high", eligibility, phase: "current", reasons, baseline, sourceVersion, referenceId: candidate.id,
    evidence: [{ sourceId: candidate.sourceId, url: candidate.sourceUrl, locator: candidate.entry.evidence.locator,
      digest: candidate.entry.evidence.contentDigest, eventId: candidate.sourceEventId },
      ...manualEvidence],
    profile, patch: null, impact: impactForUnpublished(),
    requiredTests: ["Reconfirm exact identity, release/access and approved upstream relation",
      "Complete profile claims with original scoped sources and independent human review",
      "Review all six task checks and any future catalog/URL selection separately"],
    rollback: ["Withdraw the internal profile draft; no published route or catalog entry exists."],
    routeWarning: record.target ? "Verified derivative relation is not proof of an independent deployment route or performance comparison." : null };
}

export function buildDrafts(registry: Registry, state: DiscoveryState, context = runtimeBaseline(), at = new Date().toISOString()) {
  const result: Draft[] = [];
  const facts = factReport(registry, state, at);
  const decisions = latestDecisions(state);
  const draftReviews = latestDraftReviews(state);
  for (const candidate of intakeReport(registry, state).items) {
    const decision = decisions.get(candidate.id);
    const record = decision?.after.record;
    const effective = candidate.sourceStatus === "current" && !candidate.sourceError && !candidate.review?.stale &&
      ["approved_independent", "approved_link"].includes(candidate.review?.effectiveStatus ?? "");
    if (decision && record?.namespace === "model" && (effective || draftReviews.has(idFor("model", candidate.id)))) {
      result.push(newDraft(registry, context, state, record, decision, candidate));
    }
  }
  const actionables: FieldEvent[] = [];
  for (const event of state.facts?.events ?? []) {
    if (["changed", "reverted", "initial_discrepancy"].includes(event.kind) && event.before && event.after) {
      result.push(patchDraft(registry, state, event, context, facts.baseline.facts, facts.activeConflicts, at));
    } else actionables.push(event);
  }
  // An upstream withdrawal or vanished observation must remain reviewable through its immutable prior draft.
  for (const decision of latestDraftReviews(state).values()) {
    if (result.some(draft => draft.id === decision.draftId)) continue;
    const baseline = binding(context);
    const sourceVersion = digest(decision.draftId, "source no longer produces a draft");
    const reasons = ["Original source event or effective intake record is no longer available for a current draft."];
    result.push({ ...decision.reviewedDraft, version: "draft-version-" + digest(decision.draftId, sourceVersion, baseline, reasons),
      sourceVersion, baseline, reasons, eligibility: "blocked", phase: "unknown" });
  }
  return { drafts: result.sort((a, b) => a.id.localeCompare(b.id)), actionables,
    sourceManual: facts.coverage.filter(source => source.manualSignals.length || source.lastError).map(source => ({
      sourceId: source.sourceId, url: source.url, signals: source.manualSignals, error: source.lastError,
    })) };
}

// Review state declared here so draft generation can expose stale, formerly approved drafts.
export type ReviewAction = "accept" | "reject" | "return_evidence" | "defer" | "undo";
export type DraftReviewInput = {
  draftId: string; version: string; expectedDecision: string | null;
  action: ReviewAction; actor: string; reason: string; deferredUntil?: string;
};
type Outcome = { status: "accepted" | "rejected" | "needs_evidence" | "deferred" | "pending"; version: string; nextAction: string;
  deferredUntil?: string; acceptanceId?: string };
export type DraftReview = {
  id: string; draftId: string; version: string; priorDecision: string | null; actor: string; reason: string; at: string;
  ruleVersion: string; action: ReviewAction; before: Outcome | null; after: Outcome; reviewedDraft: Draft;
};
export type DraftState = { schemaVersion: 1; audit: DraftReview[] };
export function latestDraftReviews(state: DiscoveryState) {
  const result = new Map<string, DraftReview>();
  for (const decision of state.drafts?.audit ?? []) result.set(decision.draftId, decision);
  return result;
}

function reviewStatus(draft: Draft, latest?: DraftReview) {
  const stale = !!latest && (latest.after.version !== draft.version ||
    latest.after.status === "accepted" && draft.eligibility !== "eligible");
  return { expectedDecision: latest?.id ?? null,
    review: latest ? { decisionId: latest.id, outcome: latest.after, stale, effectiveStatus: stale ? "needs_evidence" : latest.after.status } : null };
}

export function draftReport(registry: Registry, state: DiscoveryState, context = runtimeBaseline(), selector?: string,
  at = new Date().toISOString()) {
  const generated = buildDrafts(registry, state, context, at);
  const latest = latestDraftReviews(state);
  const selected = selector ? generated.drafts.filter(draft => draft.id === selector) : generated.drafts;
  if (selector && selected.length !== 1) throw new Error("Draft not found in current internal review state");
  return { mode: "internal proposals and human review", ruleVersion: draftRuleVersion,
    baseline: context.baseline, total: generated.drafts.length,
    items: selected.map(draft => ({ ...draft, ...reviewStatus(draft, latest.get(draft.id)) })),
    actionables: selector ? [] : generated.actionables, sourceManual: selector ? [] : generated.sourceManual,
    audit: (state.drafts?.audit ?? []).filter(decision => !selector || decision.draftId === selector),
    note: "No publication or application. Initial unmatched, policy due, unknown, conflict and evidence-only events remain actionable separately." };
}

const token = (value: unknown) => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,179}$/.test(value);
const boundedReason = (value: unknown) => typeof value === "string" && value.trim() === value && value.length > 0 &&
  value.length <= 500 && !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value);
const actions: ReviewAction[] = ["accept", "reject", "return_evidence", "defer", "undo"];

function validateInput(input: DraftReviewInput) {
  if (!input || typeof input !== "object" || Array.isArray(input) || !token(input.draftId) || !token(input.version) ||
      !(input.expectedDecision === null || token(input.expectedDecision)) || !actions.includes(input.action) ||
      !token(input.actor) || !boundedReason(input.reason) || Object.keys(input).some(key =>
        !["draftId", "version", "expectedDecision", "action", "actor", "reason", "deferredUntil"].includes(key))) {
    throw new Error("Invalid draft review input");
  }
  if (input.deferredUntil !== undefined && input.action !== "defer") throw new Error("Deferral date requires defer action");
}

function makeDecision(state: DiscoveryState, draft: Draft | undefined, input: DraftReviewInput, at: string, batch: boolean) {
  validateInput(input);
  if (!draft || draft.version !== input.version) throw new Error("Stale or unknown draft version");
  const prior = latestDraftReviews(state).get(draft.id);
  if (input.expectedDecision !== (prior?.id ?? null)) throw new Error("Stale draft review revision");
  if (batch && draft.risk !== "low") throw new Error("High-risk draft requires individual review");
  if (batch && (draft.eligibility !== "eligible" || draft.phase !== "current")) throw new Error("Batch requires current eligible low-risk evidence");
  const base = { version: draft.version };
  const id = "draft-decision-" + digest(draft.id, draft.version, input.expectedDecision, input.action, at);
  let after: Outcome;
  switch (input.action) {
    case "accept":
      if (draft.eligibility !== "eligible" || draft.phase !== "current") throw new Error("Draft is not eligible for current acceptance");
      after = { ...base, status: "accepted", acceptanceId: id, nextAction: "Ready for internal package export and separate delivery review" };
      break;
    case "reject":
      after = { ...base, status: "rejected", nextAction: "Preserve the reason; reopen only with new review evidence" };
      break;
    case "return_evidence":
      after = { ...base, status: "needs_evidence", nextAction: "Obtain explicit source-backed evidence and re-review" };
      break;
    case "defer": {
      const date = input.deferredUntil ?? "";
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(date) || !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().replace(/\.000Z$/, "Z") !== date.replace(/\.000Z$/, "Z") || Date.parse(date) <= Date.parse(at)) {
        throw new Error("Defer requires a future UTC date");
      }
      after = { ...base, status: "deferred", deferredUntil: date, nextAction: "Re-review on deferred date" };
      break;
    }
    case "undo":
      if (!prior) throw new Error("Undo requires a prior draft decision");
      after = prior.before ?? { ...base, status: "pending", nextAction: "Review original proposal" };
      break;
    default: throw new Error("Invalid draft review input");
  }
  const decision: DraftReview = {
    id,
    draftId: draft.id, version: draft.version, priorDecision: prior?.id ?? null, actor: input.actor, reason: input.reason,
    action: input.action, at, ruleVersion: draftRuleVersion, before: prior?.after ?? null, after, reviewedDraft: structuredClone(draft),
  };
  state.drafts ??= { schemaVersion: 1, audit: [] };
  state.drafts.audit.push(decision);
  return decision;
}

export function reviewDraft(registry: Registry, state: DiscoveryState, input: DraftReviewInput, context = runtimeBaseline(),
  now = new Date()): DraftReview {
  validateInput(input);
  const at = now.toISOString();
  const draft = buildDrafts(registry, state, context, at).drafts.find(draft => draft.id === input.draftId);
  return makeDecision(state, draft, input, at, false);
}

export const reviewErrors = [
  "Invalid draft review input", "Deferral date requires defer action", "Stale or unknown draft version",
  "Stale draft review revision", "High-risk draft requires individual review", "Batch requires current eligible low-risk evidence",
  "Draft is not eligible for current acceptance", "Defer requires a future UTC date", "Undo requires a prior draft decision",
  "Invalid draft review batch", "Draft not found in current internal review state", "Draft requires an effective current acceptance",
];

export function reviewDraftBatch(registry: Registry, state: DiscoveryState, inputs: DraftReviewInput[], context = runtimeBaseline(),
  now = new Date()) {
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > 100) throw new Error("Invalid draft review batch");
  const at = now.toISOString();
  const drafts = new Map(buildDrafts(registry, state, context, at).drafts.map(draft => [draft.id, draft]));
  return inputs.map((input, index) => {
    try {
      validateInput(input);
      const decision = makeDecision(state, drafts.get(input.draftId), input, at, true);
      return { index, draftId: decision.draftId, status: "recorded", decision };
    } catch (error) {
      return { index, draftId: token(input?.draftId) ? input.draftId : null, status: "rejected",
        error: error instanceof Error && reviewErrors.includes(error.message) ? error.message : "Draft review failed" };
    }
  });
}

export function exportDraft(registry: Registry, state: DiscoveryState, draftId: string, context = runtimeBaseline(), at = new Date().toISOString()) {
  const draft = buildDrafts(registry, state, context, at).drafts.find(draft => draft.id === draftId);
  const decision = latestDraftReviews(state).get(draftId);
  if (!draft || !decision || decision.after.status !== "accepted" || decision.after.version !== draft.version ||
      draft.eligibility !== "eligible" || draft.phase !== "current") throw new Error("Draft requires an effective current acceptance");
  const approval = (state.drafts?.audit ?? []).find(entry => entry.id === decision.after.acceptanceId &&
    entry.draftId === draft.id && entry.action === "accept" && entry.after.status === "accepted" && entry.after.version === draft.version);
  if (!approval) throw new Error("Draft requires an effective current acceptance");
  const reviewed = approval.reviewedDraft;
  return {
    packageId: "package-" + digest(draft.id, draft.version, decision.id),
    mode: "internal review package", ruleVersion: draftRuleVersion, draftId: draft.id, draftVersion: draft.version,
    baseline: context.baseline, sourceVersion: reviewed.sourceVersion, evidence: reviewed.evidence,
    approval: { id: approval.id, actor: approval.actor, at: approval.at, reason: approval.reason, priorDecision: approval.priorDecision },
    currentReviewRevision: decision.id,
    proposed: reviewed.patch ?? reviewed.profile, impact: reviewed.impact, requiredTests: reviewed.requiredTests, rollback: reviewed.rollback,
    limitations: [...reviewed.reasons, ...(reviewed.routeWarning ? [reviewed.routeWarning] : []),
      "Internal approval only. Separate implementation, independent acceptance and authorized production release are required."],
  };
}
