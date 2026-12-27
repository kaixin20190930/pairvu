import { hashText, type DiscoveryEntry } from "./discovery-adapters";
import { selectSources, type DiscoveryState } from "./discovery-state";
import { readTaskKey, type Registry } from "./registry";
import { assessMaintenance, type ScoreInput } from "./intake-score";

export const intakeRuleVersion = "intake-v1";
export type Classification = "new_family" | "independent_model" | "same_name_different_developer" |
  "version_snapshot" | "alias_forwarding" | "channel" | "official_quantization" | "mirror" |
  "fine_tune" | "intermediate_checkpoint" | "rumor" | "ambiguous" | "insufficient_evidence";
export type Relation = "independent" | "version_snapshot" | "alias_forwarding" | "channel" |
  "official_quantization" | "mirror" | "fine_tune" | "intermediate_checkpoint" | "rumor";
export type Identity = {
  developerId: string; family: string; modelId: string; version: string | null;
  taskCategory: string; accessStatus: "released" | "preview" | "research" | "historical" | "retired" | "restricted";
};
export type Target = { id: string; developerId: string; modelId: string; approvalDecisionId: string | null };
export type ClaimEvidence = {
  sourceId: string; locator: string; excerpt: string;
  verifies: "identity" | "relation"; identity?: Identity; target?: Target; relation?: Relation;
};
export type IdentityClaim = {
  verification: "confirmed" | "unknown" | "conflict";
  relation: Relation;
  identity?: Identity;
  target?: Target;
  evidence?: ClaimEvidence[];
  channel?: { provider: string; region: string; requestId: string };
  artifact?: { publisher: string; repositoryId: string; format: string };
  derivativePurpose?: string;
};
export type Candidate = {
  id: string; evidenceVersion: string; sourceId: string; sourceUrl: string; scopeKey: string;
  entry: DiscoveryEntry; sourceEventId: string | null; sourceEventIds: string[];
  sourceSnapshotVersion: number; sourceSnapshotHash: string;
  sourceStatus: "current" | "disappeared_pending"; sourceError: string | null; firstSeen: string; lastObserved: string;
};

const relations: Relation[] = ["independent", "version_snapshot", "alias_forwarding", "channel", "official_quantization",
  "mirror", "fine_tune", "intermediate_checkpoint", "rumor"];
const statuses: Identity["accessStatus"][] = ["released", "preview", "research", "historical", "retired", "restricted"];
const boundedText = (value: unknown, length = 200): value is string =>
  typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= length &&
  !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value);
const token = (value: unknown): value is string => boundedText(value, 180) && /^[A-Za-z0-9][A-Za-z0-9_.:+-]*$/.test(value);
const stable = (kind: string, ...scope: unknown[]) => kind + "-" + hashText(JSON.stringify(scope));
export const modelIdentityId = (developerId: string, modelId: string) => stable("model", developerId, modelId);
export const familyIdentityId = (developerId: string, family: string) => stable("family", developerId, family);

export function intakeCandidates(registry: Registry, state: DiscoveryState): Candidate[] {
  const candidates: Candidate[] = [];
  for (const source of selectSources(registry)) {
    const scopeKey = readTaskKey(source.url, source.accessScope);
    const current = state.sources[scopeKey];
    const snapshot = current?.lastSuccess;
    if (!snapshot) continue;
    const entries = new Map(snapshot.entries.map(entry => [entry.key, entry]));
    const history = new Map<string, typeof current.queue>();
    for (const event of current.queue) {
      if (event.sourceId !== source.id || event.scopeKey !== scopeKey) throw new Error("Invalid source event scope");
      const events = history.get(event.modelKey) ?? [];
      events.push(event);
      history.set(event.modelKey, events);
    }
    const keys = new Set([...entries.keys(), ...history.keys()]);
    for (const key of keys) {
      const events = history.get(key) ?? [];
      const latest = events.at(-1);
      const currentEntry = entries.get(key);
      const entry = currentEntry ?? latest?.after ?? latest?.before;
      if (!entry || entry.key !== key) throw new Error("Invalid source candidate evidence");
      const id = stable("candidate", scopeKey, key);
      candidates.push({
        id, evidenceVersion: stable("evidence", id, snapshot.version, snapshot.hash, entry.digest, latest?.id ?? null, !!currentEntry, current.error ?? null),
        sourceId: source.id, sourceUrl: source.url, scopeKey, entry,
        sourceEventId: latest?.id ?? null, sourceEventIds: events.map(event => event.id),
        sourceSnapshotVersion: snapshot.version, sourceSnapshotHash: snapshot.hash,
        sourceStatus: currentEntry ? "current" : "disappeared_pending",
        sourceError: current.error ?? null,
        firstSeen: events[0]?.firstSeen ?? state.runs.flatMap(run => run.items)
          .find(item => item.scopeKey === scopeKey && item.status === "complete")?.finishedAt ?? snapshot.observedAt,
        lastObserved: snapshot.observedAt,
      });
    }
  }
  return candidates.sort((a, b) => a.id.localeCompare(b.id));
}

