import assert from "node:assert/strict";
import { models } from "../lib/models/catalog";
import { inventory } from "./model-source-watch";
import { buildRegistry, pilotSourceIds, readTaskKey, readTasks, requireReadAddress, type AccessScope } from "./model-operations/registry";

const registry = buildRegistry();
assert.equal(registry.developers.length, 12);
assert.equal(registry.identities.length, 31);
assert.equal(registry.reviews.filter(review => review.kind === "service").length, 31);
assert.equal(registry.reviews.filter(review => review.kind === "weights").length, 11);
assert.deepEqual(registry.sources.filter(source => source.legacyScopes.length).map(source => ({
  url: source.url, scopes: source.legacyScopes,
})), inventory());
for (const model of models) {
  const identity = registry.identities.find(identity => identity.id === model.id)!;
  assert.ok(identity.sourceIds.length);
  for (const kind of ["service", "weights"] as const) {
    if (!model.reviews[kind]) continue;
    const review = registry.reviews.find(review => review.modelId === model.id && review.kind === kind)!;
    assert.ok(identity.sourceIds.includes(review.sourceId));
    assert.deepEqual(review.source, model.reviews[kind]?.source);
    assert.equal(review.scope, model.reviews[kind]?.scope);
  }
}
assert.ok(registry.developers.every(developer => developer.discoverySourceIds.length || developer.discoveryGap));

const nvidia = registry.identities.find(identity => identity.id === "nemotron-3-5-decision")!;
const hosted = registry.hostedServices.find(service => service.channel === "DeepInfra")!;
const weights = registry.weightRepositories.find(repository => repository.organization === "nvidia")!;
assert.equal(nvidia.developer.id, "nvidia");
assert.ok(hosted.modelIds.includes(nvidia.id));
assert.equal(weights.developerId, nvidia.developer.id);
assert.ok(registry.sources.some(source => hosted.sourceIds.includes(source.id) && source.subject.kind === "hosted_service"));
assert.ok(registry.sources.some(source => weights.sourceIds.includes(source.id) && source.subject.kind === "weight_repository"));

const tasks = readTasks(registry);
const shared = tasks.filter(task => task.url === "https://developers.openai.com/api/docs/changelog");
assert.equal(shared.length, 1);
assert.equal(shared[0].affected.length, 7);
assert.equal(new Set(shared[0].affected.map(affected => affected.modelId)).size, 7);
assert.ok(shared[0].purposes.includes("fact_review") && shared[0].purposes.includes("discovery"));

const accountA: AccessScope = { authentication: "required", account: "test-account-a", region: "CN" };
const accountB: AccessScope = { ...accountA, account: "test-account-b" };
const regionB: AccessScope = { ...accountA, region: "US" };
assert.equal(new Set([accountA, accountB, regionB].map(scope => readTaskKey(shared[0].url, scope))).size, 3);
const commonSource = registry.sources.find(source => source.id === shared[0].sourceIds[0])!;
const alternateRegion = { ...commonSource, id: "fixture-region", accessScope: { ...commonSource.accessScope, region: "public-EU" } };
const scopedTasks = readTasks({ ...registry, sources: [commonSource, alternateRegion] });
assert.equal(scopedTasks.length, 2);
assert.notEqual(scopedTasks[0].key, scopedTasks[1].key);

const weightsPilot = registry.sources.find(source => source.id === pilotSourceIds.weights)!;
const deepseek = registry.sources.find(source => source.id === pilotSourceIds.release)!;
assert.equal(requireReadAddress(registry, deepseek.id, deepseek.accessScope, deepseek.url + "/"), deepseek.url);
assert.throws(() => requireReadAddress(registry, "unregistered", deepseek.accessScope, deepseek.url), /not authorized/);
assert.throws(() => requireReadAddress(registry, deepseek.id, deepseek.accessScope,
  "https://api-docs.deepseek.com/quick_start/pricing"), /outside/);
assert.throws(() => requireReadAddress(registry, deepseek.id, deepseek.accessScope,
  "https://different.example/updates"), /outside/);
assert.throws(() => requireReadAddress(registry, deepseek.id, accountA, deepseek.url), /not authorized/);
const page = weightsPilot.url + "&cursor=YXNkJTNE%3D";
const normalizedPage = new URL(page);
normalizedPage.searchParams.sort();
assert.equal(requireReadAddress(registry, weightsPilot.id, weightsPilot.accessScope, page), normalizedPage.href);
for (const target of [
  weightsPilot.url.replace("author=Qwen", "author=nvidia") + "&cursor=abc",
  weightsPilot.url.replace("limit=100", "limit=200") + "&cursor=abc",
  weightsPilot.url + "&cursor=abc&evil=x",
  weightsPilot.url + "&cursor=abc&cursor=def",
]) assert.throws(() => requireReadAddress(registry, weightsPilot.id, weightsPilot.accessScope, target));

const credential = registry.sources.find(source => source.status === "credential_required")!;
const secret = "SECRET_TEST_MARKER";
assert.throws(() => requireReadAddress(registry, credential.id, accountA, credential.url), /not authorized/);
assert.ok(!tasks.some(task => task.sourceIds.includes(credential.id)));
for (const target of [
  "https://secret:" + secret + "@api-docs.deepseek.com/updates",
  deepseek.url + "?token=" + secret,
]) {
  assert.throws(() => requireReadAddress(registry, deepseek.id, deepseek.accessScope, target),
    error => error instanceof Error && !error.message.includes(secret) && !error.stack?.includes(secret));
}
assert.ok(!JSON.stringify({registry, tasks}).includes(secret));
const manual = registry.sources.find(source => source.url === "https://z.ai/blog/glm-5")!;
assert.equal(manual.status, "manual_review");
assert.throws(() => requireReadAddress(registry, manual.id, manual.accessScope, manual.url), /not authorized/);
assert.ok(!tasks.some(task => task.sourceIds.includes(manual.id)));
assert.deepEqual(registry.sources.filter(source => source.pilot).map(source => source.id).sort(), Object.values(pilotSourceIds).sort());
console.log("PASS O1 inventory, scope deduplication, discovery, allowlist, manual/credential exclusion and redaction");
