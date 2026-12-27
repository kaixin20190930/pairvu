import { execFileSync } from "node:child_process";
import { readFileSync, lstatSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { hashText } from "./discovery-adapters";
import { runtimeBaseline } from "./draft-impact";
import { operationsDay } from "./field-facts";
import { factSources } from "./fact-state";
import { selectSources } from "./discovery-state";
import { readTaskKey, type Registry } from "./registry";

export const pilotRuleVersion = "ops-o6-v1";
export const hour = 3600000;
export const day = 24 * hour;
export const days = 14;
export const graceHours = 6;
export const minimumReviewSamples = {
  onTime: { denominator: 182, target: 0.95 }, discovery: { minimum: 5, target: 0.95 },
  identity: { minimum: 1, falseMerges: 0 }, precision: { minimum: 5, target: 0.95 },
  recall: { minimum: 5, target: 0.95 }, critical: { minimum: 1, misses: 0 },
  firstReview: { minimum: 1, target: 0.95, deadlineHours: 24 }, minutes: { days: 14, maxAverage: 15 },
  evidence: { minimum: 1, target: 1 },
} as const;
export type Purpose = "discovery" | "facts";
export type PlannedSource = {
  id: string; url: string; scopeKey: string; purposes: Purpose[];
  minimumIntervalHours: number; adapter: "discovery" | "typed_facts" | "evidence_only" | "shared_discovery_facts";
  modelIds: string[];
};
export type Occurrence = {
  id: string; sourceId: string; scopeKey: string; date: string; purposes: Purpose[];
  dueAt: string; deadlineAt: string; minimumIntervalHours: number;
};
export type Environment = {
  candidateSha: string; candidateVerified: boolean; codeFingerprint: string;
  runtimeCommit: string; runtimeFingerprint: string; runtimeClean: boolean; registryFingerprint: string;
};
export type PilotManifest = {
  id: string; schemaVersion: 1; ruleVersion: string; mode: "live" | "simulation"; initializedAt: string;
  timezone: "Asia/Shanghai"; startDay: string; endDay: string; startAt: string; endAt: string;
  finalReportAt: string; maturityEndAt: string; environment: Environment; thresholds: typeof minimumReviewSamples;
  sources: PlannedSource[]; occurrences: Occurrence[]; excluded: { sourceId: string; reason: string }[];
  cadenceNotes: string[];
};

export const dateShift = (value: string, offset: number) => new Date(Date.parse(value + "T00:00:00Z") + offset * day).toISOString().slice(0, 10);
export const shanghaiAt = (value: string, hours = 0) => new Date(Date.parse(value + "T00:00:00+08:00") + hours * hour).toISOString();
export const instant = (ms: number) => new Date(ms).toISOString();
export const timestamp = (value: string) => Date.parse(value);
const id = (...values: unknown[]) => hashText(JSON.stringify(values));

export function registryFingerprint(registry: Registry) {
  return id([...registry.sources].sort((a, b) => a.id.localeCompare(b.id)), registry.developers, registry.identities);
}

export function planSources(registry: Registry) {
  const discovery = selectSources(registry);
  const facts = factSources(registry);
  const factIds = new Set(facts.map(source => source.id));
  const discoveryIds = new Set(discovery.map(source => source.id));
  const typed = factSources(registry, ["deepseek-pricing", "claude-lifecycle"]);
  const typedIds = new Set(typed.map(source => source.id));
  const weekly = facts.filter(source => !discoveryIds.has(source.id) && !typedIds.has(source.id))
    .sort((a, b) => a.url.localeCompare(b.url));
  if (discovery.length !== 3 || facts.length !== 59 || typed.length !== 2 || weekly.length !== 56 ||
      discovery.filter(source => factIds.has(source.id)).length !== 1) throw new Error("Pilot source inventory changed; re-scope before activation");
  const sources: PlannedSource[] = [...discovery, ...typed, ...weekly].map(source => {
    const both = discoveryIds.has(source.id) && factIds.has(source.id);
    const adapter = both ? "shared_discovery_facts" : discoveryIds.has(source.id) ? "discovery"
      : typedIds.has(source.id) ? "typed_facts" : "evidence_only";
    return { id: source.id, url: source.url, scopeKey: readTaskKey(source.url, source.accessScope),
      purposes: both ? ["discovery", "facts"] : discoveryIds.has(source.id) ? ["discovery"] : ["facts"],
      minimumIntervalHours: adapter === "evidence_only" ? 168 : 24, adapter,
      modelIds: [...new Set(source.affected.map(item => item.modelId))].sort() };
  });
  if (registry.identities.length !== 31 || new Set(sources.flatMap(source => source.modelIds)).size !== 31) {
    throw new Error("Pilot source inventory changed; re-scope before activation");
  }
  const selectedIds = new Set(sources.map(source => source.id));
  const excluded = registry.sources.flatMap(source => {
    const reasons: string[] = [];
    if (selectedIds.has(source.id) && source.purposes.includes("discovery") && !discoveryIds.has(source.id)) {
      reasons.push("Discovery use excluded; existing fact review only");
    }
    if (!selectedIds.has(source.id)) {
      if (source.status === "manual_review") reasons.push("Manual browser review only");
      if (source.status === "credential_required") reasons.push("Credential access not authorized");
      else if (source.status !== "manual_review") reasons.push("Outside the three approved discovery sources and existing fact inventory");
    }
    return reasons.length ? [{ sourceId: source.id, reason: reasons.join("; ") }] : [];
  });
  return { sources, excluded };
}

export function planOccurrences(sources: PlannedSource[], startDay: string): Occurrence[] {
  const dailyDiscovery = sources.filter(source => source.adapter === "discovery" || source.adapter === "shared_discovery_facts");
  const dailyTyped = sources.filter(source => source.adapter === "typed_facts");
  const weekly = sources.filter(source => source.adapter === "evidence_only");
  const occurrences: Occurrence[] = [];
  for (let offset = 0; offset < days; offset++) {
    const date = dateShift(startDay, offset);
    function add(source: PlannedSource, dueHour: number) {
      const dueAt = shanghaiAt(date, dueHour);
      occurrences.push({ id: "slot-" + id(source.scopeKey, dueAt), sourceId: source.id, scopeKey: source.scopeKey,
        date, purposes: [...source.purposes], dueAt, deadlineAt: instant(timestamp(dueAt) + graceHours * hour),
        minimumIntervalHours: source.minimumIntervalHours });
    }
    dailyDiscovery.forEach(source => add(source, 0));
    dailyTyped.forEach(source => add(source, 6));
    weekly.slice((offset % 7) * 8, (offset % 7) * 8 + 8).forEach((source, index) => add(source, index < 4 ? 12 : 18));
  }
  if (occurrences.length !== minimumReviewSamples.onTime.denominator ||
      new Set(occurrences.map(slot => slot.id)).size !== occurrences.length) throw new Error("Pilot occurrence inventory changed");
  return occurrences;
}

export function initializeManifest(registry: Registry, environment: Environment, at: string, mode: PilotManifest["mode"]): PilotManifest {
  if (!Number.isFinite(timestamp(at)) || !/^[a-f0-9]{40}$/.test(environment.candidateSha) ||
      !environment.runtimeClean || mode === "live" && !environment.candidateVerified ||
      environment.registryFingerprint !== registryFingerprint(registry)) throw new Error("Pilot candidate, runtime or registry could not be verified");
  const { sources, excluded } = planSources(registry);
  const startDay = dateShift(operationsDay(at), 1);
  const endDay = dateShift(startDay, days);
  const payload: Omit<PilotManifest, "id"> = {
    schemaVersion: 1, ruleVersion: pilotRuleVersion, mode, initializedAt: at, timezone: "Asia/Shanghai",
    startDay, endDay, startAt: shanghaiAt(startDay), endAt: shanghaiAt(endDay),
    finalReportAt: shanghaiAt(endDay, 9), maturityEndAt: shanghaiAt(dateShift(endDay, 1)),
    environment: { ...environment }, thresholds: minimumReviewSamples, sources, occurrences: planOccurrences(sources, startDay), excluded,
    cadenceNotes: [
      "Three discovery scopes daily, 24-hour minimum; DeepSeek release is one shared observation for discovery and factual evidence.",
      "Two typed fact sources daily (pilot-local 24-hour cadence); remaining 56 fact sources weekly, eight per day, repeated by weekday.",
      "Discovery and typed facts do not meet the long-term six-hour target; 57 of the 59 fact sources are evidence-only, not typed field verification.",
      "GLM-5 blog manual, credential-required and other candidate discovery sources excluded. No account-specific or unregistered links are read.",
    ],
  };
  return { id: "pilot-" + id(payload), ...payload };
}

export function manifestMatches(manifest: PilotManifest, registry: Registry, environment: Environment) {
  const { id: manifestId, ...payload } = manifest;
  if (manifestId !== "pilot-" + id(payload) || manifest.ruleVersion !== pilotRuleVersion) return false;
  try {
    const expected = initializeManifest(registry, environment, manifest.initializedAt, manifest.mode);
    return expected.id === manifest.id;
  } catch { return false; }
}

const repo = fileURLToPath(new URL("../../", import.meta.url));
// Freeze implementation files explicitly; documentation/evidence-only descendant commits may proceed.
const codePaths = [
  "scripts/model-operations.ts", "scripts/model-operations/registry.ts", "scripts/model-operations/discovery-adapters.ts",
  "scripts/model-operations/discovery-read.ts", "scripts/model-operations/discovery-state.ts",
  "scripts/model-operations/intake.ts", "scripts/model-operations/intake-score.ts",
  "scripts/model-operations/fact-adapters.ts", "scripts/model-operations/fact-baseline.ts",
  "scripts/model-operations/fact-state.ts", "scripts/model-operations/field-facts.ts",
  "scripts/model-operations/drafts.ts", "scripts/model-operations/draft-impact.ts",
  "scripts/model-operations/pilot-plan.ts", "scripts/model-operations/pilot.ts", "scripts/model-operations/pilot-metrics.ts",
  "package.json", "pnpm-lock.yaml",
] as const;

export function currentEnvironment(registry: Registry, candidateSha: string): Environment {
  if (!/^[a-f0-9]{40}$/.test(candidateSha)) throw new Error("Use an explicit local candidate SHA");
  const files = codePaths.map(path => {
    const stat = lstatSync(repo + path);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw new Error("Pilot implementation reference is not an allowed regular file");
    return { path, digest: hashText(readFileSync(repo + path, "utf8")) };
  });
  let candidateVerified = false;
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", candidateSha, "HEAD"], { cwd: repo, timeout: 5000, stdio: "ignore" });
    candidateVerified = files.every(file => hashText(execFileSync("git", ["show", candidateSha + ":" + file.path],
      { cwd: repo, timeout: 5000, encoding: "utf8", maxBuffer: 2 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] })) === file.digest);
  } catch { /* Missing/uncommitted or divergent candidate; live init/tick fails closed. */ }
  const runtime = runtimeBaseline().baseline;
  return { candidateSha, candidateVerified, codeFingerprint: id(files), runtimeCommit: runtime.commit,
    runtimeFingerprint: runtime.fingerprint, runtimeClean: runtime.clean, registryFingerprint: registryFingerprint(registry) };
}
