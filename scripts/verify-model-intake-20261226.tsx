import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { ReactNode } from "react";
import HomePage from "../app/page";
import DirectoryPage from "../app/models/page";
import ProfilePage from "../app/models/[slug]/page";
import PricingPage from "../app/llm-pricing/page";
import ComparePage, { generateMetadata } from "../app/compare/page";
import sitemap from "../app/sitemap";
import { filterDirectory, type DirectoryRow } from "../components/ModelDirectory";
import { selectionFor } from "../components/PairSelector";
import { models, modelMap, comparisons, fxSnapshot, formatTokens, priceText, cursorBench, browseComp, bestOpen, bestChinese } from "../lib/models/catalog";
import { channelText } from "../lib/models/identity";
import { kimiSources, hySources, searchSources, kimiAnnouncement, flashTaskGuidance } from "../lib/models/december-flash-intake";
import { taskRecord, assessTask, tasks, type Task } from "../lib/models/task-choices";
import { workloadRecord, estimateWorkload, workloadUnavailableReason } from "../lib/models/workload-billing";
import { calculateTextCost } from "../lib/models/text-billing";
import { inventory } from "./model-source-watch";

const baseline = "76915be18f6aab7013a4538e1fe92b8bc9ac4e5b";
const newSlugs = ["kimi-k3-2-flash", "hy4-1-flash"];
const checked = "2026-12-26";
const dir = mkdtempSync(join(tmpdir(), "pairvu-flash-intake-baseline-"));
const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const render = (page: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}>{page}</AppRouterContext.Provider>);
const text = (markup: string) => markup.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const profile = (slug: string) => ProfilePage({ params: Promise.resolve({ slug }) });
const amount = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-10, `${a} vs ${b}`);
const field = { provider: "", weights: "", context: "", price: "" };
function rows(): DirectoryRow[] {
  return models.map(m => {
    const quote = m.pricing[0];
    return { slug: m.slug, name: m.name, modelId: m.modelId, nativeApiId: m.nativeApiId, aliases: m.aliases,
      provider: m.developer.name, family: m.family.name, snapshot: m.version.snapshot, channels: channelText(m),
      open: m.openWeights, context: m.contextTokens, contextLabel: m.nominalContext ?? formatTokens(m.contextTokens), weightLabel: m.nativeWeightId || m.nativeApiId ? m.licenseAndWeights : undefined,
      price: m.inputQuote === undefined ? null : quote.currency === "CNY" ? m.inputQuote / fxSnapshot.cnyPerUsd : m.inputQuote,
      priceLabel: priceText(quote), priceNote: quote.note ?? "", priceDate: quote.accessedAt, priceSource: quote.source.url,
      lifecycle: m.status, status: m.availabilityStatus ?? "", statusSource: m.statusSource.url, statusDate: m.statusSource.accessed };
  });
}

