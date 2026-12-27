import { randomUUID } from "node:crypto";
import { hashText } from "./discovery-adapters";
import { collectFactPage, DiscoveryFailure, type Transport } from "./discovery-read";
import { adapterFor, extractFields, type FieldDocument } from "./fact-adapters";
import { catalogFacts, mergePolicies, type Policy } from "./fact-baseline";
import { asOfPhase, factSlot, intervalsOverlap, operationsDay, parseFieldRows, semanticFact, type Fact, type ManualSignal, type Phase } from "./field-facts";
import { readTaskKey, type RegisteredSource, type Registry } from "./registry";
import type { DiscoveryState } from "./discovery-state";

export type FieldEvent = {
  id: string; kind: "initial_discrepancy" | "initial_unmatched" | "introduced" | "changed" | "reverted" |
    "unknown" | "document_changed" | "conflict" | "policy_due";
  sourceIds: string[]; before: Fact | null; after: Fact | null; conflicts?: Fact[];
  manual?: ManualSignal; policy?: Policy; policyStage?: "seven_day" | "due_or_overdue";
  observedAt: string; status: "pending"; priority: "urgent" | "routine"; reason: string;
};
type SourceSnapshot = FieldDocument & { version: number; observedAt: string; hash: string };
export type SourceFactState = {
  sourceId: string; scopeKey: string; lastAttempt: string; lastError?: string; retryNotBefore?: string;
  latest?: SourceSnapshot; lastTypedSuccess?: string; lastKnown: Fact[];
};
type CheckItem = {
  sourceId: string; status: "typed" | "evidence_only" | "failed" | "blocked" | "not_due"; at: string;
  adapter: ReturnType<typeof adapterFor>; typedFacts?: number; manualSignals?: number; hash?: string;
  version?: number; error?: string; retryNotBefore?: string;
};
export type FactRun = { id: string; startedAt: string; finishedAt: string; items: CheckItem[] };
export type FactState = { schemaVersion: 1; sources: Record<string, SourceFactState>; events: FieldEvent[]; runs: FactRun[] };
export const emptyFactState = (): FactState => ({ schemaVersion: 1, sources: {}, events: [], runs: [] });

export function factSources(registry: Registry, selectors: string[] = []) {
  const sources = registry.sources.filter(source => source.purposes.includes("fact_review") && source.legacyScopes.length &&
    source.status === "public_eligible" && source.accessScope.authentication === "none" && source.allowed.pagination === "none");
  if (!selectors.length) return sources;
  const selected = selectors.map(selector => {
    const source = sources.find(entry => entry.id === selector || selector === "deepseek-pricing" && adapterFor(entry) === "deepseek_api_pricing" ||
      selector === "claude-lifecycle" && adapterFor(entry) === "claude_api_lifecycle");
    if (!source) throw new Error("Source is not approved for fact review");
    return source;
  });
  return [...new Set(selected)];
}
const eventId = (...values: unknown[]) => hashText(JSON.stringify(values));
function append(state: FactState, value: Omit<FieldEvent, "id" | "status">, ...identity: unknown[]) {
  const id = eventId(value.kind, ...identity);
  if (!state.events.some(event => event.id === id)) state.events.push({ id, status: "pending", ...value });
}

function comparableBefore(fact: Fact, values: Fact[]) {
  const matching = values.filter(item => item.key === fact.key && item.value.state === "known");
  return matching.find(item => factSlot(item) === factSlot(fact)) ??
    matching.find(item => intervalsOverlap(item.validity, fact.validity)) ??
    matching.filter(item => item.validity.until && fact.validity.from &&
      item.validity.until.value <= fact.validity.from.value).sort((a, b) => b.validity.until!.value.localeCompare(a.validity.until!.value))[0];
}
function sameValue(a: Fact, b: Fact) {
  if (a.value.state === "known" && b.value.state === "known") return a.value.value === b.value.value;
  return a.value.state === "unknown" && b.value.state === "unknown" && a.value.reason === b.value.reason;
}

