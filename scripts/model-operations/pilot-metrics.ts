import { dateOnly, operationsDay } from "./field-facts";
import { factReport } from "./fact-state";
import { draftReport, buildDrafts } from "./drafts";
import { intakeReport, type Target } from "./intake";
import { runtimeBaseline } from "./draft-impact";
import type { DiscoveryState, DiscoveryEvent } from "./discovery-state";
import type { FieldEvent } from "./fact-state";
import type { Registry } from "./registry";
import type { PilotState, SlotState } from "./pilot";
import { dateShift, day, hour, shanghaiAt, timestamp, type Occurrence, type PilotManifest } from "./pilot-plan";

type SourceEvidence = { sourceId: string; locator: string; excerpt: string };
type BaseRecord = { id: string; actor: string; reason: string };
type ReferenceRecord =
  | { kind: "coverage"; scope: "discovery" | "field" | "security"; sourceId?: string; from: string; to: string; verdict: "complete" | "partial" | "unknown"; locator: string; excerpt: string }
  | { kind: "model_truth"; identityKey: string; identifier: string; occurredAt: string; verdict: "confirmed_new" | "history" | "channel" | "route" | "copy" | "unknown";
      evidence: SourceEvidence; matchedEventId: string | null; matchedIdentifier?: string; matchingReason?: string }
  | { kind: "field_truth"; changeKey: string; fieldKey: string; occurredAt: string; verdict: "confirmed" | "unknown";
      category: "retirement" | "forced_routing" | "other"; major: boolean; evidence: SourceEvidence; matchedEventId: string | null }
  | { kind: "field_review"; eventId: string; reviewedAt: string; verdict: "correct" | "incorrect" | "unknown"; evidence: SourceEvidence }
  | { kind: "identity_proposal"; candidateId: string; evidenceVersion: string; target: Target; proposedAt: string; evidence: SourceEvidence }
  | { kind: "identity_review"; proposalId: string; reviewedAt: string; verdict: "correct" | "false_merge" | "unknown"; evidence: SourceEvidence }
  | { kind: "major_review"; truthId: string; reviewedAt: string; verdict: "verified" | "needs_evidence"; evidence: SourceEvidence }
  | { kind: "minutes"; date: string; role: "operator" | "qa"; minutes: number }
  | { kind: "draft_adoption"; draftId: string; version: string; adoptedAt: string; verdict: "complete" | "incomplete" | "unknown"; evidence: SourceEvidence }
  | { kind: "incident"; category: "unauthorized_change" | "evidence_loss" | "false_merge" | "other"; occurredAt: string;
      verdict: "confirmed" | "unknown"; locator: string; excerpt: string };
export type PilotRecordInput = BaseRecord & ReferenceRecord;
export type PilotRecord = PilotRecordInput & { recordedAt: string; mode: "live" | "simulation" };

const text = (value: unknown, length = 200): value is string => typeof value === "string" && value.trim() === value &&
  value.length > 0 && value.length <= length && !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value);
const token = (value: unknown): value is string => text(value, 180) && /^[A-Za-z0-9][A-Za-z0-9_.:/+-]*$/.test(value);
function iso(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) &&
    Number.isFinite(timestamp(value)) && new Date(timestamp(value)).toISOString().replace(/\.000Z$/, "Z") === value.replace(/\.000Z$/, "Z");
}
function inWindow(manifest: PilotManifest, value: unknown, upper = manifest.endAt): value is string {
  return iso(value) && timestamp(value) >= timestamp(manifest.startAt) && timestamp(value) < timestamp(upper);
}
function observedBy(value: string, at: string) { return timestamp(value) <= timestamp(at); }
const modelEvents = (state: DiscoveryState): DiscoveryEvent[] => Object.values(state.sources).flatMap(source => source.queue);
const fieldEvents = (state: DiscoveryState): FieldEvent[] => state.facts?.events ?? [];
const typedProposal = (event: FieldEvent) => ["changed", "reverted", "introduced"].includes(event.kind) &&
  !!event.after && event.after.value.state === "known";
type FieldTruth = Extract<ReferenceRecord, { kind: "field_truth" }>;

function matchesCriticalField(event: FieldEvent, category: FieldTruth["category"]) {
  if (category === "other") return true;
  const after = event.after;
  if (!after || after.value.state !== "known" || typeof after.value.value !== "string") return false;
  const value = after.value.value;
  const before = event.before?.key === after.key && event.before.value.state === "known" ? event.before.value.value : null;
  if (before === value) return false;
  if (category === "retirement") {
    if (after.field === "lifecycle.state") return value === "retired";
    if (after.field !== "lifecycle.retirement") return false;
    try { return dateOnly(value).value === value; }
    catch {
      // An explicitly recorded effective instant is also an exact retirement time.
      return after.validity.from?.precision === "instant" && after.validity.from.value === value;
    }
  }
  if (after.field === "route.target") return value !== after.scope.modelId;
  // An alias's observed target version must actually change. An initial version or a
  // temporal boundary update with the same target supplies no evidence of a forced reroute.
  return after.field === "route.target_version" && after.scope.modelVersion === null && typeof before === "string";
}