export type InternalRecord = {
  id: string; namespace: "model" | "version" | "route" | "channel" | "artifact";
  familyId: string; identity: Identity; classification: Classification;
  sourceCandidateId: string; target: Target | null;
  targetApprovalId: string | null;
  channel?: IdentityClaim["channel"]; artifact?: IdentityClaim["artifact"]; derivativePurpose?: string;
};
export type ReviewOutcome = {
  status: "approved_independent" | "approved_link" | "rejected" | "deferred" | "needs_evidence" | "pending";
  record: InternalRecord | null; evidenceVersion: string; nextAction: string; deferredUntil?: string;
  maintenance: ReturnType<typeof assessMaintenance>;
};
export type AuditDecision = {
  id: string; candidateId: string; evidenceVersion: string; sourceId: string;
  scopeKey: string; sourceEventId: string | null; sourceSnapshotVersion: number; sourceSnapshotHash: string;
  sourceEvidence: DiscoveryEntry["evidence"]; before: ReviewOutcome | null; after: ReviewOutcome;
  action: ReviewAction; actor: string; reason: string; at: string; priorDecision: string | null;
  ruleVersion: string; classification: Classification; claim: IdentityClaim | null;
  claimEvidence: (ClaimEvidence & { digest: string })[]; score: ReturnType<typeof assessMaintenance>;
};
export type IntakeState = { schemaVersion: 1; audit: AuditDecision[] };
export type ReviewAction = "approve_independent" | "approve_link" | "split" | "reject" | "defer" | "request_evidence" | "undo";
export type ReviewInput = {
  candidateId: string; evidenceVersion: string; expectedDecision: string | null;
  action: ReviewAction; actor: string; reason: string; claim?: IdentityClaim; score?: ScoreInput; deferredUntil?: string;
};

