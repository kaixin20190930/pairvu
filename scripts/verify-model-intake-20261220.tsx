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
import ComparePage from "../app/compare/page";
import sitemap from "../app/sitemap";
import { filterDirectory, type DirectoryRow } from "../components/ModelDirectory";
import { selectionFor } from "../components/PairSelector";
import { models, modelMap, comparisons, fxSnapshot, formatTokens, priceText, relatedFamilyModels, cursorBench, browseComp, bestOpen, bestChinese } from "../lib/models/catalog";
import { channelText } from "../lib/models/identity";
import { intakeTaskGuidance, liveDurationRates, liveSources, museSources } from "../lib/models/december-intake";
import { assessTask, taskRecord, tasks, type Task } from "../lib/models/task-choices";
import { estimateWorkload, workloadRecord, workloadUnavailableReason } from "../lib/models/workload-billing";
import { calculateTextCost } from "../lib/models/text-billing";
import { inventory } from "./model-source-watch";

const baseline = "7e7fe230644c0d0c33e7e49f1af5d303cab47c66";
const newSlugs = ["gpt-live-1-2", "muse-glimmer-1-5"];
const live = modelMap.get(newSlugs[0])!;
const muse = modelMap.get(newSlugs[1])!;
const checked = "2026-12-20";
const amount = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-10, `${a} vs ${b}`);
const dir = mkdtempSync(join(tmpdir(), "pairvu-intake-baseline-"));
const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const render = (page: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}>{page}</AppRouterContext.Provider>);
const profile = (slug: string) => ProfilePage({ params: Promise.resolve({ slug }) });
const text = (markup: string) => markup.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const filter = { provider: "", weights: "", context: "", price: "" };
function rows(): DirectoryRow[] {
  return models.map(m => {
    const quote = m.pricing[0];
    return { slug: m.slug, name: m.name, modelId: m.modelId, aliases: m.aliases,
      provider: m.developer.name, family: m.family.name, snapshot: m.version.snapshot, channels: channelText(m),
      open: m.openWeights, context: m.contextTokens, contextLabel: formatTokens(m.contextTokens),
      price: m.inputQuote === undefined ? null : quote.currency === "CNY" ? m.inputQuote / fxSnapshot.cnyPerUsd : m.inputQuote,
      priceLabel: priceText(quote), priceNote: quote.note ?? "", priceDate: quote.accessedAt, priceSource: quote.source.url,
      lifecycle: m.status, status: m.availabilityStatus ?? "", statusSource: m.statusSource.url, statusDate: m.statusSource.accessed };
  });
}

