import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRegistry } from "./model-operations/registry";
import { emptyState, loadState, withDiscoveryState } from "./model-operations/discovery-state";
import { collectFactPage, DiscoveryFailure, movedDocument, type PageResponse, type Transport } from "./model-operations/discovery-read";
import { flashVersion } from "./model-operations/fact-baseline";
import { currentEnvironment, dateShift, hour, shanghaiAt, timestamp } from "./model-operations/pilot-plan";
import { beforePilotTick, initializePilot, pilotReadiness, pilotTick, stopPilot } from "./model-operations/pilot";
import { metricsFor, recordPilot, type PilotRecordInput } from "./model-operations/pilot-metrics";

const registry = buildRegistry();
const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const environment = currentEnvironment(registry, sha);
const initAt = "2026-12-20T05:30:00Z";
const state = emptyState();
const pilot = initializePilot(registry, state, environment, initAt, "simulation");
const manifest = pilot.manifest;
assert.equal(manifest.startDay, "2026-12-21");
assert.equal(manifest.endDay, "2027-01-04");
assert.equal(manifest.sources.length, 61);
assert.equal(manifest.occurrences.length, 182);
assert.equal(new Set(manifest.occurrences.map(slot => slot.id)).size, 182);
assert.equal(manifest.sources.filter(source => source.purposes.includes("facts")).length, 59);
assert.equal(manifest.sources.filter(source => source.purposes.includes("discovery")).length, 3);
assert.equal(manifest.sources.filter(source => source.minimumIntervalHours === 168).length, 56);
assert.equal(manifest.sources.filter(source => source.adapter === "typed_facts").length, 2);
assert.equal(new Set(manifest.sources.flatMap(source => source.modelIds)).size, 31);
assert.ok(manifest.excluded.some(source => source.reason.includes("Manual browser")));
for (let offset = 0; offset < 14; offset++) {
  const slots = manifest.occurrences.filter(slot => slot.date === dateShift(manifest.startDay, offset));
  assert.equal(slots.length, 13);
  assert.equal(slots.filter(slot => slot.minimumIntervalHours === 168).length, 8);
  assert.ok(slots.every(slot => timestamp(slot.deadlineAt) - timestamp(slot.dueAt) === 6 * hour));
}
assert.throws(() => initializePilot(registry, state, environment, initAt, "simulation"), /new empty/);
const shared = manifest.sources.find(source => source.adapter === "shared_discovery_facts")!;
const hf = manifest.sources.find(source => source.url.includes("huggingface.co/api"))!;
const commercial = manifest.sources.find(source => source.url.includes("openrouter.ai/api"))!;
const slot = (sourceId: string, offset: number) => manifest.occurrences.find(item =>
  item.sourceId === sourceId && item.date === dateShift(manifest.startDay, offset))!;
const page = (body: string, contentType = "text/html", link: string | null = null): PageResponse =>
  ({ status: 200, body, contentType, link, location: null, retryAfter: null });
