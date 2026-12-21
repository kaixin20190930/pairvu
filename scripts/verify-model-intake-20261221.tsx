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
import { models, modelMap, comparisons, fxSnapshot, formatTokens, priceText, relatedFamilyModels, cursorBench, browseComp, bestOpen, bestChinese } from "../lib/models/catalog";
import { channelText } from "../lib/models/identity";
import { intellectDirectListing, intellectHostedLimits, intellectSources, mistralSources, mistralSpecifications, priorityTaskGuidance } from "../lib/models/december-priority-intake";
import { taskRecord, assessTask, tasks, type Task } from "../lib/models/task-choices";
import { workloadRecord, estimateWorkload, workloadUnavailableReason } from "../lib/models/workload-billing";
import { calculateTextCost } from "../lib/models/text-billing";
import { inventory } from "./model-source-watch";

const baseline = "2af6b3c91321159cd1c123b4c649d2342c09e41d";
const newSlugs = ["mistral-5-nano", "mistral-5-flash", "intellect-4"];
const checked = "2026-12-21";
const dir = mkdtempSync(join(tmpdir(), "pairvu-priority-intake-baseline-"));
const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const render = (page: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}>{page}</AppRouterContext.Provider>);
const text = (markup: string) => markup.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const profile = (slug: string) => ProfilePage({ params: Promise.resolve({ slug }) });
const amount = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-10, `${a} vs ${b}`);
const field = { provider: "", weights: "", context: "", price: "" };
function rows(): DirectoryRow[] {
  return models.map(m => {
    const quote = m.pricing[0];
    return { slug: m.slug, name: m.name, modelId: m.modelId, aliases: m.aliases,
      provider: m.developer.name, family: m.family.name, snapshot: m.version.snapshot, channels: channelText(m),
      open: m.openWeights, context: m.contextTokens, contextLabel: m.nominalContext ?? formatTokens(m.contextTokens), weightLabel: m.nativeWeightId ? m.licenseAndWeights : undefined,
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
  assert.equal(old.models.length, 33);
  assert.equal(models.length, 36);
  assert.deepEqual(existing, old.models);
  assert.deepEqual(comparisons, old.comparisons);
  assert.deepEqual(cursorBench, old.cursorBench);
  assert.deepEqual(browseComp, old.browseComp);
  assert.deepEqual(bestOpen, old.bestOpen);
  assert.deepEqual(bestChinese, old.bestChinese);
  assert.deepEqual(existing.map(workloadRecord), old.models.map(oldBilling.workloadRecord));
  assert.deepEqual(existing.map(taskRecord), old.models.map(oldTask.taskRecord));
  for (const m of existing) {
    const previous = old.modelMap.get(m.id)!;
    assert.equal(channelText(m), oldIdentity.channelText(previous), m.id);
    assert.deepEqual(m.pricing.map(priceText), previous.pricing.map(old.priceText), m.id);
  }
  const fixed = ["/", "/models", "/compare", "/compare/chatgpt-vs-claude-vs-gemini", "/llm-pricing", "/best/chinese-models", "/best/open-source-models", "/benchmarks", "/benchmarks/cursorbench", "/benchmarks/browsecomp", "/leaderboard", "/privacy", "/legacy"];
  const oldUrls = [...fixed, ...old.publishedModelSlugs.map(slug => `/models/${slug}`), ...old.comparisons.map(c => `/compare/${c.slug}`)];
  const routes = sitemap();
  const urls = routes.map(route => new URL(route.url).pathname);
  assert.equal(oldUrls.length, 75);
  assert.equal(urls.length, 78);
  assert.equal(new Set(urls).size, 78);
  assert.ok(oldUrls.every(path => urls.includes(path)));
  assert.deepEqual(urls.filter(path => !oldUrls.includes(path)).sort(), newSlugs.map(slug => `/models/${slug}`).sort());
  assert.ok(!models.some(m => /helium|lyria-4|juice-1|nex-ic/i.test(m.id)));
  const affected = new Set(["/", "/models", "/compare", "/llm-pricing", "/leaderboard", ...newSlugs.map(slug => `/models/${slug}`)]);
  assert.deepEqual(routes.filter(route => new Date(route.lastModified!).toISOString().slice(0, 10) === checked).map(route => new URL(route.url).pathname).sort(), [...affected].sort());

  for (const kind of ["nano", "flash"] as const) {
    const spec = mistralSpecifications[kind];
    const m = modelMap.get(spec.slug)!;
    const quote = m.pricing[0];
    assert.equal(m.developer.id, "mistral-ai");
    assert.equal(m.family.id, "mistral-ai/mistral-5");
    assert.equal(m.status, "Preview");
    assert.equal(m.releaseDate, "2026-12-17");
    assert.equal(m.requestId, spec.slug);
    assert.deepEqual(m.aliases, [spec.alias]);
    assert.equal(m.parameters, spec.parameters);
    assert.equal(m.contextTokens, 1_000_000);
    assert.match(m.nominalContext!, /nominal.*unconfirmed/);
    assert.match(m.reportedOutputLimit!, /256K.*unconfirmed/);
    assert.equal(m.maxContextTokens, undefined);
    assert.equal(m.nativeWeightId, spec.weightId);
    assert.equal(m.openWeights, true);
    assert.match(m.licenseAndWeights!, /Mistral 5 Ecosystem Open-Weight License/);
    assert.equal(m.reviews.weights?.source.url, mistralSources[kind].weights.url);
    assert.deepEqual(m.sources, Object.values(mistralSources[kind]));
    assert.equal(quote.channel, "Mistral API");
    assert.equal(quote.currency, "USD");
    assert.equal(quote.unit, "1M tokens");
    assert.deepEqual([quote.inputPerMillion, quote.cachedInputPerMillion, quote.outputPerMillion], [spec.input, spec.cached, spec.output]);
    assert.ok(priceText(quote).includes(String(spec.cached)), "Exact cache rate in shared display");
    assert.equal(m.pricing[1].unit, "Infrastructure");
    assert.equal(m.pricing[1].inputPerMillion, undefined);
    assert.deepEqual(relatedFamilyModels(m.id).map(item => item.id), [mistralSpecifications[kind === "nano" ? "flash" : "nano"].slug]);
  }
  const intellect = modelMap.get("intellect-4")!;
  assert.equal(intellect.developer.id, "prime-intellect");
  assert.equal(intellect.family.id, "prime-intellect/intellect");
  assert.equal(intellect.releaseDate, "2026-12-18");
  assert.equal(intellect.requestId, "prime-intellect/intellect-4");
  assert.equal(intellect.routeChannel, "OpenRouter");
  assert.equal(intellect.nativeWeightId, "PrimeIntellect/INTELLECT-4");
  assert.notEqual(intellect.nativeWeightId, intellect.requestId);
  assert.equal(intellect.contextTokens, 1_000_000);
  assert.match(intellect.nominalContext!, /native vendor nominal/);
  assert.deepEqual(intellect.pricing[0].hostedLimits, intellectHostedLimits);
  assert.deepEqual([intellect.pricing[0].inputPerMillion, intellect.pricing[0].cachedInputPerMillion, intellect.pricing[0].outputPerMillion], [0.10, 0.01, 0.40]);
  assert.equal(intellect.pricing[1].inputPerMillion, undefined);
  assert.equal(intellect.pricing[2].provider, "Prime Inference");
  assert.equal(intellect.pricing[2].inputPerMillion, undefined);
  assert.equal(intellect.pricing[3].unit, "Infrastructure");
  assert.equal(intellect.pricing[3].inputPerMillion, undefined);
  assert.match(channelText(intellect), /Prime Inference \(rate unconfirmed\)/);
  assert.match(intellect.licenseAndWeights!, /MIT/);
  assert.deepEqual(intellect.sources, Object.values(intellectSources));
  for (const id of newSlugs) assert.ok(modelMap.get(id)!.sources.every(source => source.accessed === checked));

  const registered = inventory();
  const scopeFor = (url: string, scope: string) => assert.ok(registered.find(item => item.url === url.replace(/\/$/, ""))?.scopes.includes(scope), `${url} · ${scope}`);
  for (const { url, scopes } of oldInventory.inventory()) for (const scope of scopes) scopeFor(url, scope);
  for (const kind of ["nano", "flash"] as const) {
    const { slug } = mistralSpecifications[kind];
    const sources = mistralSources[kind];
    scopeFor(sources.model.url, `${slug} · Mistral API`);
    scopeFor(sources.price.url, `${slug} · Mistral API`);
    scopeFor(sources.preview.url, `${slug} · Mistral API`);
    scopeFor(sources.launch.url, `${slug} · Mistral AI release`);
    scopeFor(sources.weights.url, `${slug} · Weights`);
    scopeFor(sources.license.url, `${slug} · Weights`);
  }
  scopeFor(intellectSources.launch.url, "intellect-4 · Prime Intellect release");
  scopeFor(intellectSources.launch.url, "intellect-4 · Prime Inference");
  scopeFor(intellectSources.hosted.url, "intellect-4 · OpenRouter");
  scopeFor(intellectSources.weights.url, "intellect-4 · Weights");
  assert.ok(!registered.some(item => item.url === intellectDirectListing || item.url === intellectSources.report.url));
  assert.ok(!registered.find(item => item.url === intellectSources.launch.url)?.scopes.includes("intellect-4 · OpenRouter"));

  const directoryRows = rows();
  const filtered = filterDirectory(directoryRows, { ...field, weights: "open", context: "large", price: "low" }, "price-asc");
  for (const id of newSlugs) assert.ok(filtered.some(row => row.slug === id));
  assert.ok(!filtered.some(row => row.slug === "gpt-live-1-2"));
  assert.deepEqual(filterDirectory(directoryRows, { ...field, provider: "Mistral AI" }, "name").map(row => row.slug).sort(), newSlugs.slice(0, 2).sort());
  assert.deepEqual(filterDirectory(directoryRows, { ...field, provider: "Prime Intellect" }, "name").map(row => row.slug), ["intellect-4"]);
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
    assert.deepEqual(assessTask(existing.map(taskRecord), task, constraints, [], checked), oldTask.assessTask(old.models.map(oldTask.taskRecord), task, constraints, [], checked));
    const result = assessTask(records, task, constraints, newSlugs, checked);
    for (const slug of newSlugs) {
      const finding = result.results.find(item => item.model.id === slug)!;
      assert.ok(["Verify first", "Excluded"].includes(finding.outcome));
      assert.ok(finding.reason.includes(priorityTaskGuidance[slug][task]));
      assert.ok(!result.eligible.includes(slug));
    }
  }
  const exactWindow = assessTask(records, "context", { current: "", minimum: 1_000_000, ceiling: null, weights: false }, newSlugs, checked);
  for (const id of newSlugs) assert.match(exactWindow.results.find(item => item.model.id === id)!.reason, /nominal.*shared capacity/);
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
  const legacyLive = modelMap.get("gpt-live-1-2")!;
  assert.deepEqual(legacyLive.pricing[0].durationRates, { activeAudio: .05, activeAudioVideo: .07, standby: .02 });
  assert.equal(legacyLive.modality, "Text and audio input and output; video input only");
  const muse = modelMap.get("muse-glimmer-1-5")!;
  assert.deepEqual([muse.pricing[0].inputPerMillion, muse.pricing[0].cachedInputPerMillion, muse.pricing[0].outputPerMillion], [.30, .04, 1.20]);

  const renderings = new Map<string, string>([
    ["home", render(HomePage())], ["directory", render(DirectoryPage())],
    ["nano", render(await profile(newSlugs[0]))], ["flash", render(await profile(newSlugs[1]))], ["intellect", render(await profile(newSlugs[2]))],
    ["pricing", render(PricingPage())], ["compare", render(await ComparePage({ searchParams: Promise.resolve({}) }))],
    ["dynamic", render(await ComparePage({ searchParams: Promise.resolve(selection) }))],
  ]);
  for (const key of ["home", "directory", "pricing"]) for (const slug of newSlugs) assert.ok(renderings.get(key)!.includes(`/models/${slug}`));
  for (const slug of newSlugs) assert.ok(renderings.get("compare")!.includes(`value="${slug}"`));
  for (const kind of ["nano", "flash"] as const) {
    const html = renderings.get(kind)!;
    const body = text(html);
    const spec = mistralSpecifications[kind];
    for (const phrase of [spec.name, spec.slug, spec.alias, spec.parameters, spec.weightId, "Public preview", "nominal", "256K", "Text and image inputs", "text output", "structured outputs", "batch", "Mistral 5 Ecosystem Open-Weight License", String(spec.input), String(spec.cached), spec.output.toFixed(2), "hosting and revenue conditions", "December 17, 2026", "2026-12-21"]) assert.ok(body.toLowerCase().includes(phrase.toLowerCase()), phrase);
    assert.ok(!body.includes("1,048,576"));
    assert.ok(html.includes(mistralSources[kind].license.url));
    assert.ok(html.includes(`/models/${mistralSpecifications[kind === "nano" ? "flash" : "nano"].slug}`));
  }
  const intelHtml = renderings.get("intellect")!;
  const intelBody = text(intelHtml);
  for (const phrase of ["INTELLECT-4", "Prime Intellect", "December 18, 2026", "December 19, 2026", "DeepSeek-V4-Flash-Base", "DeepSeek Flash-1214", "1,048,576", "131,072", "PrimeIntellect/INTELLECT-4", "prime-intellect/intellect-4", "MIT", "MXFP8", "BF16", "USD 0.10", "USD 0.01", "USD 0.40", "free route", "Direct price", "Prime Agent", "custom renderer", "low, high and max", "DeepSWE 1.1", "58.0", "Terminal-Bench 2.1", "81.0", "AutomationBench v1.0.6", "74.5"]) assert.ok(intelBody.toLowerCase().includes(phrase.toLowerCase()), phrase);
  assert.ok(intelHtml.includes(intellectDirectListing));
  const dynamic = text(renderings.get("dynamic")!);
  assert.ok(dynamic.includes("Nominal context only"));
  assert.ok(dynamic.includes("0.0125 cached input"));
  assert.ok(!dynamic.includes("0.013 cached input"));
  assert.ok(dynamic.includes("1,048,576 context, 131,072 maximum completion tokens"));
  assert.ok(dynamic.includes("Prime Inference (rate unconfirmed)"));
  assert.ok(dynamic.includes("Selected catalog models for planning: Mistral 5 Nano · Mistral 5 Flash · INTELLECT-4"));
  assert.ok(dynamic.includes("The fictional example uses invented identities"));
  assert.ok(dynamic.includes("Run a sample comparison"));
  assert.ok(renderings.get("dynamic")!.includes(`data-comparison-result="${newSlugs.join(",")}"`));
  for (const [key, html] of renderings) {
    assert.ok(html.length > 1000, key);
    assert.ok(!html.includes("NaN"), key);
    const evidence = process.argv[2];
    if (evidence) writeFileSync(join(evidence, `${key}.html`), html);
  }
  console.log(JSON.stringify({ result: "PASS", baseline, unchangedPreviousRecords: existing.length, canonicalRoutes: urls.length,
    addedRoutes: urls.filter(path => !oldUrls.includes(path)), priceDisplayNano: priceText(modelMap.get(newSlugs[0])!.pricing[0]),
    intellectHostedLimits, sourceInventory: registered.length, previousSourceInventory: oldInventory.inventory().length,
    baselineMonthly: astra.monthly, dynamicMeta: metadata, ssr: [...renderings].map(([key, html]) => ({ key, bytes: Buffer.byteLength(html) })) }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => rmSync(dir, { recursive: true, force: true }));
