import { randomUUID } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, openSync, closeSync, readFileSync, realpathSync,
  renameSync, rmdirSync, unlinkSync, writeFileSync, fsyncSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hashText, type DiscoveryEntry } from "./discovery-adapters";
import type { IntakeState } from "./intake";
import type { FactState } from "./fact-state";
import type { DraftState } from "./drafts";
import type { PilotState } from "./pilot";
import { collectSource, DiscoveryFailure, type CompleteRead, type Transport } from "./discovery-read";
import { pilotSourceIds, readTaskKey, type AccessScope, type RegisteredSource, type Registry } from "./registry";

type Snapshot = CompleteRead & { version: number; observedAt: string };
type EventKind = "historical_gap" | "added" | "changed" | "disappeared_pending";
export type DiscoveryEvent = {
  id: string;
  sourceId: string;
  scopeKey: string;
  kind: EventKind;
  modelKey: string;
  before: DiscoveryEntry | null;
  after: DiscoveryEntry | null;
  version: number;
  firstSeen: string;
  status: "pending";
};
type SourceState = {
  sourceId: string;
  scopeKey: string;
  accessScope: AccessScope;
  lastAttempt: string;
  lastSuccess?: Snapshot;
  error?: string;
  retryNotBefore?: string;
  queue: DiscoveryEvent[];
};
type RunItem = {
  sourceId: string; scopeKey: string; accessScope: AccessScope;
  status: "complete" | "failed" | "blocked" | "not_due";
  startedAt: string; finishedAt: string;
  error?: string;
  retryNotBefore?: string;
  snapshotHash?: string;
  snapshotVersion?: number;
  cursor?: CompleteRead["cursor"];
  retainedSnapshot?: { version: number; hash: string; observedAt: string; cursor: CompleteRead["cursor"] };
  pages?: number; observedRecords?: number; retainedRecords?: number;
  previouslyKnown?: number; historicalGap?: number; added?: number; changed?: number; disappearedPending?: number;
};
export type DiscoveryRun = { id: string; startedAt: string; finishedAt: string; items: RunItem[] };
export type DiscoveryState = { schemaVersion: 1; sources: Record<string, SourceState>; runs: DiscoveryRun[]; intake?: IntakeState; facts?: FactState; drafts?: DraftState; pilot?: PilotState };
export const emptyState = (): DiscoveryState => ({ schemaVersion: 1, sources: {}, runs: [] });

export function selectSources(registry: Registry, selector?: string): RegisteredSource[] {
  const pilot = Object.values(pilotSourceIds);
  const preferred = selector && Object.entries(pilotSourceIds).find(([alias]) => alias === selector)?.[1];
  const id = preferred ?? selector;
  if (id && !pilot.includes(id)) throw new Error("Source is not approved for this pilot");
  return pilot.filter(sourceId => !id || sourceId === id).map(sourceId => {
    const source = registry.sources.find(entry => entry.id === sourceId);
    if (!source || !source.pilot || source.status !== "public_eligible" || source.accessScope.authentication !== "none") {
      throw new Error("Pilot source registration is not eligible");
    }
    return source;
  });
}

function updateSuccessful(previous: SourceState, reading: CompleteRead, at: string): { source: SourceState; counts: Pick<RunItem,
  "previouslyKnown" | "historicalGap" | "added" | "changed" | "disappearedPending"> } {
  const old = previous.lastSuccess;
  const counts = { previouslyKnown: 0, historicalGap: 0, added: 0, changed: 0, disappearedPending: 0 };
  const same = old?.hash === reading.hash;
  const version = same ? old!.version : (old?.version ?? 0) + 1;
  const queue = [...previous.queue];

  function add(kind: EventKind, before: DiscoveryEntry | null, after: DiscoveryEntry | null) {
    const modelKey = (after ?? before)!.key;
    const id = hashText(JSON.stringify([previous.scopeKey, version, kind, modelKey]));
    if (queue.some(event => event.id === id)) return;
    queue.push({ id, sourceId: previous.sourceId, scopeKey: previous.scopeKey, kind, modelKey,
      before, after, version, firstSeen: at, status: "pending" });
    if (kind === "historical_gap") counts.historicalGap++;
    else if (kind === "disappeared_pending") counts.disappearedPending++;
    else counts[kind]++;
  }
  if (!old) {
    for (const entry of reading.entries) {
      if (entry.catalogHints.length) counts.previouslyKnown++;
      else add("historical_gap", null, entry);
    }
  } else if (!same) {
    const before = new Map(old.entries.map(entry => [entry.key, entry]));
    const after = new Map(reading.entries.map(entry => [entry.key, entry]));
    for (const entry of reading.entries) {
      const known = before.get(entry.key);
      if (!known) add("added", null, entry);
      else if (known.digest !== entry.digest) add("changed", known, entry);
    }
    for (const entry of old.entries) {
      if (!after.has(entry.key)) add("disappeared_pending", entry, null);
    }
  }
  return {
    source: { ...previous, error: undefined, retryNotBefore: undefined, queue,
      lastSuccess: { ...reading, version, observedAt: at } },
    counts,
  };
}