function displayName(entry: DiscoveryEntry) {
  return entry.kind === "release_entry" ? entry.evidence.excerpt ?? entry.identifier :
    entry.identifier.slice(entry.identifier.indexOf("/") + 1);
}
function comparable(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function latestDecisions(state: DiscoveryState) {
  const latest = new Map<string, AuditDecision>();
  for (const decision of state.intake?.audit ?? []) latest.set(decision.candidateId, decision);
  return latest;
}

type Known = Target & {
  family: string; requestId: string | null; sourceCandidateId: string | null;
  upstreamCandidateIds: string[];
};

// A dependent uses a particular human approval revision, not just a reusable model ID.
// Resolve active model targets from catalog/independent roots, then verified derivatives.
function knownModels(registry: Registry, state: DiscoveryState, candidates: Candidate[]): Known[] {
  const current = new Map(candidates.map(candidate => [candidate.id, candidate.evidenceVersion]));
  const known: Known[] = registry.identities.map(identity => ({
    id: modelIdentityId(identity.developer.id, identity.id), developerId: identity.developer.id, modelId: identity.id,
    family: identity.family.name, requestId: identity.requestId, sourceCandidateId: null,
    approvalDecisionId: null, upstreamCandidateIds: [],
  }));
  const remaining = new Set([...latestDecisions(state).values()].filter(decision =>
    decision.after.record?.namespace === "model" && current.get(decision.candidateId) === decision.after.evidenceVersion));
  let progress = true;
  while (progress) {
    progress = false;
    for (const decision of remaining) {
      const record = decision.after.record!;
      const upstream = record.target ? currentTarget(record, known) : undefined;
      if (record.target && !upstream) continue;
      const upstreamCandidateIds = upstream?.sourceCandidateId ? [upstream.sourceCandidateId, ...upstream.upstreamCandidateIds] : [];
      known.push({ id: record.id, developerId: record.identity.developerId, modelId: record.identity.modelId,
        family: record.identity.family, requestId: null, sourceCandidateId: record.sourceCandidateId,
        approvalDecisionId: decision.id, upstreamCandidateIds });
      remaining.delete(decision);
      progress = true;
    }
  }
  return known;
}

function sameTargetIdentity(a: Target | undefined, b: Target | undefined): boolean {
  return !!a && !!b && a.id === b.id && a.developerId === b.developerId && a.modelId === b.modelId;
}
function sameTarget(a: Target | undefined, b: Target | undefined): boolean {
  return sameTargetIdentity(a, b) && a?.approvalDecisionId === b?.approvalDecisionId;
}
function currentTarget(record: InternalRecord, known: Known[]): Known | undefined {
  return known.find(model => model.sourceCandidateId !== record.sourceCandidateId &&
    !model.upstreamCandidateIds.includes(record.sourceCandidateId) &&
    sameTarget(targetFor(model), record.target ?? undefined) &&
    model.approvalDecisionId === (record.targetApprovalId ?? null));
}

function containsIdentifier(text: string, value: string): boolean {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^A-Za-z0-9_.:+-])" + escaped + "(?=$|[^A-Za-z0-9_.:+-])", "i").test(text);
}
function containsVersion(text: string, value: string): boolean {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^A-Za-z0-9.])" + escaped + "(?=$|[^A-Za-z0-9.])", "i").test(text);
}
function sameIdentity(a: Identity | undefined, b: Identity | undefined): boolean {
  return !!a && !!b && a.developerId === b.developerId && a.family === b.family && a.modelId === b.modelId &&
    a.version === b.version && a.taskCategory === b.taskCategory && a.accessStatus === b.accessStatus &&
    Object.keys(a).every(key => ["developerId", "family", "modelId", "version", "taskCategory", "accessStatus"].includes(key));
}

function targetFor(record: Known): Target {
  return { id: record.id, developerId: record.developerId, modelId: record.modelId, approvalDecisionId: record.approvalDecisionId };
}

function claimShape(claim: IdentityClaim) {
  if (!claim || typeof claim !== "object" || Array.isArray(claim) || !["confirmed", "unknown", "conflict"].includes(claim.verification) ||
      !relations.includes(claim.relation) || Object.keys(claim).some(key =>
        !["verification", "relation", "identity", "target", "evidence", "channel", "artifact", "derivativePurpose"].includes(key))) {
    throw new Error("Invalid identity claim");
  }
  if (claim.identity !== undefined) {
    const identity = claim.identity;
    if (!identity || !token(identity.developerId) || !boundedText(identity.family, 120) || !token(identity.modelId) ||
        !(identity.version === null || token(identity.version)) || !boundedText(identity.taskCategory, 100) ||
        /^(unknown|unverified|n\/a)$/i.test(identity.taskCategory) ||
        !statuses.includes(identity.accessStatus) || Object.keys(identity).some(key =>
          !["developerId", "family", "modelId", "version", "taskCategory", "accessStatus"].includes(key))) throw new Error("Invalid scoped model identity");
  }
  if (claim.target !== undefined && (!claim.target || !token(claim.target.id) || !token(claim.target.developerId) ||
      !token(claim.target.modelId) || Object.keys(claim.target).some(key => !["id", "developerId", "modelId", "approvalDecisionId"].includes(key)))) {
    throw new Error("Invalid relationship target scope");
  }
  if (claim.target !== undefined && (!Object.hasOwn(claim.target, "approvalDecisionId") ||
      !(claim.target.approvalDecisionId === null || token(claim.target.approvalDecisionId)))) {
    throw new Error("Relationship target requires an explicit approval revision");
  }
  if (claim.channel !== undefined && (!claim.channel || !boundedText(claim.channel.provider) || !boundedText(claim.channel.region) ||
      !boundedText(claim.channel.requestId) || Object.keys(claim.channel).some(key => !["provider", "region", "requestId"].includes(key)))) {
    throw new Error("Invalid channel scope");
  }
  if (claim.artifact !== undefined && (!claim.artifact || !boundedText(claim.artifact.publisher) || !boundedText(claim.artifact.repositoryId) || !boundedText(claim.artifact.format) ||
      Object.keys(claim.artifact).some(key => !["publisher", "repositoryId", "format"].includes(key)))) throw new Error("Invalid weight artifact");
  if (claim.derivativePurpose !== undefined && !boundedText(claim.derivativePurpose, 300)) throw new Error("Invalid derivative purpose");
  if (claim.evidence !== undefined && (!Array.isArray(claim.evidence) || claim.evidence.length > 10)) throw new Error("Invalid manual evidence");
  for (const evidence of claim.evidence ?? []) {
    if (!evidence || typeof evidence !== "object" || !token(evidence.sourceId) || !boundedText(evidence.locator) ||
        !boundedText(evidence.excerpt, 180) || !["identity", "relation"].includes(evidence.verifies) ||
        Object.keys(evidence).some(key => !["sourceId", "locator", "excerpt", "verifies", "identity", "target", "relation"].includes(key))) {
      throw new Error("Invalid manual evidence");
    }
    if (evidence.verifies === "relation" && (evidence.identity !== undefined || !sameTarget(evidence.target, claim.target) || evidence.relation !== claim.relation ||
        Object.keys(evidence.target ?? {}).some(key => !["id", "developerId", "modelId", "approvalDecisionId"].includes(key)))) {
      throw new Error("Relation evidence must name exact target and relation");
    }
    if (evidence.verifies === "identity" && (evidence.target !== undefined || evidence.relation !== undefined ||
        !sameIdentity(evidence.identity, claim.identity))) {
      throw new Error("Identity evidence must confirm the complete scoped claim");
    }
  }
}