function matchingFieldEvent(state: DiscoveryState, manifest: PilotManifest, truth: FieldTruth) {
  const event = fieldEvents(state).find(item => item.id === truth.matchedEventId);
  return truth.verdict === "confirmed" && event && typedProposal(event) && event.after?.key === truth.fieldKey &&
    event.sourceIds.includes(truth.evidence.sourceId) && inWindow(manifest, event.observedAt) &&
    timestamp(event.observedAt) >= timestamp(truth.occurredAt) && matchesCriticalField(event, truth.category) ? event : undefined;
}

const planned = (manifest: PilotManifest, sourceId: string) => manifest.sources.find(source => source.id === sourceId);

function validateEvidence(registry: Registry, pilot: PilotState, evidence: SourceEvidence, official = true) {
  const source = registry.sources.find(source => source.id === evidence?.sourceId);
  if (!source || !planned(pilot.manifest, source.id) || !text(evidence.locator) || !text(evidence.excerpt, 180) ||
      Object.keys(evidence).some(key => !["sourceId", "locator", "excerpt"].includes(key)) ||
      (official && !["developer", "weight_repository"].includes(source.subject.kind))) throw new Error("Independent record requires registered original source evidence");
  return source;
}
const fieldsByKind: Record<ReferenceRecord["kind"], string[]> = {
  coverage: ["scope", "sourceId", "from", "to", "verdict", "locator", "excerpt"],
  model_truth: ["identityKey", "identifier", "occurredAt", "verdict", "evidence", "matchedEventId", "matchedIdentifier", "matchingReason"],
  field_truth: ["changeKey", "fieldKey", "occurredAt", "verdict", "category", "major", "evidence", "matchedEventId"],
  field_review: ["eventId", "reviewedAt", "verdict", "evidence"],
  identity_proposal: ["candidateId", "evidenceVersion", "target", "proposedAt", "evidence"],
  identity_review: ["proposalId", "reviewedAt", "verdict", "evidence"],
  major_review: ["truthId", "reviewedAt", "verdict", "evidence"],
  minutes: ["date", "role", "minutes"],
  draft_adoption: ["draftId", "version", "adoptedAt", "verdict", "evidence"],
  incident: ["category", "occurredAt", "verdict", "locator", "excerpt"],
};