export async function discover(registry: Registry, state: DiscoveryState, sources: RegisteredSource[], transport: Transport,
  options: { now?: () => Date; delay?: (ms: number) => Promise<void>; enforceInterval?: boolean } = {}): Promise<DiscoveryRun> {
  const now = options.now ?? (() => new Date());
  const run: DiscoveryRun = { id: randomUUID(), startedAt: now().toISOString(), finishedAt: "", items: [] };
  for (const source of sources) {
    const scopeKey = readTaskKey(source.url, source.accessScope);
    const startedAt = now().toISOString();
    const previous = state.sources[scopeKey];
    const lastSuccess = previous?.lastSuccess;
    const nowTime = Date.parse(startedAt);
    const waitUntil = Math.max(previous?.retryNotBefore ? Date.parse(previous.retryNotBefore) : 0,
      options.enforceInterval && lastSuccess ? Date.parse(lastSuccess.observedAt) + source.limits.minimumIntervalHours * 3600000 : 0);
    const item = { sourceId: source.id, scopeKey, accessScope: source.accessScope, startedAt };
    const retainedSnapshot = lastSuccess && {
      version: lastSuccess.version, hash: lastSuccess.hash, observedAt: lastSuccess.observedAt, cursor: lastSuccess.cursor,
    };
    if (nowTime < waitUntil) {
      run.items.push({ ...item, finishedAt: now().toISOString(), status: "not_due",
        retryNotBefore: new Date(waitUntil).toISOString(), retainedSnapshot });
      continue;
    }
    const current: SourceState = { ...(previous ?? { sourceId: source.id, scopeKey, accessScope: source.accessScope, queue: [] }),
      lastAttempt: startedAt };
    try {
      const reading = await collectSource(registry, source, transport, options.delay);
      const at = now().toISOString();
      const updated = updateSuccessful(current, reading, at);
      state.sources[scopeKey] = updated.source;
      const snapshot = updated.source.lastSuccess!;
      run.items.push({ ...item, status: "complete", finishedAt: at, snapshotHash: reading.hash,
        snapshotVersion: snapshot.version, cursor: reading.cursor, pages: reading.pages, observedRecords: reading.readCount,
        retainedRecords: reading.entries.length, ...updated.counts });
    } catch (error) {
      const failure = error instanceof DiscoveryFailure ? error : new DiscoveryFailure("read_failed");
      const at = now().toISOString();
      // An exhausted Retry-After response remains deferred in state across manual invocations.
      const retryNotBefore = failure.retryAfterMs
        ? new Date(Math.min(Date.parse(at) + failure.retryAfterMs, 8.64e15 - 1)).toISOString() : undefined;
      state.sources[scopeKey] = { ...current, error: failure.code, retryNotBefore };
      run.items.push({ ...item, status: failure.blocked ? "blocked" : "failed", finishedAt: at,
        error: failure.code, retryNotBefore, retainedSnapshot });
    }
  }
  run.finishedAt = now().toISOString();
  state.runs.push(run);
  return run;
}

export function discoveryReport(registry: Registry, state: DiscoveryState) {
  const items = selectSources(registry).map(source => {
    const scopeKey = readTaskKey(source.url, source.accessScope);
    const current = state.sources[scopeKey];
    return { sourceId: source.id, url: source.url, accessScope: source.accessScope, scopeKey,
      lastAttempt: current?.lastAttempt ?? null, lastSuccessfulAt: current?.lastSuccess?.observedAt ?? null,
      lastSuccessfulVersion: current?.lastSuccess?.version ?? null, lastSuccessfulHash: current?.lastSuccess?.hash ?? null,
      lastSuccessfulCursor: current?.lastSuccess?.cursor ?? null, error: current?.error ?? null,
      retryNotBefore: current?.retryNotBefore ?? null, observedRecords: current?.lastSuccess?.readCount ?? 0,
      retainedRecords: current?.lastSuccess?.entries.length ?? 0,
      evidenceSample: current?.lastSuccess?.entries.slice(0, 3) ?? [],
      pending: current?.queue.length ?? 0 };
  });
  const providerHints = new Map<string, { providerLabel: string; sourceIds: string[]; evidenceIdentifiers: string[] }>();
  for (const current of Object.values(state.sources)) {
    for (const entry of current.lastSuccess?.entries ?? []) {
      if (entry.developerHint || entry.kind !== "channel_listing" || entry.providerLabel === "openrouter") continue;
      const hint = providerHints.get(entry.providerLabel) ?? { providerLabel: entry.providerLabel, sourceIds: [], evidenceIdentifiers: [] };
      if (!hint.sourceIds.includes(current.sourceId)) hint.sourceIds.push(current.sourceId);
      if (hint.evidenceIdentifiers.length < 3) hint.evidenceIdentifiers.push(entry.identifier);
      providerHints.set(entry.providerLabel, hint);
    }
  }
  return {
    mode: "manual local discovery",
    note: "Current source metadata and pending observations are identity leads for human verification. No retirement or source registration is applied.",
    sources: items, runs: state.runs, queue: Object.values(state.sources).flatMap(source => source.queue),
    newProviderSuggestions: [...providerHints.values()],
  };
}