const generic = "Model documentation clarifies the API context window and price conditions. ".repeat(4);
let clock = timestamp(initAt);
let failCursor = true;
const reads: { sourceId: string; at: number; url: string }[] = [];
const transport: Transport = async (url, source) => {
  reads.push({ sourceId: source.id, at: clock, url });
  const elapsed = clock - timestamp(manifest.startAt);
  if (source.id === hf.id) {
    if (new URL(url).searchParams.has("cursor")) {
      if (failCursor) throw new DiscoveryFailure("timeout", false, true);
      return page(JSON.stringify([{ id: "Qwen/PilotB", private: false }]), "application/json");
    }
    const models = [{ id: "Qwen/PilotA", private: false }];
    if (elapsed >= 24 * hour) models.push({ id: "Qwen/PilotNew", private: false });
    return page(JSON.stringify(models), "application/json", `<${url}&cursor=page-two>; rel="next"`);
  }
  if (source.id === commercial.id) return page(JSON.stringify({ data: [{ id: "openai/pilot-model" }] }), "application/json");
  if (source.id === shared.id) return page(`<article><h1>Change Log</h1><h2>Date: 2026-12-20</h2><h3 id="model">DeepSeek Pilot Model</h3><p>${generic}</p></article>`);
  if (source.url.includes("/pricing" ) && source.subject.developerId === "deepseek" && manifest.sources.find(item => item.id === source.id)?.adapter === "typed_facts") {
    return page(`<main><h1>Model Details</h1><p>${generic}</p><table><tr><td colspan="3">MODEL</td><td>deepseek-flash</td></tr><tr><td colspan="3">MODEL VERSION</td><td>${elapsed >= 5 * 24 * hour && elapsed < 7 * 24 * hour ? "DeepSeek-Pilot-Next" : flashVersion}</td></tr><tr><td colspan="3">CONTEXT LENGTH</td><td>${elapsed >= 24 * hour ? "900000" : "1M"}</td></tr></table></main>`);
  }
  if (manifest.sources.find(item => item.id === source.id)?.adapter === "typed_facts") {
    const lifecycle = elapsed >= 12 * 24 * hour ? "Retired" : elapsed >= 2 * 24 * hour ? "Active" : "Deprecated";
    const retirement = lifecycle === "Active" ? "Not sooner than January 22, 2027" : lifecycle === "Retired" ? "January 23, 2027" : "January 22, 2027";
    return page(`| API model name | Current state | Deprecated | Tentative retirement date |\n| --- | --- | --- | --- |\n| claude-opus-4-5-20251101 | ${lifecycle} | November 23, 2026 | ${retirement} |\n| claude-fable-5-2 | Active | N/A | Not sooner than November 9, 2027 |`, "text/markdown");
  }
  return page(`<main><h1>Model pricing and context review</h1><p>${generic}</p></main>`);
};
const options = { now: () => new Date(clock), delay: async (ms: number) => { clock += ms; } };
const transports = { discovery: transport, facts: transport };
async function tick(at: string) {
  clock = timestamp(at);
  return pilotTick(registry, state, environment, transports, options);
}

async function checkTimedRetry() {
  const timed = emptyState();
  const timedPilot = initializePilot(registry, timed, environment, initAt, "simulation");
  const times: number[] = [];
  let rateLimited = true;
  const timedTransport: Transport = async (url, source) => {
    if (source.id === commercial.id) {
      times.push(clock);
      if (rateLimited) return { ...page("", "application/json"), status: 429, retryAfter: "7200" };
      clock += 1000;
    }
    return transport(url, source);
  };
  const timedTick = async (at: string) => {
    clock = timestamp(at);
    const wait = await beforePilotTick(registry, timed, environment, options);
    return pilotTick(registry, timed, environment, { discovery: timedTransport, facts: timedTransport }, { ...options, wait });
  };
  await timedTick(manifest.startAt);
  const rateLimitedSlot = timedPilot.slots[slot(commercial.id, 0).id];
  assert.equal(rateLimitedSlot.completion, null);
  const requestsBeforeRetry = times.length;
  rateLimited = false;
  await timedTick(new Date(timestamp(manifest.startAt) + hour).toISOString());
  assert.equal(times.length, requestsBeforeRetry);
  await timedTick(new Date(timestamp(manifest.startAt) + 2 * hour).toISOString());
  const afterRetry = timedPilot.slots[slot(commercial.id, 0).id];
  assert.ok(afterRetry.completion?.onTime);
  const completedAt = afterRetry.completion.at;
  // Process the other immediately eligible sources first. The next invocation can pre-wait without a lock.
  await timedTick(new Date(timestamp(completedAt) + 24 * hour - 60_000).toISOString());
  await timedTick(new Date(timestamp(completedAt) + 24 * hour - 1000).toISOString());
  assert.ok(times.at(-1)! >= timestamp(completedAt) + 24 * hour, "short-delay cadence does not read too early");
  assert.ok(timedPilot.slots[slot(commercial.id, 1).id].completion?.onTime);
}