export function recordPilot(registry: Registry, state: DiscoveryState, input: PilotRecordInput, at: string) {
  const pilot = state.pilot;
  if (!pilot) throw new Error("Initialize an isolated pilot before this command");
  const manifest = pilot.manifest;
  if (!inWindow(manifest, at, manifest.maturityEndAt) || pilot.stoppedAt) throw new Error("Pilot manual record window is closed");
  if (!input || typeof input !== "object" || Array.isArray(input) || !token(input.id) || !token(input.actor) || !text(input.reason, 500) ||
      typeof input.kind !== "string" || !Object.hasOwn(fieldsByKind, input.kind) ||
      Object.keys(input).some(key => !["id", "actor", "reason", "kind", ...fieldsByKind[input.kind]].includes(key))) throw new Error("Invalid pilot manual record");
  if (pilot.records.some(record => record.id === input.id)) throw new Error("Duplicate pilot manual record ID");
  const trialEvent = (value: unknown) => inWindow(manifest, value) && observedBy(value, at);
  const reviewTime = (value: unknown) => inWindow(manifest, value, manifest.maturityEndAt) && observedBy(value, at);
  switch (input.kind) {
    case "coverage": {
      const covered = input.sourceId && planned(manifest, input.sourceId);
      if (!["discovery", "field", "security"].includes(input.scope) ||
          !["complete", "partial", "unknown"].includes(input.verdict) || !text(input.locator) || !text(input.excerpt, 180) ||
          !inWindow(manifest, input.from) || !iso(input.to) || timestamp(input.to) <= timestamp(input.from) ||
          timestamp(input.to) > timestamp(manifest.endAt) || !observedBy(input.to, at) ||
          (input.scope === "security" ? input.sourceId !== undefined : !covered || !covered.purposes.includes(input.scope === "field" ? "facts" : "discovery"))) {
        throw new Error("Invalid independent coverage checklist");
      }
      break;
    }
    case "model_truth": {
      const source = validateEvidence(registry, pilot, input.evidence);
      if (!token(input.identityKey) || !text(input.identifier) || !trialEvent(input.occurredAt) ||
          !["confirmed_new", "history", "channel", "route", "copy", "unknown"].includes(input.verdict) ||
          !(input.matchedEventId === null || token(input.matchedEventId)) ||
          pilot.records.some(record => record.kind === "model_truth" && record.identityKey === input.identityKey)) throw new Error("Invalid independent model reference");
      if (input.matchedEventId !== null) {
        if (pilot.records.some(record => record.kind === "model_truth" && record.matchedEventId === input.matchedEventId)) {
          throw new Error("Duplicate independent matched model event");
        }
        const match = modelEvents(state).find(event => event.id === input.matchedEventId);
        if (input.verdict !== "confirmed_new" || !match?.after || match.kind !== "added" || !inWindow(manifest, match.firstSeen) ||
            timestamp(match.firstSeen) < timestamp(input.occurredAt) ||
            (match.sourceId === source.id && match.after.identifier === input.identifier
              ? input.matchedIdentifier !== undefined && input.matchedIdentifier !== match.after.identifier
              : input.matchedIdentifier !== match.after.identifier || !text(input.matchingReason, 300) ||
                match.after.developerHint !== source.subject.developerId)) throw new Error("Model reference does not match an observed new candidate");
      } else if (input.matchedIdentifier !== undefined || input.matchingReason !== undefined) throw new Error("Matched identity evidence requires a candidate event");
      else if (input.verdict === "confirmed_new" && timestamp(at) < timestamp(manifest.endAt) &&
          timestamp(at) < timestamp(input.occurredAt) + (planned(manifest, input.evidence.sourceId)?.minimumIntervalHours ?? 24) * hour) {
        throw new Error("Unmatched reference must mature through its scheduled interval");
      }
      break;
    }
    case "field_truth": {
      validateEvidence(registry, pilot, input.evidence);
      if (!token(input.changeKey) || !token(input.fieldKey) || !trialEvent(input.occurredAt) ||
          !["confirmed", "unknown"].includes(input.verdict) || !["retirement", "forced_routing", "other"].includes(input.category) ||
          typeof input.major !== "boolean" || (input.category !== "other" && !input.major) ||
          !(input.matchedEventId === null || token(input.matchedEventId)) ||
          pilot.records.some(record => record.kind === "field_truth" && record.changeKey === input.changeKey)) throw new Error("Invalid independent field reference");
      if (input.matchedEventId !== null) {
        if (pilot.records.some(record => record.kind === "field_truth" && record.matchedEventId === input.matchedEventId)) {
          throw new Error("Duplicate independent matched field event");
        }
        if (!matchingFieldEvent(state, manifest, input)) throw new Error("Field reference does not match an observed typed change of the specified category");
      } else if (input.verdict === "confirmed" && timestamp(at) < timestamp(manifest.endAt) &&
          timestamp(at) < timestamp(input.occurredAt) + (planned(manifest, input.evidence.sourceId)?.minimumIntervalHours ?? 24) * hour) {
        throw new Error("Unmatched reference must mature through its scheduled interval");
      }
      break;
    }
    case "field_review": {
      validateEvidence(registry, pilot, input.evidence);
      const event = fieldEvents(state).find(event => event.id === input.eventId);
      if (!event || !typedProposal(event) || !inWindow(manifest, event.observedAt) || !reviewTime(input.reviewedAt) ||
          timestamp(input.reviewedAt) < timestamp(event.observedAt) || !event.sourceIds.includes(input.evidence.sourceId) ||
          !["correct", "incorrect", "unknown"].includes(input.verdict) ||
          pilot.records.some(record => record.kind === "field_review" && record.eventId === input.eventId)) throw new Error("Invalid independent field proposal review");
      break;
    }
    case "identity_proposal": {
      validateEvidence(registry, pilot, input.evidence);
      if (!trialEvent(input.proposedAt) || !text(input.candidateId) || !text(input.evidenceVersion) ||
          !input.target || Object.keys(input.target).some(key => !["id", "developerId", "modelId", "approvalDecisionId"].includes(key))) throw new Error("Invalid reviewed identity proposal");
      const preview = intakeReport(registry, state, input.candidateId);
      const candidate = preview.items[0];
      if (candidate.evidenceVersion !== input.evidenceVersion || !preview.knownTargets.some(target =>
        target.id === input.target.id && target.developerId === input.target.developerId && target.modelId === input.target.modelId &&
        target.approvalDecisionId === input.target.approvalDecisionId)) throw new Error("Identity proposal needs exact current candidate and target evidence");
      if (pilot.records.some(record => record.kind === "identity_proposal" && record.candidateId === input.candidateId &&
        record.evidenceVersion === input.evidenceVersion && record.target.id === input.target.id && record.target.approvalDecisionId === input.target.approvalDecisionId)) {
        throw new Error("Duplicate identity proposal");
      }
      break;
    }
    case "identity_review": {
      validateEvidence(registry, pilot, input.evidence);
      const proposal = pilot.records.find(record => record.kind === "identity_proposal" && record.id === input.proposalId);
      if (proposal?.kind !== "identity_proposal" || proposal.actor === input.actor || !reviewTime(input.reviewedAt) ||
          timestamp(input.reviewedAt) < timestamp(proposal.proposedAt) || !["correct", "false_merge", "unknown"].includes(input.verdict) ||
          pilot.records.some(record => record.kind === "identity_review" && record.proposalId === input.proposalId)) throw new Error("Invalid independent identity review");
      break;
    }
    case "major_review": {
      validateEvidence(registry, pilot, input.evidence);
      const truth = pilot.records.find(record => record.kind === "field_truth" && record.id === input.truthId);
      const matched = truth?.kind === "field_truth" ? matchingFieldEvent(state, manifest, truth) : undefined;
      const detectedAt = truth?.kind === "field_truth"
        ? matched?.observedAt ?? (truth.matchedEventId === null ? truth.occurredAt : null) : null;
      if (truth?.kind !== "field_truth" || truth.verdict !== "confirmed" || !truth.major || !reviewTime(input.reviewedAt) ||
          input.evidence.sourceId !== truth.evidence.sourceId || !detectedAt ||
          timestamp(input.reviewedAt) < timestamp(detectedAt) || !["verified", "needs_evidence"].includes(input.verdict)) throw new Error("Invalid major-event first review");
      break;
    }
    case "minutes":
      if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || input.date < manifest.startDay || input.date >= manifest.endDay ||
          input.date > operationsDay(at) || !["operator", "qa"].includes(input.role) || typeof input.minutes !== "number" ||
          !Number.isFinite(input.minutes) || input.minutes < 0 || input.minutes > 1440 ||
          pilot.records.some(record => record.kind === "minutes" && record.date === input.date && record.role === input.role && record.actor === input.actor)) {
        throw new Error("Invalid or duplicate actual review minutes");
      }
      break;
    case "draft_adoption": {
      validateEvidence(registry, pilot, input.evidence);
      if (!trialEvent(input.adoptedAt) || !["complete", "incomplete", "unknown"].includes(input.verdict) ||
          pilot.records.some(record => record.kind === "draft_adoption" && record.draftId === input.draftId && record.version === input.version)) {
        throw new Error("Invalid actual draft adoption record");
      }
      const baseline = runtimeBaseline();
      if (!baseline.baseline.clean || baseline.baseline.fingerprint !== manifest.environment.runtimeFingerprint) throw new Error("Frozen model runtime is not currently verifiable");
      const draft = draftReport(registry, state, baseline, input.draftId, input.adoptedAt).items[0];
      if (draft.version !== input.version || draft.eligibility !== "eligible" || draft.phase !== "current" ||
          !draft.evidence.some(item => item.sourceId === input.evidence.sourceId)) throw new Error("Draft adoption needs exact eligible reviewed evidence");
      break;
    }
    case "incident":
      if (!trialEvent(input.occurredAt) || !["unauthorized_change", "evidence_loss", "false_merge", "other"].includes(input.category) ||
          !["confirmed", "unknown"].includes(input.verdict) || !text(input.locator) || !text(input.excerpt, 180)) throw new Error("Invalid pilot incident record");
      break;
    default: throw new Error("Invalid pilot manual record");
  }
  const record: PilotRecord = { ...structuredClone(input), recordedAt: at, mode: manifest.mode };
  pilot.records.push(record);
  const critical = record.kind === "incident" && record.verdict === "confirmed" && record.category !== "other" ||
    record.kind === "identity_review" && record.verdict === "false_merge" ||
    record.kind === "field_truth" && record.verdict === "confirmed" && record.category !== "other" && record.matchedEventId === null;
  if (critical) {
    pilot.pausedAt ??= at;
    pilot.pausedReason ??= "Critical independently recorded pilot issue: " + record.kind + ". Source collection paused.";
  }
  return record;
}