export function recordFieldDocument(registry: Registry, state: FactState, source: RegisteredSource, document: FieldDocument, at: string) {
  if (!factSources(registry).includes(source) || document.facts.some(fact => {
    if (fact.evidence.sourceId !== source.id || fact.evidence.origin !== "live") return true;
    const parsed = parseFieldRows(registry, source, [{ scope: fact.scope, field: fact.field, value: fact.value, validity: fact.validity,
      locator: fact.evidence.locator, excerpt: fact.evidence.excerpt, note: fact.evidence.note }], "live", at);
    return parsed.facts[0]?.id !== fact.id || parsed.facts[0]?.key !== fact.key ||
      parsed.facts[0]?.evidence.digest !== fact.evidence.digest;
  })) {
    throw new Error("Source is not approved for fact review");
  }
  const scopeKey = readTaskKey(source.url, source.accessScope);
  const old = state.sources[scopeKey];
  const baseline = catalogFacts(registry).facts;
  const previous = old?.lastKnown ?? [];
  const facts = document.facts.map(fact => {
    const confirmed = comparableBefore(fact, baseline) ?? comparableBefore(fact, previous);
    const review = registry.reviews.find(review => review.modelId === fact.scope.modelId && review.channel === fact.scope.channel);
    const due = confirmed?.due ?? review?.due ?? operationsDay(new Date(Date.parse(at) +
      (fact.priority === "urgent" ? 1 : 7) * 86400000).toISOString());
    return { ...fact, observedAt: at, lastHumanConfirmedAt: confirmed?.lastHumanConfirmedAt ?? null,
      humanConfirmedValue: confirmed?.humanConfirmedValue ?? null, due };
  });
  const normalized = hashText(JSON.stringify([document.documentHash,
    facts.map(semanticFact).sort(), document.manual.map(signal => [signal.code, signal.locator, signal.digest ?? null]).sort()]));
  const version = normalized === old?.latest?.hash ? old.latest.version : (old?.latest?.version ?? 0) + 1;
  const bySlot = new Map<string, Fact[]>();
  for (const fact of facts) {
    const slot = factSlot(fact);
    const entries = bySlot.get(slot) ?? [];
    entries.push(fact);
    bySlot.set(slot, entries);
  }
  const known = new Map(previous.map(fact => [factSlot(fact), fact]));
  for (const [slot, rows] of bySlot) {
    const fact = rows[0];
    const prior = comparableBefore(fact, previous) ?? comparableBefore(fact, baseline);
    if (new Set(rows.map(semanticFact)).size > 1 || fact.value.state === "unknown") {
      if (fact.value.state === "unknown") append(state, {
        kind: "unknown", sourceIds: [source.id], before: prior ?? null, after: fact, observedAt: at, priority: fact.priority,
        reason: "Source does not disclose an exact value; prior known value remains subject to review.",
      }, scopeKey, slot, semanticFact(fact), prior ? semanticFact(prior) : null);
      continue;
    }
    const previouslyObserved = comparableBefore(fact, previous);
    if (!previouslyObserved || !sameValue(previouslyObserved, fact) || factSlot(previouslyObserved) !== slot) {
      // A new temporal tier can differ from a current baseline without modifying that current baseline.
      if (!prior || !sameValue(prior, fact) || previouslyObserved && factSlot(previouslyObserved) !== slot) {
        const first = !previouslyObserved;
        const reverted = previouslyObserved && state.events.some(event => event.sourceIds.includes(source.id) &&
          event.before?.key === fact.key && sameValue(event.before, fact));
        const kind = first ? prior ? "initial_discrepancy" : "initial_unmatched" : reverted ? "reverted" : prior ? "changed" : "introduced";
        append(state, { kind, sourceIds: [source.id], before: prior ?? null, after: fact, observedAt: at, priority: fact.priority,
          reason: first ? "Initial live evidence against catalog; no temporal change proven." :
            reverted ? "Source observation returned to a previously observed value; keep the full change trail." :
            "Different complete scoped observation; requires human verification." },
        scopeKey, slot, version, prior ? semanticFact(prior) : null, semanticFact(fact));
      }
    }
    known.set(slot, fact);
  }
  // An explicit closing date for the same unchanged claim supersedes its earlier open interval.
  // Keep the before/after change event, but don't treat the withdrawn open interval as a live conflicting value.
  const closedSlots = previous.filter(fact => fact.validity.until === null && !bySlot.has(factSlot(fact)) &&
    facts.some(current => current.value.state === "known" && current.key === fact.key && sameValue(current, fact) &&
      current.validity.until !== null && current.validity.from?.value === fact.validity.from?.value &&
      current.validity.from?.precision === fact.validity.from?.precision && current.validity.from?.timezone === fact.validity.from?.timezone &&
      bySlot.get(factSlot(current))?.length === 1)).map(factSlot);
  for (const slot of closedSlots) known.delete(slot);
  const missing = previous.filter(fact => !bySlot.has(factSlot(fact)) && !closedSlots.includes(factSlot(fact)));
  for (const fact of missing) append(state, {
    kind: "unknown", sourceIds: [source.id], before: fact, after: null, observedAt: at, priority: fact.priority,
    manual: { code: "field_not_observed", locator: fact.evidence.locator, reason: "Missing field or parser gap; last known value retained." },
    reason: "No explicit replacement or withdrawal established.",
  }, scopeKey, factSlot(fact), semanticFact(fact), "missing");
  if (old?.latest && old.latest.documentHash !== document.documentHash &&
      JSON.stringify(old.latest.facts.map(semanticFact).sort()) === JSON.stringify(facts.map(semanticFact).sort())) {
    append(state, { kind: "document_changed", sourceIds: [source.id], before: null, after: null, observedAt: at, priority: "routine",
      manual: { code: "unparsed_document_change", locator: "Document", reason: "Normalized document changed outside extracted fields.",
        digest: document.documentHash, excerpt: document.evidence[0]?.excerpt }, reason: "Evidence-only change; no typed fact or retirement inferred." },
    scopeKey, old.latest.documentHash, document.documentHash, version);
  }
  const lastTypedSuccess = facts.some(fact => fact.value.state === "known") ? at : old?.lastTypedSuccess;
  const next = { sourceId: source.id, scopeKey, lastAttempt: at, latest: { ...document, facts, hash: normalized, version, observedAt: at },
    lastTypedSuccess, lastKnown: [...known.values()] };
  state.sources[scopeKey] = next;
  return next;
}