function speculative(entry: DiscoveryEntry): Classification {
  const name = displayName(entry).toLowerCase();
  if (entry.metadata.routingAlias === true || entry.identifier.startsWith("~")) return "alias_forwarding";
  if (entry.kind === "channel_listing") return "channel";
  if (/rumou?r|unconfirmed|leak/.test(name)) return "rumor";
  if (/checkpoint|\bckpt\b/.test(name)) return "intermediate_checkpoint";
  if (/\bmirror\b|reupload/.test(name)) return "mirror";
  if (/gguf|awq|gptq|int4|int8|fp8|nvfp4|quantiz/.test(name)) return "official_quantization";
  if (/fine[- ]?tun|\blora\b|adapter/.test(name)) return "fine_tune";
  if (entry.kind === "release_entry" && /\bupdate\b|snapshot/.test(name)) return "version_snapshot";
  return "insufficient_evidence";
}

export function classify(registry: Registry, candidate: Candidate, known: Known[], claim?: IdentityClaim) {
  if (claim !== undefined) claimShape(claim);
  const similar = known.filter(model => {
    const name = claim?.identity?.modelId ?? displayName(candidate.entry);
    return candidate.entry.catalogHints.includes(model.modelId) ||
      [model.modelId, model.requestId].some(value => !!value && comparable(value) === comparable(name));
  }).map(targetFor);
  let classification = speculative(candidate.entry);
  const reasons = ["Source identifiers, names, routes and catalog hints are identity leads pending human verification."];
  let eligible = false;
  let target: Known | undefined;
  if (claim === undefined) {
    if (similar.length > 1 && classification === "insufficient_evidence") classification = "ambiguous";
    return { classification, eligible, reasons, similar, target: null, evidence: [] };
  }
  const identity = claim.identity;
  const evidence = (claim.evidence ?? []).map(item => {
    const registered = registry.sources.find(source => source.id === item.sourceId);
    if (!registered || registered.status === "credential_required") throw new Error("Manual evidence source is not registered for review");
    return { ...item, digest: hashText(JSON.stringify([item.sourceId, item.locator, item.excerpt, item.verifies, item.identity ?? null, item.target ?? null, item.relation ?? null])) };
  });
  if (claim.verification !== "confirmed") {
    classification = claim.verification === "conflict" ? "ambiguous" : claim.relation === "rumor" ? "rumor" : "insufficient_evidence";
    return { classification, eligible, reasons: [...reasons, "Conflicting or incomplete manual verification."], similar, target: null, evidence };
  }
  if (!identity || !registry.developers.some(developer => developer.id === identity.developerId)) {
    return { classification: "insufficient_evidence" as Classification, eligible, reasons: [...reasons, "Confirmed identity and registered developer required."], similar, target: null, evidence };
  }
  const exact = known.filter(model => model.sourceCandidateId !== candidate.id && model.developerId === identity.developerId &&
    [model.modelId, model.requestId].includes(identity.modelId));
  const sameNamespaceHint = known.some(model => model.sourceCandidateId !== candidate.id && model.developerId === identity.developerId &&
    (candidate.entry.catalogHints.includes(model.modelId) || [model.modelId, model.requestId].some(value => value && comparable(value) === comparable(identity.modelId))));
  const candidateMatchesIdentity = candidate.entry.kind === "release_entry"
    ? containsIdentifier(displayName(candidate.entry), identity.modelId)
    : displayName(candidate.entry) === identity.modelId;
  const sourceDeveloperMatches = !candidate.entry.developerHint || candidate.entry.developerHint === identity.developerId;
  const acrossDevelopers = known.some(model => model.developerId !== identity.developerId && [model.modelId, model.requestId].includes(identity.modelId));
  const identityProof = evidence.some(item => {
    const source = registry.sources.find(source => source.id === item.sourceId)!;
    return item.verifies === "identity" && source.subject.developerId === identity.developerId &&
      ["developer", "weight_repository"].includes(source.subject.kind) && containsIdentifier(item.excerpt, identity.modelId) &&
      (claim.relation !== "version_snapshot" || !!identity.version && containsIdentifier(item.excerpt, identity.version));
  });
  // The operator attests the precise identity, task and status against a registered official source.
  if (!identityProof) reasons.push("Registered official identity evidence with the exact model identifier is required.");
  if (candidate.sourceStatus !== "current" || candidate.sourceError) reasons.push("Latest source observation is missing or failed; verify current evidence before approval.");
  const current = candidate.sourceStatus === "current" && !candidate.sourceError;
  const alias = candidate.entry.metadata.routingAlias === true || candidate.entry.identifier.startsWith("~");
  if (claim.relation === "independent") {
    classification = exact.length || sameNamespaceHint ? "ambiguous" : acrossDevelopers ? "same_name_different_developer" :
      known.some(model => model.developerId === identity.developerId && comparable(model.family) === comparable(identity.family)) ? "independent_model" : "new_family";
    if (claim.target) reasons.push("Independent identity must not carry a relationship target.");
    if (exact.length || sameNamespaceHint) reasons.push("Existing exact or unresolved similar identity in this developer namespace.");
    if (!candidateMatchesIdentity || !sourceDeveloperMatches) reasons.push("Claim identity does not match the precise current source candidate.");
    if (alias) reasons.push("Routing alias cannot establish independent identity.");
    eligible = identityProof && current && candidateMatchesIdentity && sourceDeveloperMatches &&
      !claim.target && !exact.length && !sameNamespaceHint && !alias;
  } else if (claim.relation === "rumor" || claim.relation === "intermediate_checkpoint") {
    classification = claim.relation;
    reasons.push("Archive or request evidence; no internal model approval for this record.");
  } else {
    classification = claim.relation;
    target = known.find(model => model.sourceCandidateId !== candidate.id && !model.upstreamCandidateIds.includes(candidate.id) &&
      sameTargetIdentity(targetFor(model), claim.target));
    if (!target) reasons.push("Exact existing model target ID, developer and model identifier are required.");
    const revisionMatches = !!target && sameTarget(targetFor(target), claim.target);
    if (target && !revisionMatches) reasons.push("Target approval revision changed; review the current target revision.");
    const confirmedTarget = target;
    const relationProof = !!confirmedTarget && evidence.some(item => {
      const source = registry.sources.find(source => source.id === item.sourceId)!;
      const subjectMatches = source.subject.developerId === identity.developerId ||
        source.subject.developerId === confirmedTarget.developerId || source.id === candidate.sourceId;
      const namesTarget = [confirmedTarget.modelId, confirmedTarget.requestId].some(value => value && containsIdentifier(item.excerpt, value));
      const namesCandidate = containsIdentifier(item.excerpt, candidate.entry.identifier) ||
        containsIdentifier(item.excerpt, displayName(candidate.entry));
      return item.verifies === "relation" && subjectMatches && sameTarget(item.target, claim.target) && namesTarget && namesCandidate;
    });
    if (!relationProof) reasons.push("Verified relation evidence must name the exact upstream target.");
    const sameUpstream = !!target && identity.developerId === target.developerId &&
      [target.modelId, target.requestId].includes(identity.modelId);
    let relationFields = false;
    switch (claim.relation) {
      case "version_snapshot": relationFields = sameUpstream && !!identity.version &&
        containsVersion(displayName(candidate.entry), identity.version); break;
      case "alias_forwarding":
        relationFields = candidate.entry.kind === "channel_listing" && sameUpstream && !!claim.channel &&
          claim.channel.requestId === candidate.entry.identifier;
        break;
      case "channel":
        relationFields = candidate.entry.kind === "channel_listing" && candidate.entry.metadata.routingAlias !== true &&
          !candidate.entry.identifier.startsWith("~") && sameUpstream && !!claim.channel && claim.channel.requestId === candidate.entry.identifier;
        break;
      case "official_quantization": relationFields = candidate.entry.kind === "weight_listing" && sameUpstream && !!claim.artifact &&
        claim.artifact.repositoryId === candidate.entry.identifier && claim.artifact.publisher === target?.developerId &&
        candidate.entry.developerHint === target?.developerId; break;
      case "mirror": relationFields = candidate.entry.kind === "weight_listing" && sameUpstream && !!claim.artifact && claim.artifact.repositoryId === candidate.entry.identifier; break;
      case "fine_tune":
        if (alias) reasons.push("Routing alias cannot establish a derivative model identity.");
        relationFields = !alias && !exact.length && !sameNamespaceHint && !!claim.derivativePurpose &&
          !sameUpstream && candidateMatchesIdentity && sourceDeveloperMatches;
        break;
    }
    if (!relationFields) reasons.push("Relationship-specific identity, channel or artifact fields are incomplete or inconsistent.");
    if (alias && claim.relation !== "alias_forwarding") reasons.push("Routing alias requires a verified forwarding relationship.");
    eligible = identityProof && relationProof && revisionMatches && current && relationFields && (!alias || claim.relation === "alias_forwarding");
  }
  if (eligible) reasons.push("Human-confirmed evidence supports this internal intake classification.");
  return { classification, eligible, reasons, similar, target: target ? targetFor(target) : null, evidence };
}