async function main() {
  const archive = execFileSync("git", ["archive", baseline, "lib/models", "scripts/model-source-watch.ts"], { maxBuffer: 8 * 1024 * 1024 });
  execFileSync("tar", ["-x", "-C", dir], { input: archive });
  const old = await import(pathToFileURL(join(dir, "lib/models/catalog.ts")).href) as typeof import("../lib/models/catalog");
  const oldBilling = await import(pathToFileURL(join(dir, "lib/models/workload-billing.ts")).href) as typeof import("../lib/models/workload-billing");
  const oldText = await import(pathToFileURL(join(dir, "lib/models/text-billing.ts")).href) as typeof import("../lib/models/text-billing");
  const oldInventory = await import(pathToFileURL(join(dir, "scripts/model-source-watch.ts")).href) as typeof import("./model-source-watch");
  assert.equal(old.models.length, 31);
  assert.equal(models.length, 33);
  assert.deepEqual(models.filter(m => !newSlugs.includes(m.id)), old.models);
  assert.deepEqual(comparisons, old.comparisons);
  assert.deepEqual(cursorBench, old.cursorBench);
  assert.deepEqual(browseComp, old.browseComp);
  assert.deepEqual(bestOpen, old.bestOpen);
  assert.deepEqual(bestChinese, old.bestChinese);
  assert.deepEqual(models.filter(m => !newSlugs.includes(m.id)).map(workloadRecord), old.models.map(oldBilling.workloadRecord));
  const urls = sitemap().map(r => new URL(r.url).pathname);
  const fixed = ["/", "/models", "/compare", "/compare/chatgpt-vs-claude-vs-gemini", "/llm-pricing", "/best/chinese-models", "/best/open-source-models", "/benchmarks", "/benchmarks/cursorbench", "/benchmarks/browsecomp", "/leaderboard", "/privacy", "/legacy"];
  const oldUrls = [...fixed, ...old.publishedModelSlugs.map(s => `/models/${s}`), ...old.comparisons.map(c => `/compare/${c.slug}`)];
  assert.equal(oldUrls.length, 73);
  assert.equal(urls.length, 75);
  assert.equal(new Set(urls).size, 75);
  assert.ok(oldUrls.every(path => urls.includes(path)));
  assert.deepEqual(urls.filter(path => !oldUrls.includes(path)).sort(), newSlugs.map(slug => `/models/${slug}`).sort());
  assert.ok(!models.some(m => /helium/i.test(m.id)));
  assert.equal(live.requestId, "gpt-live-1.2");
  assert.equal(live.releaseDate, "2026-12-18");
  assert.equal(live.contextTokens, null);
  assert.equal(live.openWeights, null);
  assert.equal(live.inputQuote, undefined);
  assert.equal(live.pricing[0].unit, "minute");
  assert.equal(live.pricing[0].channel, "OpenAI Live Sessions");
  assert.deepEqual(live.pricing[0].durationRates, liveDurationRates);
  assert.equal(live.pricing[0].inputPerMillion, undefined);
  assert.equal(live.pricing[0].outputPerMillion, undefined);
  amount(5 * liveDurationRates.activeAudio + 3 * liveDurationRates.activeAudioVideo + 2 * liveDurationRates.standby, .50);
  assert.equal(live.pricing[0].accessedAt, checked);
  assert.deepEqual(live.sources, Object.values(liveSources));
  assert.equal(muse.requestId, "meta-models/Muse-Glimmer-1.5-30B");
  assert.equal(muse.releaseDate, "2026-12-18");
  assert.equal(muse.contextTokens, 1_048_576);
  assert.equal(muse.parameters, "30B dense");
  assert.equal(muse.openWeights, true);
  assert.equal(muse.pricing[0].provider, "DeepInfra");
  assert.deepEqual([muse.pricing[0].inputPerMillion, muse.pricing[0].outputPerMillion, muse.pricing[0].cachedInputPerMillion], [.30, 1.20, .04]);
  assert.equal(muse.pricing[0].unit, "1M tokens");
  assert.equal(muse.pricing[1].unit, "Infrastructure");
  assert.equal(muse.pricing[1].inputPerMillion, undefined);
  assert.equal(muse.pricing[1].outputPerMillion, undefined);
  assert.equal(muse.reviews.weights?.source.url, museSources.weights.url);
  assert.deepEqual(muse.sources, Object.values(museSources));
  assert.deepEqual(relatedFamilyModels("muse-wonder").map(item => item.id), [muse.id]);
  assert.deepEqual(relatedFamilyModels(muse.id).map(item => item.id), ["muse-wonder"]);
  const currentInventory = inventory();
  for (const { url, scopes } of oldInventory.inventory()) assert.ok(scopes.every(scope => currentInventory.find(item => item.url === url)?.scopes.includes(scope)));
  assert.ok(currentInventory.some(item => item.url === museSources.launch.url && item.scopes.some(scope => scope.startsWith(muse.id + " ·"))));
  const directoryRows = rows();
  for (const band of ["low", "mid", "high"]) assert.ok(!filterDirectory(directoryRows, { ...filter, price: band }, "price-asc").some(row => row.slug === live.id));
  for (const band of ["large", "small"]) assert.ok(!filterDirectory(directoryRows, { ...filter, context: band }, "context-desc").some(row => row.slug === live.id));
  assert.ok(!filterDirectory(directoryRows, { ...filter, weights: "closed" }, "name").some(row => row.slug === live.id));
  assert.equal(filterDirectory(directoryRows, { ...filter, query: "gpt-live-1.2" }, "name")[0].slug, live.id);
  assert.ok(filterDirectory(directoryRows, { ...filter, price: "low" }, "price-asc").some(row => row.slug === muse.id));
  assert.ok(filterDirectory(directoryRows, { ...filter, context: "large", weights: "open" }, "name").some(row => row.slug === muse.id));
  assert.equal(selectionFor({ models: newSlugs.join(",") }).error, undefined);
  const taskRecords = models.map(taskRecord);
  for (const task of Object.keys(tasks) as Task[]) {
    const result = assessTask(taskRecords, task, { current: "", minimum: 0, ceiling: null, weights: false }, newSlugs, checked);
    for (const slug of newSlugs) {
      const finding = result.results.find(item => item.model.id === slug)!;
      assert.ok(["Verify first", "Excluded"].includes(finding.outcome));
      assert.match(finding.reason, new RegExp(intakeTaskGuidance[slug][task].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      assert.ok(!result.eligible.includes(slug));
    }
  }
  const usage = { requests: 10, uncachedInput: 400_000, cacheRead: 0, cacheWrite30m: 0, cacheWrite12h: 0, output: 10_000 };
  assert.match(workloadUnavailableReason(workloadRecord(live), checked)!, /USD\/min/);
  assert.equal(estimateWorkload(workloadRecord(live), usage, "Standard", "", checked).available, false);
  assert.match(workloadUnavailableReason(workloadRecord(muse), checked)!, /DeepInfra.*limits/);
  const astra = estimateWorkload(workloadRecord(modelMap.get("gpt-6-3-astra")!), usage, "Standard", "", checked);
  assert.deepEqual(astra, oldBilling.estimateWorkload(oldBilling.workloadRecord(old.modelMap.get("gpt-6-3-astra")!), usage, "Standard", "", checked));
  assert.ok(astra.available); amount(astra.perRequest, 7); amount(astra.monthly, 70);
  const originalText = calculateTextCost(usage, "Standard");
  assert.deepEqual(originalText, oldText.calculateTextCost(usage, "Standard"));
  assert.equal(originalText.models.length, 2);
  amount(originalText.models[0].total, 7);
  amount(originalText.models[1].total, 1.75);

  const renderings = new Map<string, string>([
    ["home", render(HomePage())], ["directory", render(DirectoryPage())],
    ["live", render(await profile(live.id))], ["muse", render(await profile(muse.id))],
    ["pricing", render(PricingPage())], ["compare", render(await ComparePage({ searchParams: Promise.resolve({}) }))],
    ["dynamic", render(await ComparePage({ searchParams: Promise.resolve({ models: newSlugs.join(",") }) }))],
    ["old", render(await profile("gpt-6-3-astra"))],
  ]);
  for (const key of ["home", "directory", "pricing"]) for (const slug of newSlugs) assert.ok(renderings.get(key)!.includes(`/models/${slug}`));
  for (const slug of newSlugs) assert.ok(renderings.get("compare")!.includes(`value="${slug}"`));
  const liveHtml = text(renderings.get("live")!);
  for (const phrase of ["GPT-Live-1.2", "gpt-live-1.2", "v1/live/sessions", "$0.50", "$0.05", "$0.07", "$0.02", "Not disclosed", "Standby", "by the second", "backend", "video input", "2026-12-18", "2026-12-20"]) assert.ok(liveHtml.toLowerCase().includes(phrase.toLowerCase()), phrase);
  assert.ok(liveHtml.includes("video input only. Video output is not supported. Public downloadable weights are unconfirmed."));
  const museHtml = text(renderings.get("muse")!);
  for (const phrase of ["Muse Glimmer 1.5", "1,048,576", "30B dense", "Apache-2.0", "NVFP4", "DFlash2", "$0.30", "$1.20", "$0.04", "74.1", "34.9", "65.0", "66.0", "xhigh", "Glimmer 1.0", "unconfirmed", "audio input is unsupported"]) assert.ok(museHtml.toLowerCase().includes(phrase.toLowerCase()), phrase);
  const dynamic = text(renderings.get("dynamic")!);
  assert.ok(dynamic.includes("Session duration (USD/min, billed per second)"));
  assert.ok(dynamic.includes("Context limit unconfirmed · GPT-Live-1.2"));
  assert.ok(dynamic.includes("USD 0.05/min"));
  assert.ok(dynamic.includes("USD 0.3 uncached input / 1.2 out"));
  assert.ok(dynamic.includes("A text-token workload cannot estimate this tariff"));
  assert.ok(!dynamic.includes("Hosted price unknown · GPT-Live-1.2"));
  assert.ok(renderings.get("dynamic")!.includes('data-comparison-result="gpt-live-1-2,muse-glimmer-1-5"'));
  for (const [key, html] of renderings) {
    assert.ok(html.length > 1000, key);
    assert.ok(!html.includes("NaN"), key);
    const evidence = process.argv[2];
    if (evidence) writeFileSync(join(evidence, `${key}.html`), html);
  }
  console.log(JSON.stringify({ result: "PASS", baseline, previousModelRecordsUnchanged: old.models.length,
    canonicalRoutes: urls.length, addedRoutes: urls.filter(path => !oldUrls.includes(path)), liveDuration: live.pricing[0].durationRates,
    museHosted: [muse.pricing[0].inputPerMillion, muse.pricing[0].outputPerMillion, muse.pricing[0].cachedInputPerMillion],
    oldWorkloadMonthly: astra.monthly, originalTextTotals: originalText.models.map(item => item.total),
    sourceInventory: currentInventory.length, ssr: [...renderings].map(([key, html]) => ({ key, bytes: Buffer.byteLength(html) })) }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => rmSync(dir, { recursive: true, force: true }));