async function reliabilityOnly() {
  const minute = 60000;
  const firstSix = timestamp(shanghaiAt(manifest.startDay, 6));
  const at = () => new Date(clock).toISOString();
  failCursor = false;
  // A missed midnight tick, then a late recovery and two 24h limits staggered from the next wake.
  await tick(new Date(firstSix + 29 * minute).toISOString());
  const coverage = metricsFor(registry, state, at()).runtime;
  assert.equal(coverage.denominator, 182);
  assert.equal(coverage.counts.windows.withoutActiveTick, 3);
  assert.equal(coverage.counts.windows.recoveredWithoutWake, 3);
  assert.equal(coverage.counts.late, 3);
  for (const h of [12, 18]) await tick(shanghaiAt(manifest.startDay, h));
  const secondSix = firstSix + 24 * hour;
  clock = secondSix - 6 * hour;
  assert.equal(pilotReadiness(state, at()).preWaitMs, 0);
  await tick(at());
  clock = secondSix;
  const ready = pilotReadiness(state, at());
  assert.equal(ready.preWaitMs, 29 * minute);
  assert.equal(ready.pending.filter(item => item.onTimePossible).length, 2);
  assert.equal(metricsFor(registry, state, at()).runtime.counts.windows.intervalDeferred, 3);
  const check = structuredClone(state);
  const previous = manifest.occurrences.filter(item => item.dueAt === shanghaiAt(manifest.startDay, 6));
  const shift = (ms: number) => previous.forEach(item => {
    check.pilot!.slots[item.id].completion!.at = new Date(firstSix + ms).toISOString();
  });
  shift(31 * minute);
  assert.equal(pilotReadiness(check, at()).preWaitMs, 0);
  shift(30 * minute);
  assert.equal(pilotReadiness(check, at()).preWaitMs, 30 * minute);
  check.pilot!.slots[previous[0].id].completion!.at = previous[0].dueAt;
  assert.equal(pilotReadiness(check, at()).preWaitMs, 0, "immediate work wins");
  shift(3 * hour);
  clock = secondSix + 3 * hour - minute;
  assert.equal(pilotReadiness(check, at()).preWaitMs, 0, "no wait across a report");
  shift(6 * hour);
  clock = secondSix + 6 * hour - minute;
  assert.equal(pilotReadiness(check, at()).preWaitMs, 0, "no wait past a deadline");
  clock = secondSix;
  const drift = { ...environment, runtimeFingerprint: "drift" };
  assert.equal(await beforePilotTick(registry, state, drift, options), undefined);
  const wait = await beforePilotTick(registry, state, environment, options);
  assert.equal(wait?.preWaitMs, 29 * minute);
  assert.equal(clock, secondSix + 29 * minute);
  const stopped = structuredClone(state);
  stopPilot(stopped, at());
  assert.equal((await pilotTick(registry, stopped, environment, transports, { ...options, wait })).transportCalls, 0);
  assert.equal((await pilotTick(registry, structuredClone(state), drift, transports, { ...options, wait })).activity, "paused");
  const count = pilot.ticks.length;
  const recovered = await pilotTick(registry, state, environment, transports, { ...options, wait });
  assert.equal(recovered.attempted.length, 5);
  assert.ok(ready.pending.filter(item => item.onTimePossible).every(item => pilot.slots[item.slotId].completion?.onTime));
  const duplicate = await pilotTick(registry, state, environment, transports, { ...options, wait });
  assert.equal(duplicate.transportCalls, 0);
  assert.ok(duplicate.skippedReason);
  assert.equal(pilot.ticks.length, count + 1);

  const google = registry.sources.find(source => source.url === "https://docs.cloud.google.com/gemini/platform/models/gemini/decision")!;
  const redirected = { ...page(""), status: 302, location: google.url + "?opaque=sentinel" };
  const requests: string[] = [];
  const retry: Transport = async url => {
    requests.push(url);
    return requests.length === 1 ? redirected : page(generic);
  };
  assert.equal((await collectFactPage(registry, google, retry, options.delay)).status, 200);
  assert.deepEqual(requests, [google.url, google.url]);
  for (const [response, expected] of [[redirected, 2], [{ ...redirected, retryAfter: "7200" }, 1],
    [{ ...redirected, location: "https://example.test/other" }, 1], [{ ...redirected, location: google.url + "/other?q=1" }, 1]] as const) {
    requests.length = 0;
    await assert.rejects(collectFactPage(registry, google, async url => { requests.push(url); return response; }, options.delay),
      (error: DiscoveryFailure) => error.blocked && !error.message.includes("sentinel"));
    assert.deepEqual(requests, Array(expected).fill(google.url));
  }
  const current = manifest.sources.find(item => item.url === "https://help.aliyun.com/en/model-studio/qwen4-max")!;
  const preview = manifest.sources.find(item => item.url === current.url + "-preview")!;
  const old = manifest.occurrences.find(item => item.sourceId === preview.id)!;
  const moved = emptyState();
  const movePilot = initializePilot(registry, moved, environment, initAt, "simulation");
  const calls: string[] = [];
  const moveTransport: Transport = async (url, source) => {
    if (source.id === preview.id || source.id === current.id) calls.push(url);
    return source.id === preview.id ? { ...page(""), status: 301, location: current.url } : transport(url, source);
  };
  clock = timestamp(old.dueAt);
  const moveTick = () => pilotTick(registry, moved, environment, { discovery: moveTransport, facts: moveTransport }, options);
  await moveTick();
  clock += hour;
  await moveTick();
  const original = movePilot.slots[old.id];
  assert.equal(original.completion, null);
  assert.equal(original.attempts.length, 1);
  assert.equal(original.attempts[0].status, "blocked");
  assert.deepEqual(original.attempts[0].errors, [movedDocument + current.id]);
  assert.equal(pilotReadiness(moved, at()).pending.find(item => item.slotId === old.id)?.legalAt, null);
  const windows = metricsFor(registry, moved, old.deadlineAt).runtime.counts.windows;
  assert.equal(windows.blocked, 1);
  assert.ok(!windows.gapSlotIds.includes(old.id));
  assert.equal(calls.filter(url => url === preview.url).length, 1);
  const destinationDue = manifest.occurrences.some(item => item.sourceId === current.id && timestamp(item.dueAt) <= clock);
  assert.equal(calls.filter(url => url === current.url).length, Number(destinationDue));
  await checkTimedRetry();
  console.log(JSON.stringify({ result: "PASS", planned: coverage.denominator, windows: coverage.counts.windows,
    waitedMs: wait?.preWaitMs, duplicateRequests: duplicate.transportCalls, oldDocument: original.attempts[0].status,
    blockedInWindow: windows.blocked }));
}