export type SlotOutcome = "on_time" | "late" | "failed" | "blocked" | "partial" | "missed" | "deferred" | "pending";
function outcome(slot: SlotState): SlotOutcome {
  if (slot.completion) return slot.completion.onTime ? "on_time" : "late";
  const last = slot.attempts.at(-1)?.status;
  if (last === "failed" || last === "blocked" || last === "partial") return last;
  if (slot.missedAt) return "missed";
  return slot.deferrals.length ? "deferred" : "pending";
}
// Tick coverage is independent of request results. A late read never fills an earlier wake gap.
function windowCoverage(pilot: PilotState, occurrences: Occurrence[], at: string) {
  const until = Math.min(timestamp(at), timestamp(pilot.stoppedAt ?? at), timestamp(pilot.pausedAt ?? at));
  const elapsed = occurrences.filter(occurrence => timestamp(occurrence.deadlineAt) <= until);
  const wakes = pilot.ticks.filter(tick => tick.activity === "active").map(tick => timestamp(tick.startedAt));
  const gaps: string[] = [];
  let blocked = 0, intervalDeferred = 0, recoveredLate = 0, recoveredWithoutWake = 0;
  for (const occurrence of elapsed) {
    const slot = pilot.slots[occurrence.id];
    const inWindow = (time: number) => time >= timestamp(occurrence.dueAt) && time < timestamp(occurrence.deadlineAt);
    const noWake = !wakes.some(inWindow);
    if (noWake) gaps.push(occurrence.id);
    if (slot.attempts.some(attempt => attempt.status === "blocked" && inWindow(timestamp(attempt.startedAt)))) blocked++;
    if (slot.deferrals.some(item => item.reason === "minimum interval since successful read" && inWindow(timestamp(item.at)))) intervalDeferred++;
    if (slot.completion && !slot.completion.onTime && timestamp(slot.completion.at) <= timestamp(at)) {
      recoveredLate++;
      if (noWake) recoveredWithoutWake++;
    }
  }
  return { elapsed: elapsed.length, withoutActiveTick: gaps.length, gapSlotIds: gaps, blocked, intervalDeferred,
    recoveredLate, recoveredWithoutWake };
}
function countSlots(pilot: PilotState, occurrences: Occurrence[], at: string) {
  const slots = occurrences.map(occurrence => pilot.slots[occurrence.id]);
  const counts: Record<SlotOutcome, number> = { on_time: 0, late: 0, failed: 0, blocked: 0, partial: 0, missed: 0, deferred: 0, pending: 0 };
  for (const slot of slots) counts[outcome(slot)]++;
  const attempts = slots.flatMap(slot => slot.attempts);
  return { planned: slots.length, ...counts, missedDeadlines: slots.filter(slot => !!slot.missedAt).length,
    unrecoveredMissed: slots.filter(slot => !!slot.missedAt && !slot.completion).length,
    attemptedOccurrences: slots.filter(slot => slot.attempts.some(attempt => attempt.transportCalls > 0)).length,
    actualAttempts: attempts.filter(attempt => attempt.transportCalls > 0).length,
    failedAttempts: attempts.filter(attempt => attempt.status === "failed").length,
    blockedAttempts: attempts.filter(attempt => attempt.status === "blocked").length,
    partialAttempts: attempts.filter(attempt => attempt.status === "partial").length,
    transportCalls: attempts.reduce((sum, attempt) => sum + attempt.transportCalls, 0),
    reusedResponses: attempts.filter(attempt => attempt.reusedResponse).length,
    deferrals: slots.reduce((sum, slot) => sum + slot.deferrals.length, 0), windows: windowCoverage(pilot, occurrences, at) };
}

