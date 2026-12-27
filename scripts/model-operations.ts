import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { decideIntake, intakeReport, type IdentityClaim, type ReviewInput } from "./model-operations/intake";
import type { ScoreInput } from "./model-operations/intake-score";
import { buildRegistry, readTasks } from "./model-operations/registry";
import { publicTransport, factTransport } from "./model-operations/discovery-read";
import { checkFacts, factReport, factSources } from "./model-operations/fact-state";
import { currentEnvironment } from "./model-operations/pilot-plan";
import { activityAt, beforePilotTick, initializePilot, pilotReadiness, pilotTick, requirePilotState, stopPilot } from "./model-operations/pilot";
import { pilotReport, recordPilot, type PilotRecordInput } from "./model-operations/pilot-metrics";
import { DiscoveryFailure } from "./model-operations/discovery-read";
import { runtimeBaseline } from "./model-operations/draft-impact";
import { draftReport, reviewDraft, reviewDraftBatch, exportDraft, reviewErrors, type DraftReviewInput } from "./model-operations/drafts";
import { discover, discoveryReport, loadState, selectSources, stateDirectory, withDiscoveryState } from "./model-operations/discovery-state";

const command = process.argv[2] ?? "registry";
const registry = buildRegistry();
function reportRegistry() {
  const sources = registry.sources;
  console.log(JSON.stringify({
    mode: "read-only registry",
    liveReads: 0,
    baseline: "Existing checked-in catalog and model-source-watch inventory; past observations are historical",
    counts: {
      developers: registry.developers.length,
      identities: registry.identities.length,
      serviceReviews: registry.reviews.filter(review => review.kind === "service").length,
      weightReviews: registry.reviews.filter(review => review.kind === "weights").length,
      legacySources: sources.filter(source => source.legacyScopes.length > 0).length,
      registeredSources: sources.length,
    },
    coverage: {
      publicReadCandidates: sources.filter(source => source.status === "public_eligible").map(source => source.id),
      credentialRequired: sources.filter(source => source.status === "credential_required").map(source => source.id),
      manualReview: sources.filter(source => source.status === "manual_review").map(source => source.id),
      discoveryGaps: registry.developers.flatMap(developer => developer.discoveryGap
        ? [{ developerId: developer.id, reason: developer.discoveryGap }] : []),
      plannedPilot: sources.filter(source => source.pilot).map(source => source.id),
    },
    ...registry,
    readTasks: readTasks(registry),
  }, null, 2));
}

function readIntakeInput(dir: string, file: string): unknown {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,100}\.json$/.test(file) || file === "state.json") throw new Error("Use an intake JSON input filename in the isolated state directory");
  try {
    const path = join(dir, file);
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.size > 65536) throw new Error("invalid file");
    return JSON.parse(readFileSync(path, "utf8"));
  } catch { throw new Error("Invalid or unavailable intake JSON input"); }
}

