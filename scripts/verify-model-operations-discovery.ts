import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, rmdirSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRegistry, pilotSourceIds, readTaskKey } from "./model-operations/registry";
import { collectSource, DiscoveryFailure, type PageResponse, type Transport } from "./model-operations/discovery-read";
import { discover, discoveryReport, emptyState, loadState, selectSources, stateDirectory, withDiscoveryState } from "./model-operations/discovery-state";

const registry = buildRegistry();
const source = selectSources(registry, "weights")[0];
const other = selectSources(registry, "commercial")[0];
const release = selectSources(registry, "release")[0];
const cursorUrl = source.url + "&cursor=page-two";
const link = "<" + cursorUrl + '>; rel="next"';
const scopeKey = readTaskKey(source.url, source.accessScope);
const response = (ids: string[], next: string | null = null): PageResponse => ({
  status: 200, contentType: "application/json", body: JSON.stringify(ids.map(id => ({ id: "Qwen/" + id, private: false }))),
  link: next, location: null, retryAfter: null,
});
const notFound = { ...response([]), status: 404 };
const noWait = async () => {};
const pages = (first: string[], second: string[], secondResponse?: PageResponse | DiscoveryFailure): Transport => async url => {
  if (!new URL(url).searchParams.has("cursor")) return response(first, link);
  if (secondResponse instanceof Error) throw secondResponse;
  return secondResponse ?? response(second);
};
const state = emptyState();