const defaultDir = fileURLToPath(new URL("../../.pairvu-control/model-operations", import.meta.url));
const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));

function within(parent: string, child: string) {
  const rest = relative(parent, child);
  return rest !== "" && !rest.startsWith("..") && !isAbsolute(rest);
}
function rejectSymlink(path: string) {
  try {
    if (lstatSync(path).isSymbolicLink()) throw new Error("State path must not use a symbolic link");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export function stateDirectory(override?: string, write = false): string {
  if (override) {
    if (!isAbsolute(override) || !existsSync(override)) throw new Error("Use an existing isolated absolute state directory under the system temporary directory");
    const dir = realpathSync(override);
    // macOS tmpdir() may point to a per-user folder while /private/tmp is also authorized.
    const allowed = [realpathSync(tmpdir()), realpathSync("/tmp")];
    if (!allowed.some(root => within(root, dir)) || within(repositoryRoot, dir) || resolve(repositoryRoot) === dir || !lstatSync(dir).isDirectory()) {
      throw new Error("State path outside isolated temporary storage");
    }
    rejectSymlink(override);
    return dir;
  }
  rejectSymlink(dirname(defaultDir));
  rejectSymlink(defaultDir);
  if (write) mkdirSync(defaultDir, { recursive: true, mode: 0o700 });
  return defaultDir;
}

export function loadState(dir: string): DiscoveryState {
  const file = join(dir, "state.json");
  rejectSymlink(file);
  if (!existsSync(file)) return emptyState();
  let state: DiscoveryState;
  try { state = JSON.parse(readFileSync(file, "utf8")); } catch { throw new Error("Invalid discovery state; preserve original for review"); }
  if (!state || state.schemaVersion !== 1 || !state.sources || Array.isArray(state.sources) || !Array.isArray(state.runs) ||
      Object.values(state.sources).some(source => !Array.isArray(source.queue) || source.lastSuccess && !Array.isArray(source.lastSuccess.entries)) ||
      state.intake !== undefined && (!state.intake || state.intake.schemaVersion !== 1 || !Array.isArray(state.intake.audit)) ||
      state.facts !== undefined && (!state.facts || state.facts.schemaVersion !== 1 || !state.facts.sources ||
        !Array.isArray(state.facts.events) || !Array.isArray(state.facts.runs)) ||
      state.drafts !== undefined && (!state.drafts || state.drafts.schemaVersion !== 1 || !Array.isArray(state.drafts.audit)) ||
      state.pilot !== undefined && (!state.pilot || state.pilot.schemaVersion !== 1 || !state.pilot.manifest ||
        !Array.isArray(state.pilot.manifest.occurrences) || !state.pilot.slots || !Array.isArray(state.pilot.ticks) ||
        !Array.isArray(state.pilot.records) || !Array.isArray(state.pilot.reports))) {
    throw new Error("Invalid discovery state; preserve original for review");
  }
  return state;
}

export async function withDiscoveryState<T>(dir: string, operation: (state: DiscoveryState) => Promise<T>): Promise<T> {
  const lock = join(dir, "lock");
  const file = join(dir, "state.json");
  const temporary = join(dir, "state-" + randomUUID() + ".tmp");
  try { mkdirSync(lock, { mode: 0o700 }); }
  catch { throw new Error("Discovery state is locked or unavailable; verify the active writer"); }
  try {
    const state = loadState(dir);
    const result = await operation(state);
    writeFileSync(temporary, JSON.stringify(state, null, 2), { mode: 0o600, flag: "wx" });
    const descriptor = openSync(temporary, "r");
    try { fsyncSync(descriptor); } finally { closeSync(descriptor); }
    renameSync(temporary, file);
    return result;
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
    rmdirSync(lock);
  }
}