function makeRecord(candidate: Candidate, claim: IdentityClaim, classification: Classification): InternalRecord {
  const target = claim.target ?? null;
  const targetApprovalId = target?.approvalDecisionId ?? null;
  const identity = claim.identity!;
  const namespace = claim.relation === "version_snapshot" ? "version"
    : claim.relation === "alias_forwarding" ? "route" : claim.relation === "channel" ? "channel"
    : claim.relation === "official_quantization" || claim.relation === "mirror" ? "artifact" : "model";
  const familyId = familyIdentityId(identity.developerId, identity.family);
  const id = namespace === "model" ? modelIdentityId(identity.developerId, identity.modelId)
    : namespace === "version" ? stable(namespace, target!.id, identity.version)
    : namespace === "artifact" ? stable(namespace, candidate.scopeKey, candidate.entry.identifier, claim.artifact?.publisher)
    : stable(namespace, candidate.scopeKey, claim.channel?.provider, claim.channel?.region, claim.channel?.requestId);
  return { id, namespace, familyId, identity, classification, sourceCandidateId: candidate.id, target, targetApprovalId,
    ...(claim.channel ? { channel: claim.channel } : {}),
    ...(claim.artifact ? { artifact: claim.artifact } : {}),
    ...(claim.derivativePurpose ? { derivativePurpose: claim.derivativePurpose } : {}) };
}