function coverage(pilot: PilotState, scope: "discovery" | "field" | "security") {
  const manifest = pilot.manifest;
  const ids = scope === "security" ? [null] : manifest.sources.filter(source =>
    source.purposes.includes(scope === "field" ? "facts" : "discovery")).map(source => source.id);
  const completed = ids.filter(sourceId => {
    const intervals = pilot.records.flatMap(record => record.kind === "coverage" && record.scope === scope && record.verdict === "complete" &&
      (record.sourceId ?? null) === sourceId ? [[timestamp(record.from), timestamp(record.to)]] : [])
      .sort((a, b) => a[0] - b[0]);
    let cursor = timestamp(manifest.startAt);
    for (const [from, to] of intervals) if (from <= cursor && to > cursor) cursor = to;
    return cursor >= timestamp(manifest.endAt);
  });
  return { completed: completed.length, total: ids.length, missingSourceIds: ids.filter(id => !completed.includes(id)),
    incompleteRecords: pilot.records.filter(record => record.kind === "coverage" && record.scope === scope && record.verdict !== "complete").length };
}
type MetricStatus = "PASS" | "FAIL" | "PARTIAL";
function ratioMetric(numerator: number, denominator: number, minimum: number, target: number, ready: boolean, unknown = 0) {
  const ratio = denominator ? numerator / denominator : null;
  const status: MetricStatus = !ready || denominator < minimum || unknown > 0 || ratio === null ? "PARTIAL" : ratio >= target ? "PASS" : "FAIL";
  return { status, numerator, denominator, minimum, target, ratio, unknown };
}