function reportIntakeHelp() {
  console.log(JSON.stringify({
    usage: [
      "intake [--state-dir DIR]",
      "intake --candidate CANDIDATE_ID [--input preview.json] [--state-dir DIR]",
      "decide --input decision.json [--state-dir DIR]",
    ],
    inputFiles: "JSON filenames in the isolated state directory; create with selected current candidate id, evidenceVersion and expectedDecision from intake output.",
    preview: {
      claim: {
        verification: "confirmed", relation: "independent",
        identity: { developerId: "registered-developer-id", family: "Verified family", modelId: "exact-model-id",
          version: null, taskCategory: "Text generation", accessStatus: "preview" },
        evidence: [{ sourceId: "registered-official-source-id", locator: "source section",
          excerpt: "Short manually verified identity evidence naming exact-model-id", verifies: "identity",
          identity: { developerId: "registered-developer-id", family: "Verified family", modelId: "exact-model-id",
            version: null, taskCategory: "Text generation", accessStatus: "preview" } }],
      },
      score: { signals: { demand: { level: "unknown" }, credibility: { level: "limited", evidence: "Specific official source reference" } }, priority: "niche" },
    },
    decision: {
      candidateId: "candidate ID from intake", evidenceVersion: "current evidence version from intake", expectedDecision: null,
      action: "request_evidence", actor: "human-operator", reason: "Specific review reason",
    },
    actions: ["approve_independent", "approve_link", "split", "reject", "defer", "request_evidence", "undo"],
    instructions: "For approval include claim and manual evidence from a registered source; relation claims must include the exact current target object from knownTargets, including approvalDecisionId (null for catalog or the current internal approval ID). Copy that same object into the relation evidence item naming both candidate and target. Defer requires deferredUntil in future UTC ISO format. Undo uses current expectedDecision and current evidenceVersion, with no claim/score. The current review revision changes on each decision.",
    relations: ["independent", "version_snapshot", "alias_forwarding", "channel", "official_quantization", "mirror", "fine_tune", "intermediate_checkpoint", "rumor"],
    relationFields: {
      version_snapshot: "identity.version and target",
      alias_forwarding: "target and channel {provider, region, requestId (exact source identifier)}",
      channel: "target and channel {provider, region, requestId (exact source identifier)}",
      official_quantization: "target and artifact {publisher (developer ID), repositoryId (exact source identifier), format}",
      mirror: "target and artifact {publisher, repositoryId (exact source identifier), format}",
      fine_tune: "target and derivativePurpose",
      target: "{id, developerId, modelId, approvalDecisionId}; catalog approvalDecisionId is null; internal approvalDecisionId is required.",
      evidence: "Add {sourceId, locator, excerpt, verifies: relation, target: exact target object including approvalDecisionId, relation: relation name} to claim.evidence.",
    },
    scoreLevels: ["none", "limited", "sufficient", "unknown", "not_applicable"],
    scoreDimensions: ["demand", "adoption", "credibility", "technicalValue", "completeness", "replacementValue", "timeliness"],
    urgency: { reason: "retirement|forced_routing|access_restriction|major_price|license", evidence: "Specific source evidence" },
  }, null, 2));
}

function reportDraftHelp() {
  console.log(JSON.stringify({
    usage: ["drafts [--state-dir DIR]", "drafts --draft DRAFT_ID [--state-dir DIR]",
      "draft-review --input decision.json [--state-dir DIR]", "draft-review-batch --input batch.json [--state-dir DIR]",
      "draft-export --draft DRAFT_ID [--state-dir DIR]"],
    reviewInput: { draftId: "draft ID from current preview", version: "exact draft version", expectedDecision: null,
      action: "accept", actor: "human-reviewer", reason: "Specific source and scope verification" },
    actions: ["accept", "reject", "return_evidence", "defer", "undo"],
    batch: { items: "Array of 1–100 reviewInput items. Only current eligible low-risk drafts; report each failure independently." },
    instructions: "Input files are JSON filenames within the isolated state directory. Copy current draft ID, version and expectedDecision from the preview; high-risk proposals require individual review. Future proposals require effective-day evidence before current approval. Defer requires deferredUntil in future UTC ISO format. Export requires effective acceptance of the current draft. All approvals are internal only.",
  }, null, 2));
}

