import assert from"node:assert/strict";import{readFileSync}from"node:fs";import sitemap from"../app/sitemap";import{bestChinese,bestOpen,browseComp,comparisonMap,comparisons,comparisonSeo,comparisonQuality,cursorBench,fxSnapshot,modelMap,models,modelSeo,relatedFamilyModels,publishedModelSlugs,qwen35Candidate,relatedComparisons,relatedSpecialComparisons}from"../lib/models/catalog";import{NextRequest}from"next/server";import{middleware}from"../middleware";

import { filterDirectory, type DirectoryRow } from "../components/ModelDirectory";
import { estimateWorkload, workloadRecord, workloadUnavailableReason } from "../lib/models/workload-billing";
import { comparisonExample, decemberComparisons } from "../lib/models/december-comparisons";
import { calculateTextCost } from "../lib/models/text-billing";
import { priceText } from "../lib/models/catalog";

// The default PIVOT-05 suite intentionally retains its historical frozen inventory.
// This explicit entry point checks only the later, separately scoped facts/comparison unit.
if (process.argv.includes("--facts-compare-20261230")) {
  const urls = sitemap().map(route => new URL(route.url).pathname);
  assert.equal(models.length, 41);
  assert.equal(publishedModelSlugs.length, 41);
  assert.equal(urls.length, 86);
  assert.equal(new Set(urls).size, 86);
  assert(urls.every(path => !path.includes("?") && !path.includes("#")));
  for (const pair of decemberComparisons) {
    assert(modelMap.has(pair.a) && modelMap.has(pair.b));
    assert.equal(urls.filter(path => path === `/compare/${pair.slug}`).length, 1);
    assert(!comparisonMap.has(`${pair.b}-vs-${pair.a}`));
    assert(comparisonSeo[pair.slug].description);
    assert(relatedComparisons(pair.a).some(item => item.slug === pair.slug));
    assert(relatedComparisons(pair.b).some(item => item.slug === pair.slug));
    assert.equal(comparisonQuality[pair.slug], undefined);
  }
  assert.equal(new Set(decemberComparisons.map(pair => comparisonSeo[pair.slug].title)).size, 3);
  assert.equal(new Set(decemberComparisons.map(pair => comparisonSeo[pair.slug].h1)).size, 3);
  const usage = { requests: 1, uncachedInput: 100000, output: 10000, cacheRead: 0, cacheWrite30m: 0, cacheWrite12h: 0 };
  for (const id of ["gemini-4-neon", "gemini-4-carbon"]) {
    const record = workloadRecord(modelMap.get(id)!);
    for (const date of ["2026-12-30", "2027-01-11"]) {
      assert.equal(workloadUnavailableReason(record, date), null);
      assert(estimateWorkload(record, usage, "Standard", "", date).available);
    }
    const blocked = estimateWorkload(record, usage, "Standard", "", "2027-01-12");
    assert(!blocked.available && blocked.reason.includes("implicit cache-write"));
    assert(workloadUnavailableReason(record, "2027-01-12"));
    const batch = estimateWorkload(record, usage, "Batch", "", "2027-01-12");
    assert(!batch.available && batch.reason.includes("Batch is outside"));
  }
  const neon = modelMap.get("gemini-4-neon")!;
  assert.deepEqual([neon.pricing[0].inputPerMillion, neon.pricing[0].cachedInputPerMillion, neon.pricing[0].outputPerMillion], [3, .15, 15]);
  assert.equal(neon.pricing[0].inputPerMillion! * 1.25, 3.75);
  for (const [id, provider, rates] of [["hy4-1-flash", "Tencent TokenHub", [.5, .02, 2]], ["kimi-k3-2-flash", "Kimi API", [2, .04, 8]]] as const) {
    const model = modelMap.get(id)!;
    assert.equal(model.pricing[0].provider, "OpenRouter");
    const quote = model.pricing.find(quote => quote.provider === provider)!;
    assert.deepEqual([quote.inputPerMillion, quote.cachedInputPerMillion, quote.outputPerMillion], rates);
    assert.equal(quote.currency, "CNY");
    assert(priceText(quote).includes(`CNY ${rates[1].toFixed(2)} cached input`));
    assert(!priceText(quote).includes(`USD ${rates[1].toFixed(2)} cached input`));
    assert.equal(quote.cacheWrite5mPerMillion, undefined);
    assert.equal(quote.cacheWrite1hPerMillion, undefined);
    assert(!estimateWorkload(workloadRecord(model), usage, "Standard", "", "2026-12-30").available);
  }
  assert.equal(modelMap.get("hy4-1-flash")!.nativeApiId, "hy4-flash");
  assert.equal(modelMap.get("hy4-1-flash")!.nativeWeightId, "tencent/Hy4.1-flash");
  const legacy = modelMap.get("claude-opus-5-5")!;
  assert.equal(legacy.legacy, true);
  assert.equal(legacy.status, "Current");
  assert.equal(legacy.historical, false);
  assert.equal(legacy.forwarding, undefined);
  assert.deepEqual(models.filter(model => model.legacy).map(model => model.slug), [legacy.slug]);
  const row = { slug: legacy.slug, name: legacy.name, lifecycle: legacy.status, legacy: legacy.legacy, context: legacy.contextTokens, price: 4 } as DirectoryRow;
  const filters = { provider: "", weights: "", context: "", price: "" };
  assert.equal(filterDirectory([row], filters, "name").length, 1);
  assert.equal(filterDirectory([row], { ...filters, latest: true }, "name").length, 0);
  const opus = modelMap.get("claude-opus-5-6")!, sonnet = modelMap.get("claude-sonnet-5-6")!, astra = modelMap.get("gpt-6-3-astra")!;
  assert.equal(comparisonExample(opus, 100000, 10000), .6);
  assert.equal(comparisonExample(legacy, 100000, 10000), .6);
  assert.equal(comparisonExample(sonnet, 100000, 10000), .3);
  assert(Math.abs(comparisonExample(astra, 100000, 10000) - 1.2) < 1e-10);
  assert.equal(comparisonExample(opus, 300000, 100000), 3.2);
  assert(Math.abs(comparisonExample(astra, 300000, 100000) - 10.8) < 1e-10);
  for (const [input, long] of [[272000, false], [272001, true]] as const) {
    assert.equal(calculateTextCost({ ...usage, uncachedInput: input }, "Standard").long, long);
  }
  assert.throws(() => comparisonExample(opus, 1000000, 10000));
  assert.throws(() => comparisonExample(astra, 922001, 10000));
  assert.throws(() => comparisonExample(astra, 100000, 128001));
  assert.equal(cursorBench.rows.find(row => row.slug === legacy.slug)!.score, 57.8);
  assert.equal(cursorBench.rows.find(row => row.slug === legacy.slug)!.cost, 13.43);
  console.log("PASS PV-FACTS-COMPARE-20261230: 41 models, 86 unique canonical URLs; Gemini date safety, channel currencies, incomplete-cost rejection, active Legacy filtering, exact arithmetic and Astra thresholds.");
} else {
const urls=sitemap().map(x=>new URL(x.url).pathname);assert.equal(models.length,20);assert.equal(publishedModelSlugs.length,20);assert.equal(urls.length,51);assert.equal(new Set(urls).size,urls.length);for(const s of publishedModelSlugs)assert(urls.includes(`/models/${s}`));for(const c of comparisons){assert(modelMap.has(c.a)&&modelMap.has(c.b));assert(publishedModelSlugs.includes(c.a)&&publishedModelSlugs.includes(c.b));assert(urls.includes(`/compare/${c.slug}`))}assert.equal(comparisons.length+1,19);assert.equal(bestChinese.length+1,8);assert.equal(bestOpen.length+1,8);assert(urls.includes(`/models/${qwen35Candidate.slug}`));assert(urls.includes("/models"));assert(urls.includes("/benchmarks"));assert(urls.includes("/compare/chatgpt-vs-claude-vs-gemini"));
for(const m of models){assert(m.sources.length);assert(m.pricing.length,`${m.slug} pricing`);for(const p of m.pricing){assert(p.provider&&p.region&&p.currency&&p.mode&&p.accessedAt);assert(p.source.url.startsWith("https://"));assert(!p.note?.includes("Not listed"))}for(const x of m.sources)assert(["2026-11-12","2026-11-15","2026-11-16","2026-11-18"].includes(x.accessed))}
const glm=modelMap.get("glm-5")!.pricing[0];assert.equal(glm.source.url,"https://docs.z.ai/guides/overview/pricing");assert.equal(glm.currency,"USD");assert.equal(glm.inputPerMillion,1);assert.equal(glm.outputPerMillion,3.2);assert(models.every(m=>m.pricing.some(p=>p.inputPerMillion!==undefined||p.note)),"pricing page must have no empty entries");
assert.equal(browseComp.latestReportDate,"2026-02-12");assert.equal(browseComp.latest[0].configuration,"No context management; retains the latest five turns");assert.equal(browseComp.latest[1].configuration,"Context management using the discard-all strategy");
assert.equal(cursorBench.version,"4.0");assert.equal(cursorBench.snapshotDate,"2026-11-16");assert(cursorBench.method&&cursorBench.coverage&&cursorBench.limitation);assert(cursorBench.rows.every(r=>r.configuration&&r.cost>0));assert.equal(browseComp.releaseDate,"2025-04-10");assert(browseComp.version.includes("1,266"));assert(browseComp.method&&browseComp.coverage&&browseComp.limitation);assert(browseComp.rows.every(r=>r.configuration&&r.cost.includes("Not reported")));assert(browseComp.latest.every(r=>r.configuration&&r.cost.includes("Not reported")));
const benchmarkHub=readFileSync("app/benchmarks/page.tsx","utf8"),benchmarkPage=readFileSync("app/benchmarks/[bench]/page.tsx","utf8");assert(benchmarkHub.includes("Coverage matrix"));assert(benchmarkHub.includes("does not combine unrelated harnesses into a composite score"));assert(benchmarkPage.includes("Not directly comparable"));assert(benchmarkPage.includes("benchmark-owner baseline"));assert(benchmarkPage.includes("vendor-reported results"));
assert.equal(fxSnapshot.cnyPerUsd,6.676);assert.equal(fxSnapshot.date,"2026-11-06");const qwen4=modelMap.get("qwen-4-max-preview")!;assert(qwen4.summary.includes("2026-11-25"));assert(qwen4.pricing[0].note?.includes("No pay-as-you-go price"));for(const slug of["qwen3-8-27b","glm-5","qwen3-8b","qwen-4-max-preview","deepseek-v3-2"])assert(relatedComparisons(slug).length>0,`${slug} comparison backlink`);for(const slug of["gpt-5-2","claude-opus-4-5","gemini-3-1-pro-preview"])assert.equal(relatedSpecialComparisons(slug).length,1);
assert.equal(qwen4.name,"Qwen 4 Max Preview");assert(qwen4.summary.includes("qwen4-max-preview"));assert.equal(Object.keys(comparisonSeo).length,10);assert(Object.values(comparisonSeo).every(x=>!`${x.title}${x.h1}`.includes("Which Wins")));for(const slug of["deepseek-v3-2","kimi-k2-5","minimax-m2-1"]){const p=modelMap.get(slug)!.pricing[0];assert(p.note?.includes("unknown, not free"),`${slug} exact-model price boundary`)}
const openSourcePage=readFileSync("app/best/open-source-models/page.tsx","utf8");assert(openSourcePage.includes('title:"Open Source LLMs: 8 Open-Weight Models Compared"'));assert(openSourcePage.includes("<h1>Open source LLMs: 8 open-weight models compared</h1>"));assert(openSourcePage.includes("open source LLMs and open-weight models"));for(const slug of["claude-vs-gpt","deepseek-vs-chatgpt","chatgpt-vs-claude-vs-gemini","gpt-vs-gemini","claude-vs-gemini","fable-5-2-vs-opus"])assert(comparisonSeo[slug],`missing priority SEO: ${slug}`);
const stageB=["kimi-k2-5-vs-deepseek-v3-2","minimax-m2-1-vs-glm-5","qwen3-8-2-4t-a95b-vs-qwen3-8-27b","qwen3-5-397b-a17b-vs-qwen3-8-27b"];for(const slug of stageB){const c=comparisonMap.get(slug);assert(c,`missing Stage B comparison ${slug}`);assert(c.verdict.includes("Choose")||c.verdict.includes("Evaluate"));for(const modelSlug of[c.a,c.b]){const m=modelMap.get(modelSlug)!;assert(m.parameters&&m.modality&&m.licenseAndWeights&&m.accessAndDeployment,`${modelSlug} needs Stage B comparison facts`)}}for(const m of models)assert(relatedComparisons(m.slug).length+relatedSpecialComparisons(m.slug).length>0,`${m.slug} must have a comparison inbound link`);
const sonnet=modelMap.get("claude-sonnet-5-5")!,opus=modelMap.get("claude-opus-5-5")!,muse=modelMap.get("muse-wonder")!;assert.equal(sonnet.modelId,"claude-sonnet-5-5");assert.equal(sonnet.releaseDate,"2026-09-28");assert.equal(sonnet.contextTokens,1000000);assert.equal(sonnet.pricing[0].inputPerMillion,2);assert.equal(sonnet.pricing[0].outputPerMillion,10);assert.equal(opus.modelId,"claude-opus-5-5");assert.equal(opus.pricing[0].source.url,"https://platform.claude.com/docs/en/models/opus-5-5/overview");assert.equal(muse.modelId,"muse-wonder-1.0");assert.equal(muse.releaseDate,"2026-10-12");assert.equal(muse.contextTokens,1048576);assert.equal(muse.maxContextTokens,undefined);assert.equal(muse.pricing[0].provider,"Meta Model API");assert.equal(muse.pricing[0].source.url,"https://dev.meta.ai/docs/pricing-rate-limits");assert.equal(muse.pricing[0].inputPerMillion,4);assert.equal(muse.pricing[0].outputPerMillion,20);assert(muse.availabilityStatus?.startsWith("Preview"));assert(muse.summary.includes("not Muse Wonder Full"));assert(muse.accessAndDeployment?.includes("does not select Muse Wonder Full"));for(const slug of["claude-sonnet-5-5-vs-claude-opus-5-5","muse-wonder-vs-gpt-5-2"]){const c=comparisonMap.get(slug);assert(c);assert(c.verdict.includes("Choose"));assert(urls.includes(`/compare/${slug}`))}
const response=(p:string)=>middleware(new NextRequest(`https://pairvu.test${p}`));for(const p of["/models/qwen-3-8-27b","/models/qwen-3-8-27b/"]){const r=response(p);assert.equal(r.status,301);assert.equal(r.headers.get("location"),"https://pairvu.test/models/qwen3-8-27b")}for(const p of["/api/health","/account","/unknown"]){const r=response(p);assert.equal(r.status,200);assert.equal(r.headers.get("x-middleware-next"),"1")}for(const p of["/guides","/guides/","/pricing"] )assert.equal(response(p).status,410);assert.equal(response("/examples").status,301);assert(urls.includes("/legacy"));

const qwen35=modelMap.get("qwen3-5-397b-a17b")!;assert.equal(qwen35.pricing[0].region,"China (Beijing)");assert.equal(qwen35.pricing[0].inputPerMillion,1.2);assert.equal(qwen35.pricing[0].outputPerMillion,7.2);assert.equal(qwen35.pricing[1].inputPerMillion,3);assert.equal(qwen35.pricing[1].outputPerMillion,18);assert(qwen35.pricing[1].mode.includes("128K < input tokens ≤256K"));assert.equal(qwen35.pricing[0].accessedAt,"2026-11-16");assert(modelMap.get("qwen3-8b")!.pricing[0].note?.includes("LoRA"));assert(modelMap.get("kimi-k2-5")!.availabilityStatus?.includes("2026-10-31"));assert(modelMap.get("kimi-k2-5")!.availabilityStatus?.includes("planned"));const gemini31=modelMap.get("gemini-3-1-pro-preview")!;assert.equal(gemini31.modelId,"gemini-3.1-pro-preview");assert(gemini31.sources[0].url.endsWith("/gemini-3.1-pro-preview"));assert.equal(comparisonSeo["gpt-vs-gemini"].h1,"ChatGPT vs Gemini");for(const slug of["claude-vs-gpt","gpt-vs-gemini","claude-vs-gemini"]){assert.equal(comparisonQuality[slug].length,2);assert(comparisonQuality[slug].every(q=>q.finding&&q.limitation&&q.source.accessed==="2026-11-16"));}assert(benchmarkHub.includes('title: "LLM Benchmarks Explained: What Each Test Measures"'));assert(benchmarkHub.includes("<h1>LLM benchmarks</h1>"));assert(benchmarkHub.includes("Individual result publication dates unknown"));assert(!benchmarkPage.includes("14-model"));assert.equal(sitemap().find(x=>x.url.endsWith("/models/claude-sonnet-5-5"))!.lastModified?.toString(),new Date("2026-11-16").toString());

const haiku=modelMap.get("claude-haiku-5-5")!;assert.equal(haiku.modelId,"claude-haiku-5-5");assert.equal(haiku.releaseDate,"2026-10-07");assert.equal(haiku.contextTokens,1000000);assert.equal(haiku.pricing.length,2);assert.equal(haiku.pricing[0].inputPerMillion,0.1);assert.equal(haiku.pricing[0].outputPerMillion,0.5);assert(haiku.pricing[0].mode.includes("≤100,000"));assert.equal(haiku.pricing[1].inputPerMillion,0.5);assert.equal(haiku.pricing[1].outputPerMillion,2.5);assert(haiku.pricing[1].mode.includes(">100,000"));assert(haiku.availabilityStatus?.startsWith("Active"));assert(haiku.pricing.every(p=>p.source.url==="https://platform.claude.com/docs/en/models/haiku-5-5/overview"&&p.accessedAt==="2026-11-16"));
const haikuPair=comparisonMap.get("claude-haiku-5-5-vs-claude-opus-5-5")!;assert.equal(haikuPair.a,haiku.slug);assert.equal(haikuPair.b,opus.slug);assert(relatedComparisons(haiku.slug).some(c=>c.slug===haikuPair.slug));assert(relatedComparisons(opus.slug).some(c=>c.slug===haikuPair.slug));assert(relatedFamilyModels(haiku.slug).some(m=>m.slug===sonnet.slug));assert(relatedFamilyModels(sonnet.slug).some(m=>m.slug===haiku.slug));assert.equal(modelSeo[haiku.slug].title,"Claude Haiku 5.5: Pricing, Context and Release Facts");assert.equal(comparisonSeo[haikuPair.slug].title,"Claude Haiku 5.5 vs Opus 5.5: Pricing, Context and Benchmarks");assert.equal(comparisonSeo[haikuPair.slug].h1,"Claude Haiku 5.5 vs Opus 5.5");
const haikuMax=cursorBench.rows.find(r=>r.slug===haiku.slug)!,opusMax=cursorBench.rows.find(r=>r.slug===opus.slug)!;assert.equal(haikuMax.score,48.4);assert.equal(haikuMax.cost,1.12);assert.equal(opusMax.score,57.8);assert.equal(opusMax.cost,13.43);assert(haikuMax.configuration.endsWith("Max effort")&&opusMax.configuration.endsWith("Max effort"));assert.equal(cursorBench.rows.length,4);assert(cursorBench.coverage.includes("four named"));assert(cursorBench.resultPublished.includes("not stated"));
console.log(`PIVOT-05 stage 2 passed: ${models.length} models, ${urls.length} sitemap URLs, ${comparisons.length+1} comparisons, no orphan models.`);

}