async function main() {
  const archive = execFileSync("git", ["archive", baseline, "lib/models", "scripts/model-source-watch.ts"], { maxBuffer: 8 * 1024 * 1024 });
  execFileSync("tar", ["-x", "-C", dir], { input: archive });
  const old = await import(pathToFileURL(join(dir, "lib/models/catalog.ts")).href) as typeof import("../lib/models/catalog");
  const oldIdentity = await import(pathToFileURL(join(dir, "lib/models/identity.ts")).href) as typeof import("../lib/models/identity");
  const oldTask = await import(pathToFileURL(join(dir, "lib/models/task-choices.ts")).href) as typeof import("../lib/models/task-choices");
  const oldBilling = await import(pathToFileURL(join(dir, "lib/models/workload-billing.ts")).href) as typeof import("../lib/models/workload-billing");
  const oldText = await import(pathToFileURL(join(dir, "lib/models/text-billing.ts")).href) as typeof import("../lib/models/text-billing");
  const oldInventory = await import(pathToFileURL(join(dir, "scripts/model-source-watch.ts")).href) as typeof import("./model-source-watch");
  const existing = models.filter(m => !newSlugs.includes(m.id));
  assert.equal(old.models.length, 36);
  assert.equal(models.length, 38);
  assert.deepEqual(existing, old.models);
  assert.deepEqual(comparisons, old.comparisons);
  assert.deepEqual(cursorBench, old.cursorBench);
  assert.deepEqual(browseComp, old.browseComp);
  assert.deepEqual(bestOpen, old.bestOpen);
  assert.deepEqual(bestChinese, old.bestChinese);
  assert.deepEqual(existing.map(workloadRecord), old.models.map(oldBilling.workloadRecord));
  for (const m of existing) {
    const current = taskRecord(m);
    const previous = oldTask.taskRecord(old.modelMap.get(m.id)!);
    if (m.developer.id === "deepseek") {
      assert.deepEqual(current.sources, [...previous.sources, ...Object.values(searchSources)]);
      current.sources = previous.sources;
    }
    assert.deepEqual(current, previous);
  }
  for (const m of existing) {
    const previous = old.modelMap.get(m.id)!;
    assert.equal(channelText(m), oldIdentity.channelText(previous), m.id);
    assert.deepEqual(m.pricing.map(priceText), previous.pricing.map(old.priceText), m.id);
  }
  const fixed = ["/", "/models", "/compare", "/compare/chatgpt-vs-claude-vs-gemini", "/llm-pricing", "/best/chinese-models", "/best/open-source-models", "/benchmarks", "/benchmarks/cursorbench", "/benchmarks/browsecomp", "/leaderboard", "/privacy", "/legacy"];
  const oldUrls = [...fixed, ...old.publishedModelSlugs.map(slug => `/models/${slug}`), ...old.comparisons.map(c => `/compare/${c.slug}`)];
  const routes = sitemap();
  const urls = routes.map(route => new URL(route.url).pathname);
  assert.equal(oldUrls.length, 78);
  assert.equal(urls.length, 80);
  assert.equal(new Set(urls).size, 80);
  assert.ok(oldUrls.every(path => urls.includes(path)));
  assert.deepEqual(urls.filter(path => !oldUrls.includes(path)).sort(), newSlugs.map(slug => `/models/${slug}`).sort());
  assert.ok(!models.some(m => /helium|lyria-4|juice-1|nex-ic/i.test(m.id)));
  const affected = new Set(["/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/deepseek-v3-2", "/models/deepseek-v4-1-flash", ...newSlugs.map(slug => `/models/${slug}`)]);
  assert.deepEqual(routes.filter(route => new Date(route.lastModified!).toISOString().slice(0, 10) === checked).map(route => new URL(route.url).pathname).sort(), [...affected].sort());

  const kimi = modelMap.get(newSlugs[0])!;
  const hy = modelMap.get(newSlugs[1])!;
  assert.equal(kimi.nativeApiId, "kimi-k3.2-flash");
  assert.equal(kimi.requestId, "moonshotai/kimi-k3.2-flash");
  assert.equal(kimi.developer.id, "moonshot-ai");
  assert.equal(kimi.releaseDate, "2026-12-25");
  assert.equal(kimi.openWeights, null);
  assert.equal(kimi.reviews.weights, undefined);
  assert.equal(kimi.pricing[1].currency, "CNY");
  assert.equal(kimi.pricing[1].inputPerMillion, undefined);
  assert.equal(kimi.pricing[1].outputPerMillion, undefined);
  assert.deepEqual([kimiAnnouncement.input, kimiAnnouncement.cachedInput, kimiAnnouncement.output, kimiAnnouncement.write5m, kimiAnnouncement.write1h], [2, .04, 8, 2, 4]);
  assert.equal(hy.nativeWeightId, "tencent/Hy4.1-flash");
  assert.equal(hy.requestId, "tencent/hy4.1-flash");
  assert.equal(hy.developer.id, "tencent");
  assert.equal(hy.releaseDate, "2026-12-24");
  assert.equal(hy.openWeights, true);
  assert.equal(hy.reviews.weights?.source.url, hySources.weights.url);
  assert.equal(hy.pricing[3].unit, "Infrastructure");
  assert.equal(hy.pricing[3].inputPerMillion, undefined);
  assert.deepEqual(hy.pricing[0].hostedLimits, { contextTokens: 1_048_576, maxOutputTokens: 65_536 });
  const rates = (id: string) => modelMap.get(id)!.pricing.filter(q => q.inputPerMillion !== undefined).map(q => {
    assert.equal(q.channel, "OpenRouter");
    assert.equal(q.currency, "USD");
    assert.equal(q.accessedAt, checked);
    assert.equal(q.endsBefore, undefined);
    return [q.inputPerMillion, q.cachedInputPerMillion, q.outputPerMillion];
  });
  assert.deepEqual(rates(kimi.id), [[.30, .006, 1.20]]);
  assert.deepEqual(rates(hy.id), [[.07, .003, .281], [.035, .0015, .1405], [.056, .0024, .2248]]);
  assert.equal(hy.inputQuote, .07);
  assert.equal(kimi.inputQuote, .30);
  for (const m of [kimi, hy]) {
    assert.equal(m.contextTokens, 1_048_576);
    assert.equal(m.routeChannel, "OpenRouter");
    assert.ok(m.sources.every(source => source.accessed === checked));
  }
  const registered = inventory();
  const scopeFor = (url: string, scope: string) => assert.ok(registered.find(item => item.url === url.split("#")[0].replace(/\/$/, ""))?.scopes.includes(scope), scope);
  for (const { url, scopes } of oldInventory.inventory()) for (const scope of scopes) scopeFor(url, scope);
  scopeFor(kimiSources.launch.url, "kimi-k3-2-flash · Moonshot AI release");
  scopeFor(kimiSources.hosted.url, "kimi-k3-2-flash · OpenRouter");
  scopeFor(kimiSources.pricing.url, "kimi-k3-2-flash · Kimi API");
  scopeFor(hySources.launch.url, "hy4-1-flash · Tencent release");
  scopeFor(hySources.weights.url, "hy4-1-flash · Weights");
  for (const scope of ["OpenRouter", "OpenRouter · Tencent Cloud route", "OpenRouter · DeepInfra route"]) scopeFor(hySources.hosted.url, "hy4-1-flash · " + scope);
  for (const id of ["deepseek-v3-2", "deepseek-v4-1-flash"]) {
    for (const source of Object.values(searchSources)) scopeFor(source.url, id + " · Standalone Search API");
  }
  const directoryRows = rows();
  const filtered = filterDirectory(directoryRows, { ...field, context: "large", price: "low" }, "price-asc");
  for (const id of newSlugs) assert.ok(filtered.some(row => row.slug === id));
  assert.ok(!filtered.some(row => row.slug === "gpt-live-1-2"));
  assert.equal(filterDirectory(directoryRows, { ...field, query: "kimi-k3.2-flash" }, "name")[0].slug, kimi.id);
  assert.deepEqual(filterDirectory(directoryRows, { ...field, weights: "open", provider: "Tencent" }, "name").map(row => row.slug), [hy.id]);
  assert.ok(!filterDirectory(directoryRows, { ...field, weights: "open" }, "name").some(row => row.slug === kimi.id));
  const selection = { models: newSlugs.join(",") };
  assert.deepEqual(selectionFor(selection).ids, newSlugs);
  assert.equal(selectionFor(selection).error, undefined);
  const metadata = await generateMetadata({ searchParams: Promise.resolve(selection) });
  assert.deepEqual(metadata.robots, { index: false, follow: true });
  assert.equal(metadata.alternates?.canonical, "/compare");
  const baseMetadata = await generateMetadata({ searchParams: Promise.resolve({}) });
  assert.deepEqual(baseMetadata.robots, { index: true, follow: true });

  const records = models.map(taskRecord);
  for (const task of Object.keys(tasks) as Task[]) {
    const constraints = { current: "", minimum: 0, ceiling: null, weights: false };

    const result = assessTask(records, task, constraints, newSlugs, checked);
    for (const slug of newSlugs) {
      const finding = result.results.find(item => item.model.id === slug)!;
      assert.ok(["Verify first", "Excluded"].includes(finding.outcome));
      assert.ok(finding.reason.includes(flashTaskGuidance[slug][task]));
      assert.ok(!result.eligible.includes(slug));
    }
  }
  const usage = { requests: 10, uncachedInput: 400_000, cacheRead: 0, cacheWrite30m: 0, cacheWrite12h: 0, output: 10_000 };
  for (const id of newSlugs) {
    const record = workloadRecord(modelMap.get(id)!);
    assert.ok(workloadUnavailableReason(record, checked));
    assert.equal(estimateWorkload(record, usage, "Standard", "", checked).available, false);
  }
  assert.equal(estimateWorkload(workloadRecord(modelMap.get("gpt-live-1-2")!), usage, "Standard", "", checked).available, false);
  const astra = estimateWorkload(workloadRecord(modelMap.get("gpt-6-3-astra")!), usage, "Standard", "", checked);
  assert.deepEqual(astra, oldBilling.estimateWorkload(oldBilling.workloadRecord(old.modelMap.get("gpt-6-3-astra")!), usage, "Standard", "", checked));
  assert.ok(astra.available); amount(astra.perRequest, 7); amount(astra.monthly, 70);
  assert.deepEqual(calculateTextCost(usage, "Standard"), oldText.calculateTextCost(usage, "Standard"));
  const deepseek = modelMap.get("deepseek-v4-1-flash")!;
  for (const period of ["Peak", "Off-peak"] as const) {
    const actual = estimateWorkload(workloadRecord(deepseek), usage, "Standard", period, checked);
    assert.ok(actual.available);
    assert.deepEqual(actual, oldBilling.estimateWorkload(oldBilling.workloadRecord(old.modelMap.get(deepseek.id)!), usage, "Standard", period, checked));
  }
  for (const task of ["extraction", "agents"] as const) assert.match(tasks[task].options["deepseek-v4-1-flash"], /0.75 per 1,000 successful/);
  const legacyLive = modelMap.get("gpt-live-1-2")!;
  assert.deepEqual(legacyLive.pricing[0].durationRates, { activeAudio: .05, activeAudioVideo: .07, standby: .02 });
  assert.equal(legacyLive.modality, "Text and audio input and output; video input only");
  const muse = modelMap.get("muse-glimmer-1-5")!;
  assert.deepEqual([muse.pricing[0].inputPerMillion, muse.pricing[0].cachedInputPerMillion, muse.pricing[0].outputPerMillion], [.30, .04, 1.20]);

  const renderings = new Map<string, string>([
    ["home", render(HomePage())], ["directory", render(DirectoryPage())],
    ["kimi", render(await profile(kimi.id))], ["hy", render(await profile(hy.id))],
    ["deepseek", render(await profile(deepseek.id))], ["legacy", render(await profile("deepseek-v3-2"))],
    ["pricing", render(PricingPage())], ["compare", render(await ComparePage({ searchParams: Promise.resolve({}) }))],
    ["dynamic", render(await ComparePage({ searchParams: Promise.resolve(selection) }))],
  ]);
  for (const key of ["home", "directory", "pricing"]) for (const slug of newSlugs) assert.ok(renderings.get(key)!.includes(`/models/${slug}`));
  for (const slug of newSlugs) assert.ok(renderings.get("compare")!.includes(`value="${slug}"`));
  const includes = (key: string, phrases: string[]) => {
    const body = text(renderings.get(key)!);
    for (const phrase of phrases) assert.ok(body.toLowerCase().includes(phrase.toLowerCase()), key + " · " + phrase);
  };
  includes("kimi", ["Kimi Work", "Kimi Code", "Kimi.com", "staged access", "base64", "reasoning is enabled by default", "one-hour cache tier is unavailable", "CNY per million tokens", "0.04 cache hit", "five-minute cache writes", "one-hour cache writes", "future prices", "0.006 cached input", "weights", "unconfirmed"]);
  for (const key of ["pricing", "hy", "dynamic"]) includes(key, ["Tencent Cloud route", "50% discount", "DeepInfra route", "20% discount", "0.035", "0.0015", "0.1405", "0.056", "0.0024", "0.2248", "undisclosed"]);
  includes("hy", ["Tencent Hy License", "license text could not be verified", "65,536", "220B", "12B", "native-currency rates remain unconfirmed"]);
  for (const key of ["deepseek", "legacy", "pricing"]) {
    includes(key, ["December 25, 2026", "text_to_image", "image_to_image", "/v1/tools/search", "USD 0.75 per 1,000 successful requests", "excluded from token estimates"]);
    for (const source of Object.values(searchSources)) assert.ok(renderings.get(key)!.includes(source.url));
  }
  includes("dynamic", ["Selected catalog models for planning: Kimi K3.2 Flash · Hy4.1 flash", "The fictional example uses invented identities", "Run a sample comparison", "pending launch", "OpenRouter: 1,048,576 context, 65,536 maximum completion tokens"]);
  assert.ok(renderings.get("dynamic")!.includes(`data-comparison-result="${newSlugs.join(",")}"`));
  for (const [key, html] of renderings) {
    assert.ok(html.length > 1000, key);
    assert.ok(!html.includes("NaN"), key);
    const evidence = process.argv[2];
    if (evidence) writeFileSync(join(evidence, `${key}.html`), html);
  }
  console.log(JSON.stringify({ result: "PASS", baseline, unchangedPreviousRecords: existing.length, canonicalRoutes: urls.length,
    addedRoutes: urls.filter(path => !oldUrls.includes(path)), kimi: rates(kimi.id), hy: rates(hy.id),
    sourceInventory: registered.length, previousSourceInventory: oldInventory.inventory().length,
    baselineMonthly: astra.monthly, dynamicMeta: metadata, ssr: [...renderings].map(([key, html]) => ({ key, bytes: Buffer.byteLength(html) })) }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => rmSync(dir, { recursive: true, force: true }));
