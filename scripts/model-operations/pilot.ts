import { randomUUID } from "node:crypto";
import { collectFactPage, DiscoveryFailure, movedDocument, type PageResponse, type Transport } from "./discovery-read";
import { discover, type DiscoveryState } from "./discovery-state";
import { checkFacts, emptyFactState, evaluatePoliciesAndConflicts } from "./fact-state";
import { initializeManifest, manifestMatches, timestamp, instant, hour, dateShift, shanghaiAt, type Environment, type PilotManifest,
  type Occurrence, type PlannedSource } from "./pilot-plan";
import { generateReports, type PilotDailyReport, type PilotSummary, type PilotRecord } from "./pilot-metrics";
import type { Registry } from "./registry";

const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const maxAttempts = 3;
const retrySpacing = hour;
const maxPreWait = 30 * 60000;

export type SlotAttempt = {
  id: string; startedAt: string; finishedAt: string;
  status: "complete" | "failed" | "blocked" | "partial" | "deferred";
  transportCalls: number; reusedResponse: boolean; networkSuccessAt: string | null;
  discoveryStatus?: string; factStatus?: string; errors: string[]; typedFacts?: number; manualSignals?: number;
  discoveryRunId?: string; factRunId?: string;
};
export type SlotState = {
  missedAt: string | null;
  completion: { at: string; onTime: boolean; attemptId: string } | null;
  attempts: SlotAttempt[];
  deferrals: { at: string; reason: string; notBefore: string | null }[];
};
export type PilotTick = {
  id: string; startedAt: string; finishedAt: string; activity: "prestart" | "active" | "ended" | "stopped" | "paused";
  attempted: string[]; deferred: string[]; alreadyComplete: number; newlyMissed: number;
  transportCalls: number; sharedResponses: number;
  skippedReason?: string;
};
export type PilotState = {
  schemaVersion: 1; manifest: PilotManifest; slots: Record<string, SlotState>;
  ticks: PilotTick[]; reports: PilotDailyReport[]; records: PilotRecord[];
  stoppedAt: string | null; stoppedReason: string | null; pausedAt: string | null; pausedReason: string | null;
  finalReport: PilotSummary | null; maturityReport: PilotSummary | null;
};

export function initializePilot(registry: Registry, state: DiscoveryState, environment: Environment, at: string, mode: PilotManifest["mode"]) {
  if (state.pilot || Object.keys(state.sources).length || state.runs.length || state.intake || state.drafts || state.facts) {
    throw new Error("Pilot requires a new empty isolated state directory");
  }
  const manifest = initializeManifest(registry, environment, at, mode);
  const slots = Object.fromEntries(manifest.occurrences.map(slot => [slot.id, { missedAt: null, completion: null, attempts: [], deferrals: [] }]));
  state.pilot = { schemaVersion: 1, manifest, slots, ticks: [], reports: [], records: [],
    stoppedAt: null, stoppedReason: null, pausedAt: null, pausedReason: null, finalReport: null, maturityReport: null };
  return state.pilot;
}

export function requirePilotState(state: DiscoveryState): PilotState {
  if (!state.pilot) throw new Error("Initialize an isolated pilot before this command");
  return state.pilot;
}
export function activityAt(pilot: PilotState, at: string): PilotTick["activity"] {
  if (pilot.stoppedAt) return "stopped";
  if (pilot.pausedAt) return "paused";
  if (timestamp(at) < timestamp(pilot.manifest.startAt)) return "prestart";
  return timestamp(at) >= timestamp(pilot.manifest.endAt) ? "ended" : "active";
}

function markMissed(pilot: PilotState, at: string) {
  let count = 0;
  for (const occurrence of pilot.manifest.occurrences) {
    const state = pilot.slots[occurrence.id];
    if (!state.completion && !state.missedAt && timestamp(at) >= timestamp(occurrence.deadlineAt)) {
      state.missedAt = at;
      count++;
    }
  }
  return count;
}

