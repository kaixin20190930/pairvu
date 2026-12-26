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
import StaticComparison from "../app/compare/[slug]/page";
import ComparePage, { generateMetadata } from "../app/compare/page";
import sitemap from "../app/sitemap";
import { filterDirectory, type DirectoryRow } from "../components/ModelDirectory";
import { OpusMigrationTargets } from "../components/TaskChoices";
import { selectionFor } from "../components/PairSelector";
import { models, modelMap, comparisons, fxSnapshot, formatTokens, priceText, cursorBench, browseComp, bestOpen, bestChinese } from "../lib/models/catalog";
import { channelText } from "../lib/models/identity";
import { adaSources, claudeSources, opusMigration, opusRetention } from "../lib/models/claude-ada";
import { taskRecord, assessTask, tasks, type Task } from "../lib/models/task-choices";
import { workloadRecord, estimateWorkload, workloadUnavailableReason } from "../lib/models/workload-billing";
import { calculateTextCost } from "../lib/models/text-billing";
import { inventory } from "./model-source-watch";

const baseline = "417b92f3aa38c860add07c66ca716c164ffa0293";
const newSlugs = ["claude-opus-5-6", "claude-sonnet-5-6", "gpt-ada"];
const checked = "2026-12-26";
const dir = mkdtempSync(join(tmpdir(), "pairvu-claude-ada-baseline-"));
const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const render = (page: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}>{page}</AppRouterContext.Provider>);
const text = (markup: string) => markup.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const profile = (slug: string) => ProfilePage({ params: Promise.resolve({ slug }) });
const amount = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-10, `${a} vs ${b}`);
const field = { provider: "", weights: "", context: "", price: "" };
function rows(): DirectoryRow[] {
  return models.map(m => {
    const quote = m.pricing[0];
    return { slug: m.slug, restrictedAccess: m.restrictedAccess, name: m.name, modelId: m.modelId, nativeApiId: m.nativeApiId, aliases: m.aliases,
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
  assert.equal(old.models.length, 38);
  assert.equal(models.length, 41);
  const previous = old.modelMap.get("claude-opus-4-5")!;
  const migrated = modelMap.get(previous.id)!;
  assert.deepEqual(existing.filter(m => m.id !== previous.id), old.models.filter(m => m.id !== previous.id));
  assert.deepEqual(migrated.pricing, previous.pricing);
  assert.deepEqual(migrated.aliases, previous.aliases);
  assert.equal(migrated.requestId, "claude-opus-4-5-20251101");
  assert.equal(migrated.status, "Deprecated");
  assert.match(migrated.availabilityStatus!, /2026-11-23.*2027-01-22/);
  assert.ok(migrated.availabilityStatus!.includes(opusMigration));
  assert.deepEqual(comparisons.filter(c => c.slug !== "claude-vs-gemini"), old.comparisons.filter(c => c.slug !== "claude-vs-gemini"));
  assert.ok(comparisons.find(c => c.slug === "claude-vs-gemini")!.verdict.includes(opusMigration));
  assert.deepEqual(cursorBench, old.cursorBench);
  assert.deepEqual(browseComp, old.browseComp);
  assert.deepEqual(bestOpen, old.bestOpen);
  assert.deepEqual(bestChinese, old.bestChinese);
  for (const m of existing) {
    if (m.id === previous.id) continue;
    assert.deepEqual(workloadRecord(m), oldBilling.workloadRecord(old.modelMap.get(m.id)!));
    assert.deepEqual(taskRecord(m), oldTask.taskRecord(old.modelMap.get(m.id)!));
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
  assert.equal(oldUrls.length, 80);
  assert.equal(urls.length, 83);
  assert.equal(new Set(urls).size, 83);
  assert.ok(oldUrls.every(path => urls.includes(path)));
  assert.deepEqual(urls.filter(path => !oldUrls.includes(path)).sort(), newSlugs.map(slug => `/models/${slug}`).sort());
  assert.ok(!models.some(m => /helium|lyria-4|juice-1|nex-ic/i.test(m.id)));
  const affected = new Set(["/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/kimi-k3-2-flash", "/models/hy4-1-flash", "/models/deepseek-v3-2", "/models/deepseek-v4-1-flash", "/models/claude-opus-4-5", "/compare/claude-vs-gpt", "/compare/claude-vs-gemini", "/compare/chatgpt-vs-claude-vs-gemini", ...newSlugs.map(slug => `/models/${slug}`)]);
  assert.deepEqual(routes.filter(route => new Date(route.lastModified!).toISOString().slice(0, 10) === checked).map(route => new URL(route.url).pathname).sort(), [...affected].sort());

  const ada = modelMap.get("gpt-ada")!;
  assert.equal(ada.restrictedAccess, true);
  assert.equal(ada.status, "Preview");
  assert.equal(ada.requestId, undefined);
  assert.equal(ada.modelId, undefined);
  assert.equal(ada.route, undefined);
  assert.equal(ada.contextTokens, null);
  assert.equal(ada.openWeights, null);
  assert.equal(ada.inputQuote, undefined);
  assert.equal(ada.pricing[0].currency, null);
  assert.equal(ada.pricing[0].outputPerMillion, undefined);
  assert.equal(ada.reviews.service?.state, "pending");
  assert.ok(selectionFor({ replacement: ada.id }).error);
  const expected = [[4, .2, 20, 5, 8], [2, .1, 10, 2.5, 4]];
  for (const [i, id] of newSlugs.slice(0, 2).entries()) {
    const m = modelMap.get(id)!;
    const q = m.pricing[0];
    assert.equal(m.releaseDate, "2026-12-21");
    assert.equal(m.requestId, id);
    assert.equal(m.status, "Current");
    assert.equal(m.contextTokens, 1_000_000);
    assert.match(m.nominalContext!, /nominal.*unconfirmed/);
    assert.match(m.reportedOutputLimit!, /128K.*unconfirmed/);
    assert.equal(m.openWeights, null);
    assert.equal(q.channel, "Claude API");
    assert.equal(q.currency, "USD");
    assert.equal(q.unit, "1M tokens");
    assert.equal(q.mode, "Standard");
    assert.equal(q.endsBefore, undefined);
    assert.deepEqual([q.inputPerMillion, q.cachedInputPerMillion, q.outputPerMillion,
      "cacheWrite5mPerMillion" in q && q.cacheWrite5mPerMillion, "cacheWrite1hPerMillion" in q && q.cacheWrite1hPerMillion], expected[i]);
    assert.ok(m.sources.every(source => source.accessed === checked));
  }
  const registered = inventory();
  for (const { url, scopes } of oldInventory.inventory()) for (const scope of scopes) assert.ok(registered.find(item => item.url === url)?.scopes.includes(scope), scope);
  for (const source of [...Object.values(adaSources), ...Object.values(claudeSources)]) assert.ok(registered.some(item => item.url === source.url.replace(/\/$/, "")), source.url);
  assert.ok(!registered.find(item => item.url === adaSources.launch.url.replace(/\/$/, ""))!.scopes.includes("gpt-ada · OpenAI API"));
  const directoryRows = rows();
  for (const filter of [{ hideRestricted: true }, { context: "large" }, { context: "small" }, { price: "low" }, { weights: "closed" }]) {
    assert.ok(!filterDirectory(directoryRows, { ...field, ...filter }, "name").some(row => row.slug === ada.id));
  }
  assert.ok(filterDirectory(directoryRows, field, "name").some(row => row.slug === ada.id));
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
      if (slug === ada.id) assert.equal(finding.outcome, "Excluded");
      assert.ok(!result.eligible.includes(slug));
    }
  }
  for (const goal of ["fit", "upgrade", "cost"] as const) {
    const result = assessTask(records, "coding", { current: migrated.id, minimum: 0, ceiling: null, weights: false, goal }, [ada.id], checked);
    for (const id of ["claude-opus-5-6", "claude-opus-5-5"]) {
      const match = result.results.find(item => item.model.id === id)!;
      assert.equal(match.outcome, "Verify first");
      assert.ok(match.reason.includes(opusMigration) && match.reason.includes(opusRetention));
      assert.ok(!result.eligible.includes(id));
    }
    assert.ok(!result.eligible.includes(ada.id));
  }
  const targets = ["claude-opus-5-6", "claude-opus-5-5"];
  const constraints = { current: migrated.id, minimum: 0, ceiling: null, weights: false, goal: "upgrade" } as const;
  const checks = [
    { limits: { ceiling: 1 }, reason: /exceeds your cap/ },
    { limits: { minimum: 1_000_001 }, reason: /below your minimum/ },
    { limits: { minimum: 1_000_000, ceiling: 1 }, reason: /exceeds your cap/ },
    { limits: { weights: true }, reason: /weights/i },
    { limits: { scope: "exact" as const }, reason: /exact baseline/ },
    { limits: { ceiling: 4, minimum: 1_000_000 }, reason: null },
    { limits: {}, reason: null },
  ];
  for (const { limits, reason } of checks) {
    const { results } = assessTask(records, "coding", { ...constraints, ...limits }, [], checked);
    const html = render(<OpusMigrationTargets results={results}/>);
    assert.ok(html.includes(claudeSources.migration.url));
    for (const id of targets) {
      const match = results.find(item => item.model.id === id)!;
      assert.equal(match.outcome, reason ? "Excluded" : "Verify first");
      if (reason) assert.match(match.reason, reason);
      else assert.ok(match.reason.includes(opusMigration) && match.reason.includes(opusRetention));
      assert.equal(html.includes(`href="/models/${id}"`), !reason);
    }
  }
  const { results } = assessTask(records, "coding", constraints, [], checked);
  for (const id of targets) {
    const partial = results.map(result => result.model.id === id ? { ...result, outcome: "Excluded" as const } : result);
    const html = render(<OpusMigrationTargets results={partial}/>);
    assert.ok(!html.includes(`href="/models/${id}"`));
    assert.ok(html.includes(`href="/models/${targets.find(other => other !== id)}"`));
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
    ["opus", render(await profile(newSlugs[0]))], ["sonnet", render(await profile(newSlugs[1]))],
    ["ada", render(await profile(ada.id))], ["legacy", render(await profile(migrated.id))],
    ["migration", render(await ComparePage({ searchParams: Promise.resolve({ replacement: migrated.id }) }))],
    ["historical", render(await StaticComparison({ params: Promise.resolve({ slug: "claude-vs-gemini" }) }))],
    ["pricing", render(PricingPage())], ["compare", render(await ComparePage({ searchParams: Promise.resolve({}) }))],
    ["dynamic", render(await ComparePage({ searchParams: Promise.resolve(selection) }))],
  ]);
  for (const key of ["home", "directory", "pricing"]) for (const slug of newSlugs) assert.ok(renderings.get(key)!.includes(`/models/${slug}`));
  for (const slug of newSlugs) assert.ok(renderings.get("compare")!.includes(`value="${slug}"`));
  const includes = (key: string, phrases: string[]) => {
    const body = text(renderings.get(key)!);
    for (const phrase of phrases) assert.ok(body.toLowerCase().includes(phrase.toLowerCase()), key + " · " + phrase);
  };
  for (const key of ["opus", "sonnet"]) includes(key, ["1M tokens", "128K tokens", "adaptive thinking is always enabled", "50% of Standard", "December 21, 2026", "not sooner than December 21, 2027", "text and image inputs", "selective redirection"]);
  includes("opus", ["30-day data retention", "enterprise zero data retention", "HTTP 400", "Microsoft Foundry requires Anthropic hosting"]);
  for (const key of ["opus", "pricing", "dynamic"]) includes(key, ["USD 4 uncached input / 0.20 cache read / 20 output", "5 five-minute cache write / 8 one-hour cache write"]);
  for (const key of ["sonnet", "pricing", "dynamic"]) includes(key, ["USD 2 uncached input / 0.10 cache read / 10 output", "2.5 five-minute cache write / 4 one-hour cache write"]);
  for (const key of ["legacy", "migration", "historical"]) includes(key, [opusMigration, "2027", "Claude Opus 5.5"]);
  includes("ada", ["invitation-only", "Voyager", "Codex", "OpenAI API", "partner platforms", "text, images and audio", "returns text", "GPT-6.3 Astra", "public API ID", "public pricing unconfirmed"]);
  assert.ok(!renderings.get("ada")!.includes("replacement=gpt-ada"));
  assert.ok(!text(renderings.get("ada")!).includes("USD"));
  assert.ok(!text(renderings.get("ada")!).includes("1M tokens"));
  for (const key of ["home", "directory", "pricing", "dynamic"]) includes(key, ["Invitation-only"]);
  includes("dynamic", ["Selected catalog models for planning: Claude Opus 5.6 · Claude Sonnet 5.6 · GPT-Ada", "The fictional example uses invented identities", "Run a sample comparison"]);
  assert.ok(renderings.get("dynamic")!.includes(`data-comparison-result="${newSlugs.join(",")}"`));
  for (const [key, html] of renderings) {
    assert.ok(html.length > 1000, key);
    assert.ok(!html.includes("NaN"), key);
    const evidence = process.argv[2];
    if (evidence) writeFileSync(join(evidence, `${key}.html`), html);
  }
  console.log(JSON.stringify({ result: "PASS", baseline, unchangedPreviousRecords: existing.length - 1, revisedMigration: migrated.id, canonicalRoutes: urls.length,
    addedRoutes: urls.filter(path => !oldUrls.includes(path)), rates: expected,
    sourceInventory: registered.length, previousSourceInventory: oldInventory.inventory().length,
    baselineMonthly: astra.monthly, dynamicMeta: metadata, ssr: [...renderings].map(([key, html]) => ({ key, bytes: Buffer.byteLength(html) })) }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => rmSync(dir, { recursive: true, force: true }));