function reportPilotHelp() {
  console.log(JSON.stringify({
    usage: ["pilot-init --candidate VERIFIED_SHA --state-dir DIR [--simulation]", "pilot-tick --state-dir DIR",
      "pilot-status --state-dir DIR", "pilot-report --state-dir DIR", "pilot-export --state-dir DIR",
      "pilot-record --input manual.json --state-dir DIR", "pilot-stop --state-dir DIR [--reason TEXT]"],
    initialization: "Use a new empty isolated state directory. Live candidate must be verified local code; trial starts next full Shanghai day. Simulation has no CLI network.",
    schedule: "Local heartbeat 00:00, 06:00, 09:00, 12:00, 18:00 Asia/Shanghai. Tick observes frozen due occurrences only; 14 days, then reports only.",
    record: { id: "unique-manual-id", actor: "human-reviewer", reason: "Specific actual review record", kind: "minutes",
      date: "YYYY-MM-DD", role: "operator", minutes: 0 },
    independentEvidence: { sourceId: "registered-participating-source-id", locator: "original source section", excerpt: "Short manually verified factual evidence" },
    kinds: {
      coverage: "scope (discovery|field|security), sourceId (omit security), from/to UTC timestamps, verdict (complete|partial|unknown), locator/excerpt",
      model_truth: "identityKey, identifier, occurredAt, verdict (confirmed_new|history|channel|route|copy|unknown), evidence, matchedEventId (or null); cross-source match also matchedIdentifier/matchingReason",
      field_truth: "changeKey, fieldKey, occurredAt, verdict (confirmed|unknown), category (retirement|forced_routing|other), major Boolean, evidence, matchedEventId (or null)",
      field_review: "eventId, reviewedAt, verdict (correct|incorrect|unknown), evidence",
      identity_proposal: "candidateId, evidenceVersion, exact target from intake, proposedAt, evidence",
      identity_review: "proposalId, reviewedAt, verdict (correct|false_merge|unknown), evidence; different actor from proposal",
      major_review: "truthId, reviewedAt, verdict (verified|needs_evidence), evidence",
      minutes: "date (Shanghai day), role (operator|qa), minutes (actual including explicit zero)",
      draft_adoption: "draftId, version, adoptedAt, verdict (complete|incomplete|unknown), evidence; manual attestation only",
      incident: "category (unauthorized_change|evidence_loss|false_merge|other), occurredAt, verdict (confirmed|unknown), locator/excerpt",
    },
    instructions: "Records are actual human attestations in the isolated state, never automated approvals. Use recorded event IDs and original source evidence. Missing review/sample/time stays PARTIAL.",
  }, null, 2));
}