function sourceAvailability(state: DiscoveryState, pilot: PilotState, occurrence: Occurrence) {
  const attempts = pilot.slots[occurrence.id].attempts.filter(attempt => attempt.transportCalls > 0);
  const moved = attempts.filter(attempt => attempt.status === "blocked").flatMap(attempt => attempt.errors)
    .find(error => error.startsWith(movedDocument));
  if (moved) return { notBefore: null, reason: moved };
  if (attempts.length >= maxAttempts) return { notBefore: null, reason: "occurrence retry budget exhausted" };
  const discovery = state.sources[occurrence.scopeKey];
  const facts = state.facts?.sources[occurrence.scopeKey];
  // Raw successful pages are diagnostic only. A partial pagination read can retry within the
  // occurrence; only a complete required-purpose observation advances this pilot's cadence.
  const successfulTimes = pilot.manifest.occurrences.filter(slot => slot.sourceId === occurrence.sourceId)
    .flatMap(slot => pilot.slots[slot.id].completion ? [timestamp(pilot.slots[slot.id].completion!.at)] : []);
  const cadence = successfulTimes.length ? Math.max(...successfulTimes) + occurrence.minimumIntervalHours * hour : 0;
  const retry = Math.max(...[discovery?.retryNotBefore, facts?.retryNotBefore].filter((value): value is string => !!value).map(timestamp), 0);
  const lastAttempt = attempts.at(-1);
  const spacing = lastAttempt ? timestamp(lastAttempt.finishedAt) + retrySpacing : 0;
  const next = Math.max(cadence, retry, spacing);
  const reason = next === retry && retry ? "Retry-After" : next === cadence && cadence ? "minimum interval since successful read" : "bounded retry spacing";
  return { notBefore: next, reason };
}
function latestDue(pilot: PilotState, at: number) {
  const latest = new Map<string, Occurrence>();
  for (const occurrence of pilot.manifest.occurrences) {
    if (timestamp(occurrence.dueAt) <= at) latest.set(occurrence.sourceId, occurrence);
  }
  return latest.values();
}

function frozenStateMatches(pilot: PilotState, registry: Registry, environment: Environment) {
  return manifestMatches(pilot.manifest, registry, environment) &&
    Object.keys(pilot.slots).length === pilot.manifest.occurrences.length &&
    pilot.manifest.occurrences.every(slot => pilot.slots[slot.id]);
}

// Advisory only. A later legal retry can recover a missed slot but never make it on time.
export function pilotReadiness(state: DiscoveryState, at: string) {
  const pilot = requirePilotState(state);
  const activity = activityAt(pilot, at);
  const now = timestamp(at);
  const pending: { slotId: string; sourceId: string; deadlineAt: string; legalAt: string | null; onTimePossible: boolean; reason: string }[] = [];
  let preWaitMs = 0;
  if (activity !== "active") return { pending, preWaitMs, reason: activity, workDueNow: false };
  const nextReport = timestamp(shanghaiAt(dateShift(pilot.manifest.startDay, pilot.reports.length + 1), 9));
  for (const occurrence of latestDue(pilot, now)) {
    if (pilot.slots[occurrence.id].completion) continue;
    const available = sourceAvailability(state, pilot, occurrence);
    const nextDue = pilot.manifest.occurrences.find(item => item.sourceId === occurrence.sourceId && timestamp(item.dueAt) > now);
    const end = timestamp(nextDue?.dueAt ?? pilot.manifest.endAt);
    const deadline = timestamp(occurrence.deadlineAt);
    const legal = available.notBefore !== null && available.notBefore < end ? Math.max(now, available.notBefore) : null;
    pending.push({ slotId: occurrence.id, sourceId: occurrence.sourceId, deadlineAt: occurrence.deadlineAt,
      legalAt: legal === null ? null : instant(legal), onTimePossible: legal !== null && legal < deadline,
      reason: legal === now ? "eligible now" : legal === null && available.notBefore !== null
        ? available.reason + " extends beyond this occurrence" : available.reason });
    if (legal !== null && legal > now && legal - now <= maxPreWait && legal < deadline && legal < nextReport) {
      // One wake covers several slightly staggered limits in the same six-hour window.
      preWaitMs = Math.max(preWaitMs, legal - now);
    }
  }
  if (nextReport <= now) return { pending, preWaitMs: 0, reason: "daily report due", workDueNow: true };
  if (pending.some(item => item.legalAt === instant(now))) return { pending, preWaitMs: 0, reason: "work eligible now", workDueNow: true };
  return { pending, preWaitMs, workDueNow: false, reason: preWaitMs ? "wait outside lock for open occurrences" :
    "no open occurrence within the 30-minute wait budget before the next report" };
}

// Call only on a read-only snapshot, before taking the writer lock.
export async function beforePilotTick(registry: Registry, state: DiscoveryState, environment: Environment,
  options: { now?: () => Date; delay?: (ms: number) => Promise<void> } = {}) {
  const pilot = requirePilotState(state);
  if (!frozenStateMatches(pilot, registry, environment)) return;
  const at = (options.now?.() ?? new Date()).toISOString();
  const { preWaitMs } = pilotReadiness(state, at);
  if (!preWaitMs) return;
  const wait = { pilotId: pilot.manifest.id, tickCount: pilot.ticks.length, preWaitMs };
  await (options.delay ?? pause)(preWaitMs);
  return wait;
}