function sourceLimitedScore(registry: Registry, candidate: Candidate, override?: ScoreInput) {
  const source = registry.sources.find(item => item.id === candidate.sourceId)!;
  const official = source.subject.kind === "developer" || source.subject.kind === "weight_repository";
  const automatic: ScoreInput = { signals: { credibility: {
    level: official && !candidate.sourceError && candidate.sourceStatus === "current" ? "sufficient" : "limited",
    evidence: official
      ? "Registered official-source publisher or repository at " + source.id + "; exact model identity still requires verification."
      : "Registered aggregator metadata at " + source.id + "; only channel-level evidence.",
  } } };
  if (candidate.entry.dateKind === "vendor_release" && candidate.entry.kind === "release_entry" && candidate.entry.sourceDate) {
    const ageDays = (Date.parse(candidate.lastObserved) - Date.parse(candidate.entry.sourceDate)) / 86400000;
    if (Number.isFinite(ageDays) && ageDays >= 0) {
      automatic.signals!.timeliness = {
        level: ageDays <= 7 ? "sufficient" : ageDays <= 30 ? "limited" : "none",
        evidence: "Official changelog entry date " + candidate.entry.sourceDate + " at last successful reading; trial recency bands 7/30 days.",
      };
      if (ageDays <= 7 && candidate.sourceStatus === "current" && !candidate.sourceError) automatic.priority = "routine_priority";
    }
  }
  if (override !== undefined) assessMaintenance(override, candidate.firstSeen); // Validate before merging explicit overrides.
  return assessMaintenance({ ...automatic, ...override, signals: { ...automatic.signals, ...override?.signals } }, candidate.firstSeen);
}