export function metricsFor(registry: Registry, state: DiscoveryState, at: string) {
  const pilot = state.pilot!;
  const manifest = pilot.manifest;
  const ended = timestamp(at) >= timestamp(manifest.endAt) &&
    (!pilot.stoppedAt || timestamp(pilot.stoppedAt) >= timestamp(manifest.endAt)) &&
    (!pilot.pausedAt || timestamp(pilot.pausedAt) >= timestamp(manifest.endAt));
  const maturedWindow = timestamp(at) >= timestamp(manifest.maturityEndAt);
  const runtime = countSlots(pilot, manifest.occurrences, at);
  const runtimeMetric = ratioMetric(runtime.on_time, runtime.planned, manifest.thresholds.onTime.denominator, manifest.thresholds.onTime.target, ended);
  const discoveryCoverage = coverage(pilot, "discovery");
  const fieldCoverage = coverage(pilot, "field");
  const securityCoverage = coverage(pilot, "security");
  const truthModels = pilot.records.filter(record => record.kind === "model_truth");
  const actualModels = truthModels.filter(record => record.verdict === "confirmed_new");
  const modelsMatched = actualModels.filter(record => {
    const event = modelEvents(state).find(event => event.id === record.matchedEventId);
    const source = event && planned(manifest, event.sourceId);
    return !!event && !!source && timestamp(event.firstSeen) <= timestamp(record.occurredAt) + source.minimumIntervalHours * hour;
  }).length;
  const discoveryMetric = ratioMetric(modelsMatched, actualModels.length, manifest.thresholds.discovery.minimum, manifest.thresholds.discovery.target,
    ended && discoveryCoverage.completed === discoveryCoverage.total, truthModels.filter(record => record.verdict === "unknown").length);
  const proposals = pilot.records.filter(record => record.kind === "identity_proposal");
  const identityReviews = pilot.records.filter(record => record.kind === "identity_review");
  const falseMerges = identityReviews.filter(record => record.verdict === "false_merge").length;
  const identityUnknown = proposals.length - identityReviews.filter(record => record.verdict !== "unknown").length;
  const identityStatus: MetricStatus = falseMerges ? "FAIL" :
    ended && proposals.length >= manifest.thresholds.identity.minimum && identityUnknown === 0 ? "PASS" : "PARTIAL";

  const proposalsField = fieldEvents(state).filter(event => typedProposal(event) && inWindow(manifest, event.observedAt));
  const fieldReviews = pilot.records.filter(record => record.kind === "field_review");
  const verified = fieldReviews.filter(record => record.verdict !== "unknown");
  const correct = verified.filter(record => record.verdict === "correct").length;
  const precision = ratioMetric(correct, verified.length, manifest.thresholds.precision.minimum, manifest.thresholds.precision.target,
    ended, Math.max(0, proposalsField.length - verified.length));
  const truths = pilot.records.filter(record => record.kind === "field_truth");
  const actual = truths.filter(record => record.verdict === "confirmed");
  const matched = actual.filter(record => matchingFieldEvent(state, manifest, record)).length;
  const recall = ratioMetric(matched, actual.length, manifest.thresholds.recall.minimum, manifest.thresholds.recall.target,
    ended && fieldCoverage.completed === fieldCoverage.total, truths.filter(record => record.verdict === "unknown").length);
  const critical = actual.filter(record => record.category !== "other");
  const criticalMissed = critical.filter(record => !matchingFieldEvent(state, manifest, record)).length;
  const criticalStatus: MetricStatus = criticalMissed ? "FAIL" : ended && fieldCoverage.completed === fieldCoverage.total && critical.length >= 1 ? "PASS" : "PARTIAL";

  const cutoff = Math.min(timestamp(at), timestamp(manifest.maturityEndAt));
  const majors = actual.filter(record => record.major).map(record => {
    const event = matchingFieldEvent(state, manifest, record);
    const detectedAt = event?.observedAt ?? record.occurredAt;
    const reviews = event || record.matchedEventId === null ? pilot.records.flatMap(item =>
      item.kind === "major_review" && item.truthId === record.id && item.verdict === "verified" ? [item.reviewedAt] : []) : [];
    const verifiedAt = reviews.sort()[0];
    const deadline = timestamp(detectedAt) + 24 * hour;
    return { referenceId: record.id, detectedAt, deadlineAt: new Date(deadline).toISOString(), verifiedAt: verifiedAt ?? null,
      matured: deadline <= cutoff, onTime: !!verifiedAt && timestamp(verifiedAt) >= timestamp(detectedAt) && timestamp(verifiedAt) <= deadline };
  });
  const mature = majors.filter(event => event.matured);
  const majorMetric = ratioMetric(mature.filter(event => event.onTime).length, mature.length, manifest.thresholds.firstReview.minimum,
    manifest.thresholds.firstReview.target, ended && maturedWindow, mature.filter(event => !event.verifiedAt).length);

  const minutes = pilot.records.filter(record => record.kind === "minutes");
  const operator = minutes.filter(record => record.role === "operator");
  const byDate = Array.from({ length: 14 }, (_, offset) => {
    const date = dateShift(manifest.startDay, offset);
    const rows = operator.filter(record => record.date === date);
    return { date, minutes: rows.length ? rows.reduce((sum, record) => sum + record.minutes, 0) : null };
  });
  const missingDays = byDate.filter(row => row.minutes === null).length;
  const totalMinutes = operator.reduce((sum, record) => sum + record.minutes, 0);
  const average = missingDays ? null : totalMinutes / 14;
  const minutesStatus: MetricStatus = !ended || missingDays ? "PARTIAL" : average! <= manifest.thresholds.minutes.maxAverage ? "PASS" : "FAIL";
  const adopted = pilot.records.filter(record => record.kind === "draft_adoption");
  const coveredAdopted = adopted.filter(record => record.verdict === "complete").length;
  const evidence = ratioMetric(coveredAdopted, adopted.length, manifest.thresholds.evidence.minimum, manifest.thresholds.evidence.target,
    ended, adopted.filter(record => record.verdict === "unknown").length);

  const incidents = pilot.records.filter(record => record.kind === "incident");
  const checkedIncidents = incidents.filter(record => record.verdict === "confirmed" && record.category !== "other");
  const unauthorized = checkedIncidents.filter(record => record.category === "unauthorized_change").length;
  const evidenceLoss = checkedIncidents.filter(record => record.category === "evidence_loss").length;
  const securityFalseMerges = Math.max(falseMerges, checkedIncidents.filter(record => record.category === "false_merge").length);
  const securityUnknown = incidents.filter(record => record.verdict === "unknown").length;
  const securityStatus: MetricStatus = unauthorized || evidenceLoss || securityFalseMerges || pilot.pausedReason?.includes("manifest") ? "FAIL" :
    ended && securityCoverage.completed === securityCoverage.total && identityStatus === "PASS" && !securityUnknown ? "PASS" : "PARTIAL";

  return {
    mode: manifest.mode, completeTrialWindow: ended, maturityWindowComplete: maturedWindow,
    runtime: { ...runtimeMetric, counts: runtime },
    discovery: { ...discoveryMetric, independentCoverage: discoveryCoverage,
      separatelyConfirmed: Object.fromEntries(["history", "channel", "route", "copy", "unknown"].map(verdict =>
        [verdict, truthModels.filter(record => record.verdict === verdict).length])) },
    identity: { status: identityStatus, numerator: falseMerges, denominator: proposals.length, independentlyReviewed: identityReviews.length,
      unknown: identityUnknown, requiredFalseMerges: 0, minimum: 1 },
    fieldPrecision: { ...precision, proposals: proposalsField.length }, fieldRecall: { ...recall, independentCoverage: fieldCoverage },
    critical: { status: criticalStatus, numerator: criticalMissed, denominator: critical.length, requiredMisses: 0, minimum: 1 },
    firstReview: { ...majorMetric, events: majors, notMature: majors.length - mature.length, deadlineHours: 24 },
    reviewMinutes: { status: minutesStatus, numerator: totalMinutes, denominator: 14, average, missingDays, byDate,
      peak: byDate.some(row => row.minutes !== null) ? Math.max(...byDate.flatMap(row => row.minutes === null ? [] : [row.minutes])) : null,
      qaMinutes: minutes.filter(record => record.role === "qa").reduce((sum, record) => sum + record.minutes, 0) },
    evidence, security: { status: securityStatus, unauthorizedChanges: unauthorized, evidenceLoss, falseMerges: securityFalseMerges,
      unknown: securityUnknown, independentlyCheckedIncidents: checkedIncidents.length, coverage: securityCoverage,
      baselineDrift: pilot.pausedReason?.includes("manifest") ?? false },
  };
}