function sourceFacts(state: FactState): Fact[] {
  return Object.values(state.sources).flatMap(source => {
    const current = source.latest?.facts.filter(fact => fact.value.state === "known") ?? [];
    const currentSlots = new Set(current.map(factSlot));
    return [...current, ...source.lastKnown.filter(fact => !currentSlots.has(factSlot(fact)))];
  });
}
function activeConflicts(state: FactState) {
  const groups = new Map<string, Fact[]>();
  for (const fact of sourceFacts(state)) {
    const group = groups.get(fact.key) ?? [];
    group.push(fact);
    groups.set(fact.key, group);
  }
  const conflicts: Fact[][] = [];
  for (const group of groups.values()) {
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
      const first = group[i], second = group[j];
      if (!sameValue(first, second) && intervalsOverlap(first.validity, second.validity)) conflicts.push([first, second]);
    }
  }
  return conflicts;
}

function allPolicies(registry: Registry, state: FactState): Policy[] {
  const policies = catalogFacts(registry).policies;
  for (const fact of sourceFacts(state)) {
    if (fact.value.state !== "known") continue;
    const dates = [
      { date: fact.validity.from, kind: fact.field === "lifecycle.retirement" ? "announced_retirement" : "effective" },
      { date: fact.validity.until, kind: "expiry" },
    ] as const;
    for (const { date, kind } of dates) {
      if (!date) continue;
      policies.push({ id: eventId(fact.id, semanticFact(fact), kind), scope: fact.scope, kind, date,
        sourceId: fact.evidence.sourceId, locator: fact.evidence.locator, excerpt: fact.evidence.excerpt,
        lastHumanConfirmedAt: fact.lastHumanConfirmedAt, priority: fact.priority, facts: [fact.id] });
    }
  }
  return mergePolicies(policies);
}