export function intakeReport(registry: Registry, state: DiscoveryState, selector?: string, claim?: IdentityClaim, score?: ScoreInput) {
  const candidates = intakeCandidates(registry, state);
  const known = knownModels(registry, state, candidates);
  const decisions = latestDecisions(state);
  const selected = selector ? candidates.filter(candidate => candidate.id === selector) : candidates;
  if (selector && selected.length !== 1) throw new Error("Intake candidate not found");
  if ((claim !== undefined || score !== undefined) && !selector) throw new Error("Claim preview requires an exact candidate ID");
  const items = selected.map(candidate => {
    const current = decisions.get(candidate.id);
    const record = current?.after.record;
    const staleReason = current && current.after.evidenceVersion !== candidate.evidenceVersion
      ? "Source evidence changed; review the current candidate."
      : record?.target && !currentTarget(record, known)
        ? "Linked model approval was withdrawn, changed or became stale; review and approve against a current target."
        : null;
    const stale = staleReason !== null;
    return {
      ...candidate, suggestion: classify(registry, candidate, known, claim),
      score: score !== undefined ? sourceLimitedScore(registry, candidate, score) :
        !stale && current ? current.after.maintenance : sourceLimitedScore(registry, candidate),
      expectedDecision: current?.id ?? null,
      review: current ? { decisionId: current.id, outcome: current.after, stale, staleReason,
        effectiveStatus: stale ? "needs_evidence" : current.after.status } : null,
    };
  });
  const counts: Partial<Record<Classification, number>> = {};
  for (const item of items) counts[item.suggestion.classification] = (counts[item.suggestion.classification] ?? 0) + 1;
  return { mode: "internal human intake", ruleVersion: intakeRuleVersion,
    note: "Suggestions are unverified until a human confirms an eligible claim. Public model catalog and rankings are not edited.",
    total: items.length, classifications: counts, items,
    knownTargets: selector ? known.map(targetFor) : [],
    audit: (state.intake?.audit ?? []).filter(decision => !selector || decision.candidateId === selector),
  };
}

function checkInput(input: ReviewInput) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      !token(input.candidateId) || !token(input.evidenceVersion) ||
      !(input.expectedDecision === null || token(input.expectedDecision)) ||
      !["approve_independent", "approve_link", "split", "reject", "defer", "request_evidence", "undo"].includes(input.action) ||
      !token(input.actor) || !boundedText(input.reason, 500) || Object.keys(input).some(key =>
        !["candidateId", "evidenceVersion", "expectedDecision", "action", "actor", "reason", "claim", "score", "deferredUntil"].includes(key))) {
    throw new Error("Invalid intake decision input");
  }
  if (input.deferredUntil !== undefined && input.action !== "defer") throw new Error("Deferral date requires defer action");
}