function queueSummary(registry: Registry, state: DiscoveryState, endExclusive: string) {
  const model = modelEvents(state).filter(event => timestamp(event.firstSeen) < timestamp(endExclusive));
  const field = fieldEvents(state).filter(event => timestamp(event.observedAt) < timestamp(endExclusive));
  const oldest = [...model.map(event => event.firstSeen), ...field.map(event => event.observedAt)].sort()[0] ?? null;
  const report = factReport(registry, state, endExclusive);
  return { asOfEventCutoff: endExclusive, coverageNote: "Source coverage and errors are current readback, not retrospectively reconstructed snapshots.",
    modelCandidates: model.length, fieldEvents: field.length, oldestPendingAt: oldest,
    urgentFields: field.filter(event => event.priority === "urgent").length,
    urgentDeadlines: field.filter(event => event.priority === "urgent").map(event => ({ id: event.id, kind: event.kind, sourceIds: event.sourceIds,
      scope: event.after?.scope ?? event.before?.scope ?? event.policy?.scope ?? null, observedAt: event.observedAt,
      due: event.policy?.date.value ?? new Date(timestamp(event.observedAt) + day).toISOString(), priority: event.priority })),
    typedSourceCoverage: report.coverage.filter(source => source.lastTypedSuccess).length,
    evidenceOnlySources: report.coverage.filter(source => source.adapter === "evidence_only" && source.lastDocument).length,
    manualOrUnsupported: report.coverage.filter(source => source.manualSignals.length || source.status !== "public_eligible").map(source => ({
      sourceId: source.sourceId, status: source.status, adapter: source.adapter, count: source.manualSignals.length,
    })),
    sourceErrors: [
      ...Object.values(state.sources).flatMap(source => source.error ? [{ sourceId: source.sourceId, error: source.error }] : []),
      ...report.coverage.flatMap(source => source.lastError ? [{ sourceId: source.sourceId, error: source.lastError }] : []),
    ], activeConflicts: report.activeConflicts.length };
}

export type PilotDailyReport = {
  date: string; dueAt: string; generatedAt: string; delayMs: number;
  occurrences: ReturnType<typeof countSlots>; actualObservation: {
    modelKinds: Record<string, number>; fieldKinds: Record<string, number>; sourceIds: string[];
    attempts: { sourceId: string; slotId: string; startedAt: string; finishedAt: string; status: string; transportCalls: number; typedFacts?: number }[];
  };
  queue: ReturnType<typeof queueSummary>; duplicateChecks: number;
};
export type PilotSummary = { at: string; mode: PilotManifest["mode"]; metrics: ReturnType<typeof metricsFor>; daysReported: number;
  pendingDailyReports: number; final: "scheduled_summary" | "matured_summary"; queue: ReturnType<typeof queueSummary> };

function summary(registry: Registry, state: DiscoveryState, at: string, final: PilotSummary["final"]): PilotSummary {
  const pilot = state.pilot!;
  return { at, mode: pilot.manifest.mode, final, metrics: metricsFor(registry, state, at), daysReported: pilot.reports.length,
    pendingDailyReports: 14 - pilot.reports.length, queue: queueSummary(registry, state, pilot.manifest.endAt) };
}