function defer(slot: SlotState, at: string, reason: string, notBefore: string | null) {
  if (!slot.deferrals.some(item => item.reason === reason && item.notBefore === notBefore)) slot.deferrals.push({ at, reason, notBefore });
}

export type PilotTransports = { discovery: Transport; facts: Transport };

async function attemptSource(registry: Registry, state: DiscoveryState, pilot: PilotState, occurrence: Occurrence,
  planned: PlannedSource, transports: PilotTransports, now: () => Date, delay: (ms: number) => Promise<void>): Promise<SlotAttempt> {
  const source = registry.sources.find(source => source.id === planned.id)!;
  const start = now().toISOString();
  const attempt: SlotAttempt = { id: randomUUID(), startedAt: start, finishedAt: start,
    status: "failed", transportCalls: 0, reusedResponse: false, networkSuccessAt: null, errors: [] };
  function ensureWindow() {
    if (activityAt(pilot, now().toISOString()) !== "active") throw new DiscoveryFailure("pilot_window_closed", true);
  }
  function tracked(transport: Transport): Transport {
    return async (url, entry) => {
      ensureWindow();
      if (entry !== source) throw new DiscoveryFailure("pilot_scope_mismatch", true);
      attempt.transportCalls++;
      const result = await transport(url, entry);
      ensureWindow();
      if (result.status === 200) attempt.networkSuccessAt = now().toISOString();
      return result;
    };
  }
  let discoveryTransport = tracked(transports.discovery);
  let factTransport = tracked(transports.facts);
  if (planned.adapter === "shared_discovery_facts") {
    // Validate/retry a single admitted document on the wire, then replay its exact response in memory
    // through both unchanged source adapters. This doesn't expand the O2 discovery pilot.
    let response: PageResponse | undefined;
    let failure: DiscoveryFailure | undefined;
    try {
      response = await collectFactPage(registry, source, factTransport, delay);
      attempt.reusedResponse = true;
    } catch (error) {
      failure = error instanceof DiscoveryFailure ? error : new DiscoveryFailure("shared_read_failed", false);
    }
    const replay: Transport = async (url, entry) => {
      ensureWindow();
      if (entry !== source || url !== source.url) throw new DiscoveryFailure("pilot_scope_mismatch", true);
      if (failure) throw new DiscoveryFailure(failure.code, failure.blocked, false, failure.retryAfterMs);
      return response!;
    };
    discoveryTransport = replay;
    factTransport = replay;
  }
  if (occurrence.purposes.includes("discovery")) {
    const run = await discover(registry, state, [source], discoveryTransport, { now, delay });
    const result = run.items[0];
    attempt.discoveryRunId = run.id;
    attempt.discoveryStatus = result.status;
    if (result.error) attempt.errors.push(result.error);
  }
  if (occurrence.purposes.includes("facts")) {
    const run = await checkFacts(registry, state, [source], factTransport, { now, delay });
    const result = run.items[0];
    attempt.factRunId = run.id;
    attempt.factStatus = result.status;
    attempt.typedFacts = result.typedFacts ?? 0;
    attempt.manualSignals = result.manualSignals ?? 0;
    if (result.error) attempt.errors.push(result.error);
  }
  attempt.finishedAt = now().toISOString();
  const discoveryOK = !occurrence.purposes.includes("discovery") || attempt.discoveryStatus === "complete";
  const factsOK = !occurrence.purposes.includes("facts") || attempt.factStatus === "typed" ||
    planned.adapter !== "typed_facts" && attempt.factStatus === "evidence_only";
  if (discoveryOK && factsOK && attempt.transportCalls > 0 && timestamp(attempt.finishedAt) < timestamp(pilot.manifest.endAt)) {
    attempt.status = "complete";
  } else if (attempt.discoveryStatus === "blocked" || attempt.factStatus === "blocked") attempt.status = "blocked";
  else if (attempt.transportCalls === 0 && (attempt.discoveryStatus === "not_due" || attempt.factStatus === "not_due")) attempt.status = "deferred";
  else if (attempt.discoveryStatus === "complete" || attempt.factStatus === "typed" || attempt.factStatus === "evidence_only") attempt.status = "partial";
  return attempt;
}