async function runSuite() {
  const first = await discover(registry, state, [source], pages(["A", "B"], ["C"]), { delay: noWait });
  assert.equal(first.items[0].status, "complete");
  assert.equal(first.items[0].historicalGap, 3);
  assert.equal(first.items[0].added, 0);
  assert.equal(state.sources[scopeKey].lastSuccess?.pages, 2);
  assert.equal(state.sources[scopeKey].queue.length, 3);
  const next = await discover(registry, state, [source], pages(["D", "B"], ["C", "E"]), { delay: noWait });
  assert.equal(next.items[0].added, 2);
  assert.equal(next.items[0].disappearedPending, 1);
  assert.equal(state.sources[scopeKey].queue.filter(event => event.kind === "disappeared_pending")[0].before?.identifier, "Qwen/A");
  const baseline = state.sources[scopeKey].lastSuccess;
  const pending = state.sources[scopeKey].queue;
  const replay = await discover(registry, state, [source], pages(["E", "C"], ["B", "D"]), { delay: noWait });
  assert.equal(replay.items[0].snapshotVersion, next.items[0].snapshotVersion);
  assert.equal(replay.items[0].snapshotHash, next.items[0].snapshotHash);
  assert.equal(state.sources[scopeKey].queue.length, pending.length);

  const snapshot = state.sources[scopeKey].lastSuccess;
  for (const [failure, expectedCalls] of [
    [new DiscoveryFailure("timeout", false, true), 3],
    [{ ...response([]), status: 429, retryAfter: "1" }, 3],
    [response([]), 1],
    [{ ...response([]), body: '{"unexpected":true}' }, 1],
    [notFound, 1],
  ] as const) {
    let calls = 0;
    const waits: number[] = [];
    const fixture = pages(["C", "D"], [], failure);
    const limited: Transport = async (url, entry) => {
      if (new URL(url).searchParams.has("cursor")) calls++;
      return fixture(url, entry);
    };
    const at = new Date(Date.now() + 100_000 * (state.runs.length + 1));
    const failed = await discover(registry, state, [source], limited, { now: () => at, delay: async ms => { waits.push(ms); } });
    assert.equal(failed.items[0].status, "failed");
    assert.equal(calls, expectedCalls);
    assert.deepEqual(state.sources[scopeKey].lastSuccess, snapshot);
    assert.equal(failed.items[0].retainedSnapshot?.hash, snapshot?.hash);
    assert.deepEqual(state.sources[scopeKey].queue, pending);
    if (!(failure instanceof Error) && failure.status === 429) assert.ok(waits.every(wait => wait >= 1000));
  }
  assert.ok(baseline);
  const recovered = await discover(registry, state, [source], pages(["C", "D"], ["B", "E", "F"]), {
    delay: noWait, now: () => new Date(Date.now() + 10_000_000),
  });
  assert.equal(recovered.items[0].added, 1);
  assert.equal(recovered.items[0].disappearedPending, 0);
  assert.equal(state.sources[scopeKey].queue.length, pending.length + 1);

  const changed: Transport = async url => new URL(url).searchParams.has("cursor")
    ? response(["B", "E", "F"])
    : { ...response(["C", "D"], link), body: JSON.stringify([{ id: "Qwen/C", pipeline_tag: "text-generation" }, { id: "Qwen/D" }]) };
  const modified = await discover(registry, state, [source], changed, { delay: noWait });
  assert.equal(modified.items[0].changed, 1);
  assert.equal(modified.items[0].added, 0);

  const before = state.sources[scopeKey].lastSuccess;
  const rejectedTargets = ["https://unknown.example/api/models?author=Qwen&limit=100&cursor=x",
    "https://huggingface.co/api/models?author=nvidia&limit=100&cursor=x",
    source.url + "&cursor=secret&token=SECRET_FIXTURE_MARKER", source.url];
  for (const target of rejectedTargets) {
    const calls: string[] = [];
    const invalid: Transport = async url => {
      calls.push(url);
      return response(["A"], "<" + target + '>; rel="next"');
    };
    const rejected = await discover(registry, state, [source], invalid, { delay: noWait });
    assert.equal(rejected.items[0].status, "blocked");
    assert.equal(calls.length, 1);
    assert.deepEqual(state.sources[scopeKey].lastSuccess, before);
    assert.ok(!JSON.stringify(state).includes("SECRET_FIXTURE_MARKER"));
  }
  let redirected = 0;
  await assert.rejects(() => collectSource(registry, source, async () => {
    redirected++;
    return { ...response([]), status: 302, location: "https://huggingface.co/other" };
  }, noWait), /address_outside_pilot_scope/);
  assert.equal(redirected, 1);
  let largeWaitCalls = 0;
  const throttled = await discover(registry, state, [source], async () => {
    largeWaitCalls++;
    return { ...response([]), status: 429, retryAfter: "120" };
  }, { delay: noWait });
  assert.equal(throttled.items[0].status, "blocked");
  assert.equal(largeWaitCalls, 1);
  assert.ok(state.sources[scopeKey].retryNotBefore);
  const waiting = await discover(registry, state, [source], async () => {
    throw new Error("must not request");
  }, { delay: noWait });
  assert.equal(waiting.items[0].status, "not_due");
  assert.throws(() => selectSources(registry, "https://unknown.example"), /not approved/);
  const nonpilot = registry.sources.find(entry => entry.status === "credential_required")!;
  await assert.rejects(() => collectSource(registry, nonpilot, async () => {
    throw new Error("must not request");
  }, noWait), /source_not_in_pilot/);

  const catalog = await collectSource(registry, other, async () => ({
    ...response([]), body: JSON.stringify({ data: [{ id: "unknown-company/Model-1", context_length: 128000, links: { malicious: "https://unknown.example" } },
      { id: "~openai/gpt-latest", canonical_slug: "~openai/gpt-latest" }] }),
  }), noWait);
  assert.equal(catalog.entries.find(entry => entry.identifier === "unknown-company/Model-1")?.developerHint, null);
  const alias = catalog.entries.find(entry => entry.identifier === "~openai/gpt-latest");
  assert.equal(alias?.metadata.routingAlias, true);
  assert.equal(alias?.developerHint, "openai");
  assert.ok(!JSON.stringify(catalog).includes("unknown.example"));
  const catalogRun = await discover(registry, state, [other], async () => ({
    ...response([]), body: JSON.stringify({ data: [{ id: "unknown-company/Model-1" }] }),
  }), { delay: noWait });
  assert.equal(catalogRun.items[0].historicalGap, 1);
  assert.deepEqual(discoveryReport(registry, state).newProviderSuggestions.map(suggestion => suggestion.providerLabel), ["unknown-company"]);
  assert.ok(!registry.sources.some(entry => entry.subject.name === "unknown-company"));
  const document = await collectSource(registry, release, async () => ({
    ...response([]), contentType: "text/html", body: '<article><h1>Change Log</h1><h2>Date: 2026-12-01</h2><h3 id="new-model">DeepSeek New Model</h3><p>Release description</p></article>',
  }), noWait);
  assert.equal(document.entries.length, 1);
  assert.equal(document.entries[0].evidence.excerpt, "DeepSeek New Model");
  assert.ok(!JSON.stringify(document).includes("Release description"));

  const dir = mkdtempSync(join(tmpdir(), "pairvu-o2-fixture-"));
  try {
    assert.equal(stateDirectory(dir, true), realpathSync(dir));
    await withDiscoveryState(dir, async current => {
      await discover(registry, current, [source], pages(["A"], ["B"]), { delay: noWait });
    });
    const saved = loadState(dir);
    assert.equal(saved.runs.length, 1);
    assert.equal(saved.sources[scopeKey].queue.length, 2);
    mkdirSync(join(dir, "lock"));
    try {
      await assert.rejects(() => withDiscoveryState(dir, async () => {}), /locked/);
      assert.deepEqual(loadState(dir), saved);
    } finally { rmdirSync(join(dir, "lock")); }
    assert.ok(Object.values(pilotSourceIds).includes(source.id));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log("PASS O2 two-page changes, replay, failure preservation, retry/defer, recovery, isolation, source/redirect/pagination limits and local state locking");
}

runSuite().catch(error => { console.error(error); process.exitCode = 1; });