export function generateReports(registry: Registry, state: DiscoveryState, at: string) {
  const pilot = state.pilot!;
  const manifest = pilot.manifest;
  if (timestamp(at) < timestamp(manifest.startAt)) return;
  for (let offset = 0; offset < 14; offset++) {
    const date = dateShift(manifest.startDay, offset);
    const start = shanghaiAt(date);
    const end = shanghaiAt(dateShift(date, 1));
    const dueAt = shanghaiAt(dateShift(date, 1), 9);
    if (timestamp(at) < timestamp(dueAt) || pilot.reports.some(report => report.date === date)) continue;
    const model = modelEvents(state).filter(event => timestamp(event.firstSeen) >= timestamp(start) && timestamp(event.firstSeen) < timestamp(end));
    const field = fieldEvents(state).filter(event => timestamp(event.observedAt) >= timestamp(start) && timestamp(event.observedAt) < timestamp(end));
    const tally = (values: string[]) => Object.fromEntries([...new Set(values)].map(value => [value, values.filter(item => item === value).length]));
    pilot.reports.push({ date, dueAt, generatedAt: at, delayMs: timestamp(at) - timestamp(dueAt),
      occurrences: countSlots(pilot, manifest.occurrences.filter(slot => slot.date === date), at),
      actualObservation: { modelKinds: tally(model.map(event => event.kind)), fieldKinds: tally(field.map(event => event.kind)),
        sourceIds: [...new Set([...model.map(event => event.sourceId), ...field.flatMap(event => event.sourceIds)])],
        attempts: manifest.occurrences.flatMap(slot => pilot.slots[slot.id].attempts.filter(attempt =>
          timestamp(attempt.finishedAt) >= timestamp(start) && timestamp(attempt.finishedAt) < timestamp(end)).map(attempt => ({
          sourceId: slot.sourceId, slotId: slot.id, startedAt: attempt.startedAt, finishedAt: attempt.finishedAt,
          status: attempt.status, transportCalls: attempt.transportCalls, typedFacts: attempt.typedFacts,
        }))) },
      queue: queueSummary(registry, state, end),
      duplicateChecks: pilot.ticks.filter(tick => operationsDay(tick.startedAt) === date).reduce((sum, tick) => sum + tick.alreadyComplete, 0) });
  }
  if (!pilot.finalReport && timestamp(at) >= timestamp(manifest.finalReportAt)) pilot.finalReport = summary(registry, state, at, "scheduled_summary");
  if (!pilot.maturityReport && timestamp(at) >= timestamp(manifest.maturityEndAt)) pilot.maturityReport = summary(registry, state, at, "matured_summary");
}

export function pilotReport(registry: Registry, state: DiscoveryState, at: string) {
  const pilot = state.pilot!;
  const metrics = metricsFor(registry, state, at);
  const cutoff = timestamp(at) >= timestamp(pilot.manifest.endAt) ? pilot.manifest.endAt : at;
  let draftSuggestions;
  try {
    const baseline = runtimeBaseline();
    if (!baseline.baseline.clean || baseline.baseline.fingerprint !== pilot.manifest.environment.runtimeFingerprint) throw new Error("runtime drift");
    const drafts = buildDrafts(registry, state, baseline, cutoff).drafts;
    draftSuggestions = { total: drafts.length, eligible: drafts.filter(item => item.eligibility === "eligible").length,
      highRisk: drafts.filter(item => item.risk === "high").length };
  } catch { draftSuggestions = { status: "blocked", reason: "Frozen model runtime is not currently verifiable." }; }
  return { mode: pilot.manifest.mode, manifest: pilot.manifest, at,
    state: pilot.stoppedAt ? "stopped" : pilot.pausedAt ? "paused" : timestamp(at) < timestamp(pilot.manifest.startAt) ? "prestart" :
      timestamp(at) >= timestamp(pilot.manifest.endAt) ? "ended" : "active",
    stoppedAt: pilot.stoppedAt, stoppedReason: pilot.stoppedReason, pausedAt: pilot.pausedAt, pausedReason: pilot.pausedReason,
    metrics, queue: queueSummary(registry, state, cutoff),
    draftSuggestions,
    observations: { model: modelEvents(state).filter(event => inWindow(pilot.manifest, event.firstSeen)),
      field: fieldEvents(state).filter(event => inWindow(pilot.manifest, event.observedAt)) },
    reports: pilot.reports, finalReport: pilot.finalReport, maturityReport: pilot.maturityReport,
    ticks: pilot.ticks, slots: pilot.slots, manualRecords: pilot.records,
    notes: ["Scheduled unique source occurrences are the runtime denominator. Late recoveries do not rewrite missed deadlines or on-time counts.",
      "First observations/historical gaps are separate from newly discovered models. Manual checklists and independent truth records determine quality denominators.",
      "All records retain the live/simulation mode; missing evidence or insufficient samples remain PARTIAL. No external publication, automatic adoption or renewal."] };
}