async function main() {
  const args = process.argv.slice(3);
  if (command === "registry" && !args.length) {
    reportRegistry();
    return;
  }
  if (command === "intake-help" && !args.length) {
    reportIntakeHelp();
    return;
  }
  if (command === "draft-help" && !args.length) {
    reportDraftHelp();
    return;
  }
  if (command === "pilot-help" && !args.length) {
    reportPilotHelp();
    return;
  }
  const pilotCommand = ["pilot-init", "pilot-tick", "pilot-status", "pilot-report", "pilot-export", "pilot-stop", "pilot-record"].includes(command);
  const pilotWrite = ["pilot-init", "pilot-tick", "pilot-stop", "pilot-record"].includes(command);
  if (!pilotCommand && !["discover", "queue", "report", "intake", "decide", "facts", "facts-report", "check", "facts-check",
    "drafts", "draft-review", "draft-review-batch", "draft-export"].includes(command)) throw new Error("Invalid model operations command");
  let override: string | undefined;
  let selector: string | undefined;
  const factSelectors: string[] = [];
  const factCheck = command === "check" || command === "facts-check";
  const factRead = command === "facts" || command === "facts-report";
  let candidate: string | undefined;
  let draftId: string | undefined;
  let candidateSha: string | undefined;
  let stopReason: string | undefined;
  let simulation = false;
  const draftWrite = command === "draft-review" || command === "draft-review-batch";
  let inputFile: string | undefined;
  while (args.length) {
    const flag = args.shift();
    if (flag === "--simulation" && command === "pilot-init" && !simulation) {
      simulation = true;
      continue;
    }
    const value = args.shift();
    if (!value || value.startsWith("--")) throw new Error("Expected option value");
    if (flag === "--state-dir" && !override) override = value;
    else if (command === "discover" && flag === "--source" && !selector) selector = value;
    else if (factCheck && flag === "--source") factSelectors.push(value);
    else if (command === "intake" && flag === "--candidate" && !candidate) candidate = value;
    else if (["drafts", "draft-export"].includes(command) && flag === "--draft" && !draftId) draftId = value;
    else if ((["intake", "decide", "pilot-record"].includes(command) || draftWrite) && flag === "--input" && !inputFile) inputFile = value;
    else if (command === "pilot-init" && flag === "--candidate" && !candidateSha) candidateSha = value;
    else if (command === "pilot-stop" && flag === "--reason" && !stopReason) stopReason = value;
    else throw new Error("Invalid model operations option");
  }
  const sources = command === "discover" ? selectSources(registry, selector) : [];
  const registeredFactSources = factCheck ? factSources(registry, factSelectors) : [];
  const dir = stateDirectory(override, command === "discover" || command === "decide" || factCheck || draftWrite || pilotWrite);
  if (pilotCommand) {
    if (!pilotWrite) {
      const state = loadState(dir);
      requirePilotState(state);
      const at = new Date().toISOString();
      console.log(JSON.stringify({ ...pilotReport(registry, state, at), readiness: pilotReadiness(state, at) }, null, 2));
      return;
    }
    let wait: Awaited<ReturnType<typeof beforePilotTick>>;
    if (command === "pilot-tick") {
      // No lock or state writes during the bounded wait. Re-read everything under the original lock.
      const snapshot = loadState(dir);
      const pilot = requirePilotState(snapshot);
      if (pilot.manifest.mode === "live" && activityAt(pilot, new Date().toISOString()) === "active") {
        let environment;
        try { environment = currentEnvironment(registry, pilot.manifest.environment.candidateSha); }
        catch { /* The locked tick will enforce the original pause on an unverifiable environment. */ }
        if (environment) wait = await beforePilotTick(registry, snapshot, environment);
      }
    }
    const result = await withDiscoveryState(dir, async state => {
      const at = new Date().toISOString();
      if (command === "pilot-init") {
        if (!candidateSha) throw new Error("Pilot initialization requires an explicit candidate SHA");
        const environment = currentEnvironment(registry, candidateSha);
        return initializePilot(registry, state, environment, at, simulation ? "simulation" : "live").manifest;
      }
      const pilot = requirePilotState(state);
      if (command === "pilot-stop") return stopPilot(state, at, stopReason);
      if (command === "pilot-record") {
        if (!inputFile) throw new Error("Pilot record requires an isolated JSON input");
        return recordPilot(registry, state, readIntakeInput(dir, inputFile) as PilotRecordInput, at);
      }
      const environment = (() => {
        try { return currentEnvironment(registry, pilot.manifest.environment.candidateSha); }
        catch { return { ...pilot.manifest.environment, candidateVerified: false, codeFingerprint: "unavailable", runtimeClean: false }; }
      })();
      if (pilot.manifest.mode === "simulation" && activityAt(pilot, at) === "active") throw new Error("Active simulation tick requires injected test transports");
      const noSimulationNetwork = async () => { throw new DiscoveryFailure("simulation_cli_has_no_live_transport", true); };
      const tick = await pilotTick(registry, state, environment, pilot.manifest.mode === "simulation"
        ? { discovery: noSimulationNetwork, facts: noSimulationNetwork }
        : { discovery: publicTransport(registry), facts: factTransport(registry) }, { wait });
      return { ...tick, preWaitMs: wait?.preWaitMs ?? 0, readiness: pilotReadiness(state, new Date().toISOString()) };
    });
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (command === "drafts" || command === "draft-export") {
    const baseline = runtimeBaseline();
    const state = loadState(dir);
    if (command === "draft-export" && !draftId) throw new Error("Export requires an exact draft ID");
    console.log(JSON.stringify(command === "drafts" ? draftReport(registry, state, baseline, draftId)
      : exportDraft(registry, state, draftId!, baseline), null, 2));
    return;
  }
  if (draftWrite) {
    if (!inputFile) throw new Error("Draft review requires an isolated JSON input");
    const result = await withDiscoveryState(dir, async state => {
      if (state.pilot) throw new Error("Pilot state permits manual records only");
      const input = readIntakeInput(dir, inputFile!);
      const baseline = runtimeBaseline();
      if (command === "draft-review") return reviewDraft(registry, state, input as DraftReviewInput, baseline);
      const batch = input as { items: DraftReviewInput[] };
      if (!batch || typeof batch !== "object" || Array.isArray(batch) || Object.keys(batch).some(key => key !== "items"))
        throw new Error("Invalid draft review batch");
      return reviewDraftBatch(registry, state, batch.items, baseline);
    });
    console.log(JSON.stringify(result, null, 2));
    if (Array.isArray(result) && result.some(item => item.status === "rejected")) process.exitCode = 2;
    return;
  }
  if (factRead) {
    console.log(JSON.stringify(factReport(registry, loadState(dir)), null, 2));
    return;
  }
  if (factCheck) {
    const { run, report } = await withDiscoveryState(dir, async state => {
      if (state.pilot) throw new Error("Pilot state permits manual records only");
      const run = await checkFacts(registry, state, registeredFactSources, factTransport(registry));
      return { run, report: factReport(registry, state) };
    });
    console.log(JSON.stringify({ run, sources: report.coverage.filter(source => run.items.some(item => item.sourceId === source.sourceId)),
      evidenceSample: report.currentObservedFacts.filter(fact => run.items.some(item => item.sourceId === fact.evidence.sourceId)).slice(0, 30),
      pending: report.pending.length, activeConflicts: report.activeConflicts.length }, null, 2));
    if (run.items.some(item => item.status === "failed" || item.status === "blocked")) process.exitCode = 2;
    return;
  }
  if (command === "intake") {
    const preview = inputFile ? readIntakeInput(dir, inputFile) as { claim?: IdentityClaim; score?: ScoreInput } : {};
    if (!preview || typeof preview !== "object" || Array.isArray(preview) ||
        Object.keys(preview).some(key => !["claim", "score"].includes(key))) throw new Error("Invalid intake claim preview");
    console.log(JSON.stringify(intakeReport(registry, loadState(dir), candidate, preview.claim, preview.score), null, 2));
    return;
  }
  if (command === "decide") {
    if (!inputFile) throw new Error("Decision requires an intake JSON input file");
    const result = await withDiscoveryState(dir, async state => {
      if (state.pilot) throw new Error("Pilot state permits manual records only");
      const input = readIntakeInput(dir, inputFile!) as ReviewInput;
      return decideIntake(registry, state, input);
    });
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (command !== "discover") {
    console.log(JSON.stringify(discoveryReport(registry, loadState(dir)), null, 2));
    return;
  }
  const { run, report } = await withDiscoveryState(dir, async state => {
    if (state.pilot) throw new Error("Pilot state permits manual records only");
    const run = await discover(registry, state, sources, publicTransport(registry), { enforceInterval: true });
    const report = discoveryReport(registry, state);
    return { run, report };
  });
  // Source problems are recorded in state and are visible as failure exits.
  console.log(JSON.stringify({ run, sources: report.sources, pending: report.queue.length,
    providerSuggestions: report.newProviderSuggestions.length }, null, 2));
  if (run.items.some(item => item.status === "failed" || item.status === "blocked")) process.exitCode = 2;
}

main().catch(error => {
  // Do not surface arbitrary external transport data, filesystem contents or URL credentials.
  const allowedMessages = new Set([
    "Invalid model operations command", "Expected option value", "Invalid model operations option", "Source is not approved for fact review",
    "Export requires an exact draft ID", "Draft review requires an isolated JSON input", "Cannot identify the model runtime baseline", "Model runtime reference is not an allowed regular file",
    ...reviewErrors,
    "Pilot initialization requires an explicit candidate SHA", "Pilot record requires an isolated JSON input", "Pilot changed during pre-wait",
    "Pilot requires a new empty isolated state directory", "Initialize an isolated pilot before this command",
    "Pilot candidate, runtime or registry could not be verified", "Pilot source inventory changed; re-scope before activation",
    "Use an explicit local candidate SHA", "Pilot implementation reference is not an allowed regular file",
    "Invalid pilot stop reason", "Pilot state permits manual records only", "Pilot manual record window is closed", "Invalid pilot manual record",
    "Duplicate pilot manual record ID", "Independent record requires registered original source evidence", "Invalid independent coverage checklist",
    "Invalid independent model reference", "Duplicate independent matched model event", "Model reference does not match an observed new candidate", "Matched identity evidence requires a candidate event",
    "Unmatched reference must mature through its scheduled interval", "Duplicate independent matched field event",
    "Invalid independent field reference", "Field reference does not match an observed typed change", "Invalid independent field proposal review",
    "Invalid reviewed identity proposal", "Identity proposal needs exact current candidate and target evidence", "Duplicate identity proposal",
    "Invalid independent identity review", "Invalid major-event first review", "Invalid or duplicate actual review minutes",
    "Invalid actual draft adoption record", "Draft adoption needs exact eligible reviewed evidence", "Invalid pilot incident record",
    "Source is not approved for this pilot", "Pilot source registration is not eligible",
    "State path must not use a symbolic link", "Invalid discovery state; preserve original for review",
    "Discovery state is locked or unavailable; verify the active writer",
    "Use an existing isolated absolute state directory under the system temporary directory",
    "State path outside isolated temporary storage",
    "Use an intake JSON input filename in the isolated state directory", "Invalid or unavailable intake JSON input",
    "Invalid intake claim preview", "Decision requires an intake JSON input file",
    "Invalid source event scope", "Invalid source candidate evidence", "Invalid identity claim", "Invalid scoped model identity",
    "Invalid relationship target scope", "Relationship target requires an explicit approval revision",
    "Target approval revision changed; review the current target revision", "Invalid channel scope", "Invalid weight artifact", "Invalid derivative purpose",
    "Invalid manual evidence", "Relation evidence must name exact target and relation",
    "Identity evidence must confirm the complete scoped claim", "Manual evidence source is not registered for review", "Intake candidate not found", "Claim preview requires an exact candidate ID",
    "Invalid intake decision input", "Deferral date requires defer action", "Stale or unknown intake evidence version",
    "Stale intake decision revision", "Current verified identity and relation evidence are required for approval",
    "Approval action and relation do not match", "Split requires an existing linked decision", "Use split to correct a linked decision",
    "An internal record already exists in this identity namespace", "Defer requires a future UTC date",
    "Undo requires the current decision and no new claim", "Cannot restore an identity with a conflicting or unavailable target",
    "Invalid score input", "Invalid score signals", "Invalid score dimension", "Invalid score signal", "Invalid signal level",
    "Scored signals require an evidence reason", "Invalid intake priority", "Invalid urgent override evidence", "Invalid scoring date",
  ]);
  console.error(error instanceof Error && allowedMessages.has(error.message) ? error.message : "Model operations failed");
  console.error("Usage: tsx scripts/model-operations.ts [registry | discover [--source commercial|weights|release] [--state-dir DIR] | queue [--state-dir DIR] | report [--state-dir DIR] | intake [--candidate ID] [--input FILE] [--state-dir DIR] | decide --input FILE [--state-dir DIR] | intake-help | facts [--state-dir DIR] | facts-check [--source ID] [--state-dir DIR] | facts-report [--state-dir DIR] | drafts [--draft ID] [--state-dir DIR] | draft-review --input FILE | draft-review-batch --input FILE | draft-export --draft ID | draft-help | pilot-init --candidate SHA [--simulation] | pilot-tick | pilot-status | pilot-report | pilot-export | pilot-record --input FILE | pilot-stop | pilot-help]");
  process.exitCode = 1;
});