export function decideIntake(registry: Registry, state: DiscoveryState, input: ReviewInput, now = new Date()): AuditDecision {
  checkInput(input);
  const candidates = intakeCandidates(registry, state);
  const candidate = candidates.find(item => item.id === input.candidateId);
  if (!candidate || candidate.evidenceVersion !== input.evidenceVersion) throw new Error("Stale or unknown intake evidence version");
  const current = latestDecisions(state).get(candidate.id);
  if ((current?.id ?? null) !== input.expectedDecision) throw new Error("Stale intake decision revision");
  const known = knownModels(registry, state, candidates);
  const suggestion = classify(registry, candidate, known, input.claim);
  const score = sourceLimitedScore(registry, candidate, input.score);
  const at = now.toISOString();
  const base = { evidenceVersion: candidate.evidenceVersion, maintenance: score };
  let after: ReviewOutcome;
  switch (input.action) {
    case "approve_independent":
    case "approve_link":
    case "split": {
      if (input.claim?.target && suggestion.target && !sameTarget(input.claim.target, suggestion.target)) {
        throw new Error("Target approval revision changed; review the current target revision");
      }
      if (!input.claim || !suggestion.eligible) throw new Error("Current verified identity and relation evidence are required for approval");
      const independent = input.action !== "approve_link";
      if ((input.claim.relation === "independent") !== independent) throw new Error("Approval action and relation do not match");
      if (input.action === "split" && current?.after.status !== "approved_link") throw new Error("Split requires an existing linked decision");
      if (input.action !== "split" && current?.after.status === "approved_link" && independent) throw new Error("Use split to correct a linked decision");
      const record = makeRecord(candidate, input.claim, suggestion.classification);
      const effective = latestDecisions(state);
      if ([...effective.values()].some(decision => decision.candidateId !== candidate.id && decision.after.record?.id === record.id)) {
        throw new Error("An internal record already exists in this identity namespace");
      }
      after = { ...base, status: independent ? "approved_independent" : "approved_link", record,
        nextAction: "Internal record approved; separate future delivery review required" };
      break;
    }
    case "reject":
      after = { ...base, status: "rejected", record: null, nextAction: "Retain reason; reopen on new evidence if needed" };
      break;
    case "defer": {
      if (!boundedText(input.deferredUntil) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(input.deferredUntil) ||
          !Number.isFinite(Date.parse(input.deferredUntil)) ||
          new Date(input.deferredUntil).toISOString().replace(/\.000Z$/, "Z") !== input.deferredUntil.replace(/\.000Z$/, "Z") ||
          Date.parse(input.deferredUntil) <= now.getTime()) throw new Error("Defer requires a future UTC date");
      after = { ...base, status: "deferred", record: null, deferredUntil: input.deferredUntil, nextAction: "Review at deferred date" };
      break;
    }
    case "request_evidence":
      after = { ...base, status: "needs_evidence", record: null, nextAction: "Obtain explicit source-backed identity evidence" };
      break;
    case "undo":
      if (!current || input.claim || input.score) throw new Error("Undo requires the current decision and no new claim");
      // A restored outcome retains its original evidence version; it is stale if source evidence has since changed.
      after = current.before ?? { ...base, status: "pending", record: null, nextAction: "Review the original candidate" };
      if (after.record && ([...latestDecisions(state).values()].some(decision => decision.candidateId !== candidate.id &&
          decision.after.record?.id === after.record?.id) || after.record.target && !currentTarget(after.record, known))) {
        throw new Error("Cannot restore an identity with a conflicting or unavailable target");
      }
      break;
    default: throw new Error("Invalid intake decision input");
  }
  const decision: AuditDecision = {
    id: stable("decision", candidate.id, current?.id ?? null, candidate.evidenceVersion, input.action, at),
    candidateId: candidate.id, evidenceVersion: candidate.evidenceVersion, sourceId: candidate.sourceId,
    scopeKey: candidate.scopeKey, sourceEventId: candidate.sourceEventId, sourceSnapshotVersion: candidate.sourceSnapshotVersion,
    sourceSnapshotHash: candidate.sourceSnapshotHash, sourceEvidence: candidate.entry.evidence,
    before: current?.after ?? null, after, action: input.action, actor: input.actor, reason: input.reason,
    at, priorDecision: current?.id ?? null, ruleVersion: intakeRuleVersion, classification: suggestion.classification,
    claim: input.claim ?? null, claimEvidence: suggestion.evidence, score: after.maintenance,
  };
  state.intake ??= { schemaVersion: 1, audit: [] };
  state.intake.audit.push(decision);
  return decision;
}