async function main() {
  if (process.argv.includes("--reliability-only")) return reliabilityOnly();
  assert.equal((await tick(initAt)).transportCalls, 0);
  const first = await tick(manifest.startAt);
  assert.equal(first.sharedResponses, 1);
  assert.equal(reads.filter(read => read.sourceId === shared.id).length, 1);
  assert.ok(pilot.slots[slot(shared.id, 0).id].completion);
  const failed = pilot.slots[slot(hf.id, 0).id];
  assert.equal(failed.completion, null);
  assert.equal(failed.attempts[0].status, "failed");
  assert.ok(failed.attempts[0].networkSuccessAt);
  assert.ok(failed.attempts[0].transportCalls > 1);
  const immediate = await pilotTick(registry, state, environment, transports, options);
  assert.equal(immediate.transportCalls, 0);
  failCursor = false;
  const six = shanghaiAt(manifest.startDay, 6);
  await tick(six);
  const recovered = pilot.slots[slot(hf.id, 0).id];
  assert.ok(recovered.completion && !recovered.completion.onTime && recovered.missedAt);
  assert.equal(failed.attempts.length, 2);
  assert.equal(Object.values(state.sources).flatMap(source => source.queue).filter(event => event.kind === "added").length, 0);
  for (const h of [9, 12, 18]) await tick(shanghaiAt(manifest.startDay, h));
  // Skip day one completely. Only latest due slot can recover the discovery scopes on day two.
  for (let offset = 2; offset < 14; offset++) {
    for (const h of [0, 6, 9, 12, 18]) await tick(shanghaiAt(dateShift(manifest.startDay, offset), h));
  }
  assert.ok(pilot.slots[slot(hf.id, 1).id].missedAt);
  assert.equal(pilot.slots[slot(hf.id, 1).id].completion, null);
  assert.ok(pilot.slots[slot(hf.id, 2).id].completion);
  const before = reads.length;
  await tick(manifest.endAt);
  assert.equal(reads.length, before);
  await tick(manifest.finalReportAt);
  assert.equal(reads.length, before);
  assert.equal(pilot.reports.length, 14);
  assert.equal(new Set(pilot.reports.map(report => report.date)).size, 14);
  assert.ok(pilot.reports.some(report => report.delayMs > 0));
  assert.ok(pilot.finalReport);
  const initialMetrics = metricsFor(registry, state, manifest.finalReportAt);
  assert.equal(initialMetrics.runtime.denominator, 182);
  assert.equal(initialMetrics.discovery.status, "PARTIAL");
  assert.equal(initialMetrics.identity.status, "PARTIAL");
  assert.equal(initialMetrics.fieldRecall.status, "PARTIAL");
  assert.equal(initialMetrics.evidence.status, "PARTIAL");
  assert.equal(initialMetrics.reviewMinutes.missingDays, 14);
  assert.ok(initialMetrics.runtime.counts.missedDeadlines > 0);
  assert.ok(initialMetrics.runtime.counts.on_time < 182);
  const modelEvent = Object.values(state.sources).flatMap(source => source.queue).find(event => event.kind === "added" && event.after?.identifier === "Qwen/PilotNew")!;
  assert.ok(modelEvent);
  const base = { actor: "independent-reviewer", reason: "Synthetic evidence fixture" };
  const modelEvidence = { sourceId: hf.id, locator: "Fixture reference", excerpt: "Synthetic observed model" };
  recordPilot(registry, state, { ...base, id: "model-1", kind: "model_truth", identityKey: "fixture/model", identifier: "Qwen/PilotNew",
    occurredAt: modelEvent.firstSeen, verdict: "confirmed_new", matchedEventId: modelEvent.id, evidence: modelEvidence }, manifest.finalReportAt);
  const fieldEvent = state.facts!.events.find(event => event.kind === "changed" && event.after?.field === "capability.context")!;
  assert.ok(fieldEvent, "typed DeepSeek context change");
  const evidence = { sourceId: fieldEvent.sourceIds[0], locator: "Fixture exact context row", excerpt: "Context changed in synthetic reference" };
  recordPilot(registry, state, { ...base, id: "field-1", kind: "field_truth", changeKey: "synthetic/context", fieldKey: fieldEvent.after!.key,
    occurredAt: fieldEvent.observedAt, verdict: "confirmed", category: "other", major: true, matchedEventId: fieldEvent.id, evidence }, manifest.finalReportAt);
  recordPilot(registry, state, { ...base, id: "field-review-1", kind: "field_review", eventId: fieldEvent.id, reviewedAt: fieldEvent.observedAt,
    verdict: "correct", evidence }, manifest.finalReportAt);
  recordPilot(registry, state, { ...base, id: "major-review-1", kind: "major_review", truthId: "field-1", reviewedAt: fieldEvent.observedAt,
    verdict: "verified", evidence }, manifest.finalReportAt);
  for (let offset = 0; offset < 14; offset++) {
    const date = dateShift(manifest.startDay, offset);
    recordPilot(registry, state, { ...base, id: `minutes-${offset}`, kind: "minutes", date, role: "operator", minutes: 10 }, manifest.finalReportAt);
  }
  recordPilot(registry, state, { ...base, id: "qa-minutes", kind: "minutes", date: manifest.startDay, role: "qa", minutes: 80 }, manifest.finalReportAt);
  // Critical metrics rely on the immutable observed transition, including when reading older records.
  const active = state.facts!.events.find(event => event.kind === "changed" && event.after?.field === "lifecycle.state" &&
    event.before?.value.state === "known" && event.before.value.value === "deprecated" &&
    event.after.value.state === "known" && event.after.value.value === "active")!;
  const retired = state.facts!.events.find(event => event.kind === "changed" && event.after?.field === "lifecycle.state" &&
    event.after.value.state === "known" && event.after.value.value === "retired")!;
  const retirementDate = state.facts!.events.find(event => event.kind === "changed" && event.after?.field === "lifecycle.retirement" &&
    event.after.value.state === "known" && event.after.value.value === "2027-01-23")!;
  const routed = state.facts!.events.find(event => event.kind === "changed" && event.after?.field === "route.target_version" &&
    event.after.value.state === "known" && event.after.value.value === "DeepSeek-Pilot-Next")!;
  assert.ok(active && retired && retirementDate && routed, "Exact typed retirement and reroute fixtures");
  const checked = structuredClone(state);
  for (const source of manifest.sources.filter(source => source.purposes.includes("facts"))) {
    recordPilot(registry, checked, { ...base, id: `field-coverage-${source.id}`, kind: "coverage", scope: "field", sourceId: source.id,
      from: manifest.startAt, to: manifest.endAt, verdict: "complete", locator: "Fixture reference checklist", excerpt: "Synthetic full interval" }, manifest.finalReportAt);
  }
  const criticalTruth = (event: typeof active, category: "retirement" | "forced_routing", id: string): PilotRecordInput & { kind: "field_truth" } => ({
    ...base, id, kind: "field_truth", changeKey: `synthetic/${id}`, fieldKey: event.after!.key,
    occurredAt: event.observedAt, verdict: "confirmed", category, major: true, matchedEventId: event.id,
    evidence: { sourceId: event.sourceIds[0], locator: "Fixture scoped row", excerpt: "Independent synthetic reference" },
  });
  const bad = criticalTruth(active, "retirement", "wrong-retirement");
  const count = checked.pilot!.records.length;
  assert.throws(() => recordPilot(registry, checked, bad, manifest.finalReportAt), /specified category/);
  assert.equal(checked.pilot!.records.length, count);
  assert.equal(metricsFor(registry, checked, manifest.finalReportAt).critical.status, "PARTIAL");
  const legacy = structuredClone(checked);
  legacy.pilot!.records.push({ ...bad, recordedAt: manifest.finalReportAt, mode: "simulation" });
  const legacyMetrics = metricsFor(registry, legacy, manifest.finalReportAt);
  assert.equal(legacyMetrics.critical.status, "FAIL");
  assert.equal(legacyMetrics.critical.numerator, 1);
  assert.equal(legacyMetrics.critical.denominator, 1);
  assert.equal(legacyMetrics.fieldRecall.numerator, 1);
  assert.equal(legacyMetrics.fieldRecall.denominator, 2);
  const sameTarget = structuredClone(checked);
  const same = sameTarget.facts!.events.find(item => item.id === routed.id)!;
  same.before = structuredClone(same.after);
  assert.throws(() => recordPilot(registry, sameTarget, criticalTruth(same, "forced_routing", "same-target"), manifest.finalReportAt), /specified category/);
  for (const [event, category, id] of [[retired, "retirement", "true-retirement"], [retirementDate, "retirement", "announced-date"],
    [routed, "forced_routing", "actual-reroute"]] as const) {
    recordPilot(registry, checked, criticalTruth(event, category, id), manifest.finalReportAt);
  }
  const checkedMetrics = metricsFor(registry, checked, manifest.finalReportAt);
  assert.equal(checkedMetrics.critical.status, "PASS");
  assert.equal(checkedMetrics.critical.numerator, 0);
  assert.equal(checkedMetrics.critical.denominator, 3);
  const missed = structuredClone(checked);
  recordPilot(registry, missed, { ...bad, id: "missed-retirement", changeKey: "synthetic/missed-retirement", matchedEventId: null }, manifest.finalReportAt);
  assert.equal(metricsFor(registry, missed, manifest.finalReportAt).critical.status, "FAIL");
  assert.equal(metricsFor(registry, missed, manifest.finalReportAt).critical.numerator, 1);
  assert.ok(missed.pilot!.pausedAt);
  const metrics = metricsFor(registry, state, manifest.finalReportAt);
  assert.equal(metrics.discovery.numerator, 1);
  assert.equal(metrics.discovery.denominator, 1);
  assert.equal(metrics.discovery.status, "PARTIAL");
  assert.equal(metrics.fieldRecall.numerator, 1);
  assert.equal(metrics.fieldPrecision.numerator, 1);
  assert.equal(metrics.fieldPrecision.status, "PARTIAL");
  assert.equal(metrics.reviewMinutes.average, 10);
  assert.equal(metrics.reviewMinutes.qaMinutes, 80);
  assert.equal(metrics.reviewMinutes.status, "PASS");
  assert.equal(metrics.firstReview.status, "PARTIAL");
  await tick(manifest.maturityEndAt);
  assert.equal(reads.length, before);
  assert.equal(pilot.maturityReport?.metrics.firstReview.status, "PASS");
  assert.throws(() => recordPilot(registry, state, { ...base, id: "late-record", kind: "minutes", date: manifest.startDay, role: "qa", minutes: 1 }, manifest.maturityEndAt), /closed/);
  await checkTimedRetry();
  const separate = emptyState();
  initializePilot(registry, separate, environment, initAt, "simulation");
  const stopped = await pilotTick(registry, separate, { ...environment, runtimeFingerprint: "drift" }, transports, options);
  assert.equal(stopped.activity, "paused");
  assert.equal(stopped.transportCalls, 0);
  const stoppedState = emptyState();
  initializePilot(registry, stoppedState, environment, initAt, "simulation");
  stopPilot(stoppedState, manifest.startAt, "Test stop");
  assert.equal((await pilotTick(registry, stoppedState, environment, transports, options)).transportCalls, 0);
  const dir = mkdtempSync(join(tmpdir(), "pairvu-o6-fixture-"));
  try {
    await withDiscoveryState(dir, async current => { initializePilot(registry, current, environment, initAt, "simulation"); });
    assert.equal(loadState(dir).pilot?.manifest.id, manifest.id);
    mkdirSync(join(dir, "lock"));
    await assert.rejects(() => withDiscoveryState(dir, async () => {}), /locked/);
    assert.equal(loadState(dir).pilot?.manifest.id, manifest.id);
    rmdirSync(join(dir, "lock"));
    const direct = spawnSync("./node_modules/.bin/tsx", ["scripts/model-operations.ts", "discover", "--state-dir", dir], { encoding: "utf8" });
    assert.notEqual(direct.status, 0);
    assert.match(direct.stderr, /Pilot state/);
    assert.equal(loadState(dir).runs.length, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log(JSON.stringify({ result: "PASS", planned: 182, sourceCount: 61, dailyReports: pilot.reports.length,
    runtime: initialMetrics.runtime, discovery: metrics.discovery, actualMinutes: metrics.reviewMinutes.average,
    maturityReview: pilot.maturityReport?.metrics.firstReview, fullRunSimulatedReads: initialMetrics.runtime.counts.transportCalls, totalSimulatedReads: reads.length }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