export async function pilotTick(registry: Registry, state: DiscoveryState, environment: Environment, transports: PilotTransports,
  options: { now?: () => Date; delay?: (ms: number) => Promise<void>; wait?: Awaited<ReturnType<typeof beforePilotTick>> } = {}) {
  const now = options.now ?? (() => new Date());
  const delay = options.delay ?? pause;
  const pilot = requirePilotState(state);
  const startedAt = now().toISOString();
  const tick: PilotTick = { id: randomUUID(), startedAt, finishedAt: startedAt, activity: activityAt(pilot, startedAt),
    attempted: [], deferred: [], alreadyComplete: 0, newlyMissed: 0, transportCalls: 0, sharedResponses: 0 };
  if (!frozenStateMatches(pilot, registry, environment)) {
    pilot.pausedAt ??= startedAt;
    pilot.pausedReason ??= "Frozen candidate/runtime/source manifest or occurrence state changed. No source requests.";
    tick.activity = "paused";
    pilot.ticks.push(tick);
    return tick;
  }
  if (options.wait && options.wait.pilotId !== pilot.manifest.id) throw new Error("Pilot changed during pre-wait");
  if (options.wait && pilot.ticks.length !== options.wait.tickCount && tick.activity === "active" &&
      !pilotReadiness(state, startedAt).workDueNow) {
    tick.skippedReason = "another tick processed the available work during pre-wait";
    return tick;
  }
  // Policy checks are local only and never establish effective changes without source evidence.
  state.facts ??= emptyFactState();
  const policyAt = (at: string) => instant(Math.min(timestamp(at), timestamp(pilot.manifest.endAt) - 1,
    pilot.stoppedAt ? timestamp(pilot.stoppedAt) : Infinity, pilot.pausedAt ? timestamp(pilot.pausedAt) : Infinity));
  evaluatePoliciesAndConflicts(registry, state.facts, policyAt(startedAt));
  if (tick.activity !== "prestart" && tick.activity !== "stopped" && tick.activity !== "paused") tick.newlyMissed += markMissed(pilot, startedAt);
  if (tick.activity === "active") {
    for (const occurrence of latestDue(pilot, timestamp(startedAt))) {
      if (activityAt(pilot, now().toISOString()) !== "active") break;
      const slot = pilot.slots[occurrence.id];
      if (slot.completion) {
        tick.alreadyComplete++;
        continue;
      }
      const available = sourceAvailability(state, pilot, occurrence);
      if (available.notBefore === null) {
        defer(slot, now().toISOString(), available.reason, null);
        tick.deferred.push(occurrence.id);
        continue;
      }
      if (available.notBefore > now().getTime()) {
        defer(slot, now().toISOString(), available.reason, instant(available.notBefore));
        tick.deferred.push(occurrence.id);
        continue;
      }
      if (activityAt(pilot, now().toISOString()) !== "active") break;
      // Do not recover an older slot if a subsequent occurrence became due while processing this tick.
      if (pilot.manifest.occurrences.some(entry => entry.sourceId === occurrence.sourceId &&
          timestamp(entry.dueAt) > timestamp(occurrence.dueAt) && timestamp(entry.dueAt) <= now().getTime())) continue;
      const planned = pilot.manifest.sources.find(source => source.id === occurrence.sourceId)!;
      const attempt = await attemptSource(registry, state, pilot, occurrence, planned, transports, now, delay);
      slot.attempts.push(attempt);
      tick.attempted.push(occurrence.id);
      tick.transportCalls += attempt.transportCalls;
      tick.sharedResponses += Number(attempt.reusedResponse);
      if (attempt.status === "complete") {
        const onTime = !slot.missedAt && timestamp(attempt.finishedAt) < timestamp(occurrence.deadlineAt);
        if (!onTime && !slot.missedAt) {
          slot.missedAt = attempt.finishedAt;
          tick.newlyMissed++;
        }
        slot.completion = { at: attempt.finishedAt, onTime, attemptId: attempt.id };
      }
    }
  }
  tick.finishedAt = now().toISOString();
  if (tick.activity !== "prestart" && tick.activity !== "stopped" && tick.activity !== "paused") tick.newlyMissed += markMissed(pilot, tick.finishedAt);
  evaluatePoliciesAndConflicts(registry, state.facts, policyAt(tick.finishedAt));
  pilot.ticks.push(tick);
  generateReports(registry, state, tick.finishedAt);
  return tick;
}

export function stopPilot(state: DiscoveryState, at: string, reason = "Manual local pilot stop") {
  const pilot = requirePilotState(state);
  if (!reason.trim() || reason.length > 500) throw new Error("Invalid pilot stop reason");
  pilot.stoppedAt ??= at;
  pilot.stoppedReason ??= reason.trim();
  return { status: "stopped", at: pilot.stoppedAt, reason: pilot.stoppedReason };
}