function policyTiming(policy: Policy, at: string) {
  const day = operationsDay(at);
  const instant = policy.date.precision === "instant";
  const delta = instant ? Date.parse(policy.date.value) - Date.parse(at) : Date.parse(policy.date.value) - Date.parse(day);
  const days = instant ? Math.ceil(delta / 86400000) : Math.round(delta / 86400000);
  return { days, state: delta < 0 ? "overdue" : delta === 0 ? "due" : days <= 7 ? "advance_review" : "future",
    uncertainty: policy.date.timezone === null ? "Date only; exact time and provider timezone unspecified. Review calendar Asia/Shanghai." : null };
}

export function evaluatePoliciesAndConflicts(registry: Registry, state: FactState, at: string) {
  for (const conflicts of activeConflicts(state)) {
    const sourceIds = [...new Set(conflicts.map(fact => fact.evidence.sourceId))].sort();
    append(state, { kind: "conflict", sourceIds, before: null, after: null, conflicts, observedAt: at, priority: "urgent",
      reason: "Conflicting values in overlapping exact scope; retain both for manual review, no selected winner." },
    conflicts.map(fact => [fact.evidence.sourceId, semanticFact(fact)]).sort());
  }
  for (const policy of allPolicies(registry, state)) {
    const timing = policyTiming(policy, at);
    const stage = timing.state === "advance_review" ? "seven_day" : timing.state === "due" || timing.state === "overdue" ? "due_or_overdue" : null;
    for (const existing of state.events.filter(event => event.kind === "policy_due" && event.policy?.id === policy.id)) {
      // Enrich earlier warnings and the due event without duplicating either stage or losing original references.
      const prior = existing.policy!;
      const priority = prior.priority === "urgent" || policy.priority === "urgent" ? "urgent" : "routine";
      existing.policy = { ...prior, priority, facts: [...new Set([...prior.facts, ...policy.facts])].sort() };
      existing.priority = priority;
    }
    if (stage) append(state, { kind: "policy_due", sourceIds: [policy.sourceId], before: null, after: null, policy, policyStage: stage,
        observedAt: at, priority: policy.priority, reason: "Scheduled date check regardless of page changes; human review required." }, policy.id, stage);
  }
}

export async function checkFacts(registry: Registry, discovery: DiscoveryState, sources: RegisteredSource[], transport: Transport,
  options: { now?: () => Date; delay?: (ms: number) => Promise<void> } = {}) {
  const now = options.now ?? (() => new Date());
  const state = discovery.facts ??= emptyFactState();
  const run: FactRun = { id: randomUUID(), startedAt: now().toISOString(), finishedAt: "", items: [] };
  for (const source of sources) {
    if (!factSources(registry).includes(source)) throw new Error("Source is not approved for fact review");
    const scopeKey = readTaskKey(source.url, source.accessScope);
    const at = now().toISOString();
    const previous = state.sources[scopeKey];
    if (previous?.retryNotBefore && Date.parse(previous.retryNotBefore) > Date.parse(at)) {
      run.items.push({ sourceId: source.id, adapter: adapterFor(source), status: "not_due", at, retryNotBefore: previous.retryNotBefore });
      continue;
    }
    try {
      const response = await collectFactPage(registry, source, transport, options.delay);
      const document = extractFields(registry, source, response, at);
      const result = recordFieldDocument(registry, state, source, document, at);
      run.items.push({ sourceId: source.id, adapter: adapterFor(source), status: document.facts.length ? "typed" : "evidence_only", at,
        typedFacts: document.facts.length, manualSignals: document.manual.length, hash: result.latest.hash, version: result.latest.version });
    } catch (error) {
      const failure = error instanceof DiscoveryFailure ? error : new DiscoveryFailure("invalid_or_unreadable_fact_document");
      const retryNotBefore = failure.retryAfterMs ? new Date(Math.min(now().getTime() + failure.retryAfterMs, 8.64e15 - 1)).toISOString() : undefined;
      state.sources[scopeKey] = { ...(previous ?? { sourceId: source.id, scopeKey, lastKnown: [] }), lastAttempt: at,
        lastError: failure.code, retryNotBefore };
      run.items.push({ sourceId: source.id, adapter: adapterFor(source), status: failure.blocked ? "blocked" : "failed",
        at, error: failure.code, retryNotBefore });
    }
  }
  run.finishedAt = now().toISOString();
  evaluatePoliciesAndConflicts(registry, state, run.finishedAt);
  state.runs.push(run);
  return run;
}

export function factReport(registry: Registry, discovery: DiscoveryState, at = new Date().toISOString()) {
  const state = discovery.facts ?? emptyFactState();
  const baseline = catalogFacts(registry);
  const phase = (event: FieldEvent): { phase: Phase; uncertainty: string | null } =>
    event.kind === "conflict" ? { phase: "conflict", uncertainty: null } :
      event.policy ? { phase: policyTiming(event.policy, at).state === "future" || policyTiming(event.policy, at).state === "advance_review"
        ? "future" : policyTiming(event.policy, at).state === "due" ? "current" : "historical", uncertainty: policyTiming(event.policy, at).uncertainty } :
      event.after ? asOfPhase(event.after, at) : { phase: "unknown", uncertainty: null };
  const coverage = registry.sources.filter(source => source.purposes.includes("fact_review")).map(source => {
    const item = state.sources[readTaskKey(source.url, source.accessScope)];
    return { sourceId: source.id, url: source.url, accessScope: source.accessScope, status: source.status,
      adapter: adapterFor(source), lastAttempt: item?.lastAttempt ?? null, lastTypedSuccess: item?.lastTypedSuccess ?? null,
      lastError: item?.lastError ?? null, lastDocument: item?.latest?.observedAt ?? null,
      typedFacts: item?.latest?.facts.length ?? 0, manualSignals: item?.latest?.manual ?? [], evidenceSample: item?.latest?.evidence ?? [] };
  });
  const conflicts = activeConflicts(state);
  const currentConflictFacts = new Set(conflicts.filter(pair => pair.every(fact => asOfPhase(fact, at).phase === "current"))
    .flatMap(pair => pair.map(fact => eventId(fact.evidence.sourceId, semanticFact(fact)))));
  const routeWarnings = [...baseline.facts, ...sourceFacts(state)].filter(fact => fact.field === "route.target" && fact.value.state === "known")
    .map(fact => ({ scope: fact.scope, target: fact.value, evidence: fact.evidence, ...asOfPhase(fact, at),
      warning: "This exact channel and condition document a shared route; the requested ID and destination are not independent alternatives." }));
  return { mode: "manual local field monitoring", at, baseline, coverage, routeWarnings,
    currentObservedFacts: sourceFacts(state).map(fact => {
      const current = Object.values(state.sources).find(source => source.sourceId === fact.evidence.sourceId);
      const observationStatus = current?.lastError ? "retained_after_failure" :
        current?.latest?.facts.some(entry => semanticFact(entry) === semanticFact(fact)) ? "latest" : "retained_missing";
      const temporal = asOfPhase(fact, at);
      const conflict = currentConflictFacts.has(eventId(fact.evidence.sourceId, semanticFact(fact)));
      return { ...fact, ...temporal, phase: conflict ? "conflict" : temporal.phase, temporalPhase: temporal.phase, observationStatus };
    }),
    policies: allPolicies(registry, state).map(policy => ({ ...policy, timing: policyTiming(policy, at) })),
    activeConflicts: conflicts, pending: state.events.map(event => ({ ...event, ...phase(event) })), runs: state.runs,
    note: "Live observations and dated policies are unapproved. Catalog facts and human confirmation dates remain unchanged. humanConfirmedValue records the prior confirmed value, not approval of the live observation. Review source conflicts and evidence-only items manually." };
}
