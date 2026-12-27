import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { SiteHeader } from "../components/SiteHeader";
import HomePage from "../app/page";
import DirectoryPage from "../app/models/page";
import PricingPage from "../app/llm-pricing/page";
import ModelProfile from "../app/models/[slug]/page";
import { anonymousDecision } from "../components/SwitchReview";
import { SwitchDecision } from "../components/SwitchCheck";
import ComparePage, { generateMetadata } from "../app/compare/page";
import StaticComparison, { generateMetadata as staticMetadata } from "../app/compare/[slug]/page";
import FixedComparison from "../app/compare/chatgpt-vs-claude-vs-gemini/page";
import sitemap from "../app/sitemap";
import { selectionFor, type PairQuery } from "../components/PairSelector";
import { comparisons, modelMap } from "../lib/models/catalog";
import { estimateWorkload, monthlyDifference, workloadRecord, workloadUnavailableReason } from "../lib/models/workload-billing";
import { fictionalSwitchTemplate, parseSwitchRun } from "../lib/models/switch-check-input";
import { buildSwitchReport, emptySwitchGates, fictionalSwitchNotice, sanitizedSwitchReport } from "../lib/models/switch-check";

const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const render = (page: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}>{page}</AppRouterContext.Provider>);
const staticHtml = async (slug: string) => render(await StaticComparison({ params: Promise.resolve({ slug }) }));
const dynamicHtml = async (query: PairQuery) => render(await ComparePage({ searchParams: Promise.resolve(query) }));

async function main() {
  const home = render(HomePage());
  for (const href of ["/models", "/compare", "/compare#switch-check", "/compare#tasks"]) assert.ok(home.includes(`href="${href}"`));
  assert.ok(home.indexOf('href="/compare#tasks"') < home.indexOf("Published comparisons"));
  const directory = render(DirectoryPage());
  for (const model of modelMap.values()) {
    assert.ok(directory.includes(`data-model="${model.slug}"`) && directory.includes(`href="/models/${model.slug}"`));
    assert.ok(directory.includes(`href="${model.pricing[0].source.url.replaceAll("&", "&amp;")}"`));
  }
  for (const slug of ["gpt-6-3-astra", "gemini-decision-2", "deepseek-v3-2", "gpt-ada", "gemini-4-argon", "qwen-4-max-preview"]) {
    const profile = render(await ModelProfile({ params: Promise.resolve({ slug }) }));
    const model = modelMap.get(slug)!;
    assert.equal(profile.includes(">Add to comparison</button>"), !(model.restrictedAccess || model.historical || model.lifecycle === "Deprecated"), slug);
    assert.equal(profile.includes(`href="/compare?replacement=${slug}#tasks"`), !model.restrictedAccess, slug);
  }
  for (const path of ["/", "/compare"]) {
    const header = render(<PathnameContext.Provider value={path}><SiteHeader/></PathnameContext.Provider>);
    for (const href of ["/compare", "/models", "/benchmarks", "/leaderboard", "/llm-pricing", path === "/compare" ? "#switch-check" : "/compare#switch-check"]) {
      assert.ok(header.includes(`href="${href}"`), href);
    }
  }
  const coverage = { full: 0, partial: 0, unavailable: 0, replacement: 0 };
  for (const { slug, a, b } of comparisons) {
    const html = await staticHtml(slug);
    const entries = [modelMap.get(a)!, modelMap.get(b)!];
    const retiring = entries.find(m => m.historical || m.lifecycle === "Deprecated");
    if (retiring) {
      coverage.replacement++;
      assert.ok(html.includes(`href="/compare?replacement=${retiring.slug}#tasks"`), slug);
      assert.ok(!html.includes("#workload-cost"), slug);
      continue;
    }
    const supported = entries.filter(m => !workloadUnavailableReason(workloadRecord(m)));
    const target = `/compare?models=${a},${b}`;
    assert.ok(html.includes(`href="${target}#switch-check"`), slug);
    assert.equal(html.includes(`href="${target}#workload-cost"`), supported.length > 0, slug);
    if (supported.length === 2) {
      coverage.full++;
      assert.ok(html.includes("Estimate cost differences"), slug);
    } else if (supported.length === 1) {
      coverage.partial++;
      assert.ok(html.includes(`Estimate cost for ${supported[0].name} only`), slug);
    } else {
      coverage.unavailable++;
      assert.ok(html.includes("Review API pricing"), slug);
    }
  }
  const fixed = render(FixedComparison());
  assert.ok(fixed.includes("/compare?replacement=claude-opus-4-5#tasks") && !fixed.includes("#workload-cost"));
  coverage.replacement++;
  assert.deepEqual(coverage, { full: 8, partial: 5, unavailable: 13, replacement: 4 });

  const active = [
    ["qwen3-5-397b-a17b-vs-qwen3-8-27b", "qwen3-5-397b-a17b,qwen3-8-27b"],
    ["gpt-6-3-astra-vs-gpt-6-2-sol", "gpt-6-3-astra,gpt-6-2-sol"],
    ["gemini-decision-2-vs-nemotron-3-5-decision", "gemini-decision-2,nemotron-3-5-decision"],
    ["claude-vs-gpt", "claude-opus-5-5,gpt-6-2-astra"],
    ["gpt-6-luna-vs-gpt-6-2-sol", "gpt-6-luna,gpt-6-2-sol"],
  ];
  for (const [slug, ids] of active) {
    assert.equal((await staticMetadata({ params: Promise.resolve({ slug }) })).alternates?.canonical, `/compare/${slug}`);
    const dynamic = await dynamicHtml({ models: ids });
    assert.ok(dynamic.includes(`data-comparison-result="${ids}"`));
    assert.ok(dynamic.includes('id="workload-cost"') && dynamic.includes('id="switch-check"'));
    for (const anchor of ["pair-heading", "tasks", "workload-cost", "switch-check", "migration-report"]) {
      assert.ok(dynamic.includes(`href="#${anchor}"`) && dynamic.includes(`id="${anchor}"`));
    }
    const actions = dynamic.split('aria-label="Next steps for this selection">')[1].split("</nav>")[0];
    const supported = ids.split(",").map(id => modelMap.get(id)!).filter(m => !workloadUnavailableReason(workloadRecord(m)));
    assert.equal(actions.includes('href="#workload-cost"'), supported.length > 0, slug);
    if (supported.length === 1) assert.ok(actions.includes(`Estimate cost for ${supported[0].name} only`));
    if (ids.startsWith("gpt-6-luna,")) {
      const tasks = dynamic.split('class="task-next">')[1].split('class="task-results"')[0];
      assert.ok(tasks.includes("GPT-6 Luna is outside the task shortlist") && tasks.includes("GPT-6.2 Sol is outside the task shortlist"));
      assert.ok(!tasks.includes("#pair-heading") && !tasks.includes("#workload-cost"));
    }
    assert.ok(dynamic.includes("Selected catalog models for planning"));
    assert.ok(dynamic.includes("Run a sample comparison"));
    assert.ok(!dynamic.includes("Fictional example · No models were called"));
  }
  const astra = "gpt-6-3-astra", sol = "gpt-6-2-sol";
  const pair = await dynamicHtml({ models: `${astra},${sol}` });
  const overview = pair.split('class="difference-summary"')[1].split('class="comparison-results"')[0];
  for (const fact of ["1,050,000 context tokens", "GPT-6.2 Sol lists USD 6 less", "USD 30 less", "Test GPT-6.3 Astra first",
    "Copy public link", "Copy anonymous summary"]) assert.ok(overview.includes(fact), fact);
  assert.ok(pair.includes('class="task-priority"') && pair.includes("Evaluate first among your picks"));
  const mixed = await dynamicHtml({ models: `gemini-decision-2,${sol}` });
  assert.ok(mixed.includes("Structured decisions and generated text serve different tasks"));
  assert.ok(!mixed.includes("Where to start with these models"));
  for (const page of [pair, render(PricingPage())]) {
    const estimate = page.split('id="workload-cost"')[1].split("</section>")[0];
    assert.ok(estimate.includes("Quick estimate") && estimate.includes("Advanced"));
    for (const field of ["requests", "uncachedInput", "output", "confirmStandard"]) assert.ok(estimate.includes(`name="${field}"`));
    assert.ok(!estimate.includes('name="cacheRead"') && !estimate.includes('class="workload-totals"'));
  }
  const workload = { requests: 1000, uncachedInput: 1000, output: 200, cacheRead: 0, cacheWrite30m: 0, cacheWrite12h: 0 };
  const estimate = (id: string, requests = workload.requests) => estimateWorkload(workloadRecord(modelMap.get(id)!), { ...workload, requests }, "Standard");
  const a = estimate(astra), b = estimate(sol);
  assert.ok(a.available && b.available && a.monthly === 16 && b.monthly === 4);
  assert.deepEqual(monthlyDifference(a, b), { amount: -12, percent: -75 });
  assert.deepEqual(monthlyDifference(b, a), { amount: 12, percent: 300 });
  assert.equal(monthlyDifference(estimate(astra, 0), estimate(sol, 0))?.percent, null);
  assert.equal(monthlyDifference(estimate("deepseek-v3-2"), b), null);
  const legacy = await dynamicHtml({ a: "gpt-6-luna", b: "gpt-6-2-sol" });
  assert.ok(legacy.includes('data-comparison-result="gpt-6-luna,gpt-6-2-sol"'));
  assert.ok(selectionFor({ replacement: "gpt-ada" }).error);
  const restricted = await dynamicHtml({ models: "gpt-ada,gpt-6-luna" });
  const baselineOptions = restricted.split("Baseline model (optional)<select>")[1].split("</select>")[0];
  assert.ok(baselineOptions.includes('<option value="" selected="">Choose a model</option>'));
  const historical = [
    ["qwen-4-max-preview-vs-gpt-5-2", "qwen-4-max-preview"],
    ["gemini-4-argon-vs-gemini-4-carbon", "gemini-4-argon"],
  ];
  for (const [slug, retired] of historical) {
    const html = await staticHtml(slug);
    assert.ok(html.includes(`/compare?replacement=${retired}#tasks`));
    assert.ok(!html.includes(`href="/compare?models=${retired},`));
    assert.ok((await dynamicHtml({ replacement: retired })).includes(`data-replacement-entry="${retired}"`));
  }
  const missing = await dynamicHtml({ models: "deepseek-v3-2,gpt-live-1-2" });
  assert.ok(missing.includes("Hosted price unknown") && missing.includes("A text-token workload cannot estimate this tariff"));
  const decision = await dynamicHtml({ models: active[2][1] });
  assert.ok(decision.includes("Decision-only API. Its billed input and structured decisions do not use this text generation tariff."));
  for (const query of [{ models: "unknown,gpt-6-2-sol" }, { models: "gpt-6-2-sol,gpt-6-2-sol" }, { models: "gemini-4-argon,gemini-4-carbon" }]) {
    assert.ok(selectionFor(query).error);
    const invalid = await dynamicHtml(query);
    assert.ok(!invalid.includes("data-comparison-result=") && !invalid.includes("Copy public link"));
  }
  assert.equal(selectionFor({ models: "gpt-6-3-astra,gpt-6-2-sol,gpt-6-2-astra,gpt-6-luna,gpt-6-1-terra" }).ids.length, 5);
  assert.deepEqual((await generateMetadata({ searchParams: Promise.resolve({}) })).robots, { index: true, follow: true });
  assert.equal((await generateMetadata({ searchParams: Promise.resolve({ models: active[0][1] }) })).alternates?.canonical, "/compare");
  assert.deepEqual((await generateMetadata({ searchParams: Promise.resolve({ models: active[0][1] }) })).robots, { index: false, follow: true });
  const urls = sitemap().map(route => route.url);
  assert.equal(urls.length, 83);
  assert.equal(new Set(urls).size, 83);
  assert.ok(urls.every(url => !url.includes("?") && !url.includes("#")));

  assert.ok("error" in parseSwitchRun("{"));
  const baseline = parseSwitchRun(JSON.stringify(fictionalSwitchTemplate("baseline")));
  const candidate = parseSwitchRun(JSON.stringify(fictionalSwitchTemplate("candidate")));
  assert.ok("run" in baseline && "run" in candidate);
  const report = buildSwitchReport(baseline.run, candidate.run, emptySwitchGates);
  assert.equal(report.baseline?.qualified, 2);
  assert.equal(report.candidate.qualified, 2);
  assert.equal(report.baseline?.attempted, 3);
  assert.equal(report.candidate.attempted, 3);
  assert.ok(Math.abs(report.baseline!.totalCost! - .024) < 1e-10);
  assert.ok(Math.abs(report.candidate.totalCost! - .009) < 1e-10);
  assert.equal(report.rows[1].outcome, "new-failure");
  assert.equal(report.rows[2].outcome, "improved");
  assert.equal(report.decision, "defer");
  assert.equal(report.costComparable, false);
  assert.deepEqual(report.gates, emptySwitchGates);
  const reportHtml = render(<SwitchDecision report={report} sample importedTemplate={false} onFilter={() => {}}/>);
  for (const text of [fictionalSwitchNotice, "Defer change and retest", "Known blockers", "Next step", "Review new issues",
    "Baseline 2/3", "Candidate 2/3", "Case 2", "Case 3", "USD 0.024", "USD 0.009", "62.5% lower in this example", "cannot establish comparable savings"]) {
    assert.ok(reportHtml.includes(text), text);
  }
  assert.ok(reportHtml.indexOf("Known blockers") < reportHtml.indexOf("Missing evidence"));
  const imported = render(<SwitchDecision report={report} sample={false} importedTemplate onFilter={() => {}}/>);
  assert.ok(imported.includes("Unverified template totals") && !imported.includes("62.5% lower"));
  assert.ok(reportHtml.includes('class="switch-story"') && reportHtml.includes("order number") && reportHtml.includes("No second run has occurred"));
  assert.ok(!imported.includes("switch-story"));
  const demo = anonymousDecision(report, true, false);
  assert.ok(demo.includes("Built-in fictional example") && demo.includes("New content failures 1") && demo.includes("Improved 1"));
  assert.ok(anonymousDecision(report, false, true).includes("Unverified template import"));

  const altered = structuredClone(candidate.run);
  altered.cases[0].inputHash = "SENTINEL-input";
  Object.assign(altered.cases[1].attempts[0], { status: "network", parsed: false, delivered: false });
  Object.assign(altered.cases[1], { qualified: "unknown", critical: "unknown", reason: "SENTINEL-reason" });
  altered.cases[2].evidence = "SENTINEL-evidence";
  const local = buildSwitchReport(baseline.run, altered, { ...emptySwitchGates, maxCost: 777.1234 }, altered.cases[1].scenario);
  const localHtml = render(<SwitchDecision report={local} sample={false} importedTemplate={false} onFilter={() => {}}/>);
  assert.ok(localHtml.includes("Run or delivery issue") && localHtml.includes("Unaligned cases") && !localHtml.includes("switch-story"));
  const summary = anonymousDecision(local, false, false);
  for (const phrase of ["Local results", "one declared scenario", "New content failures 0", "Run or delivery issues 1", "Unaligned 1"]) assert.ok(summary.includes(phrase), phrase);
  const singleReport = buildSwitchReport(undefined, altered);
  const single = anonymousDecision(singleReport, false, false);
  assert.ok(single.includes("Single candidate only") && single.includes("No comparative savings") && !single.includes("Baseline 2/3"));
  assert.ok(!render(<SwitchDecision report={singleReport} sample={false} importedTemplate={false} onFilter={() => {}}/>).includes("switch-story"));
  for (const text of [demo, summary, single]) {
    for (const term of ["SENTINEL", "fictional-", ".024", ".009", "777.1234"]) assert.ok(!text.includes(term), term);
  }
  const output = sanitizedSwitchReport(report, null, "fictional-example");
  assert.ok("fictionalExample" in output);
  assert.equal(output.fictionalExample, true);
  assert.equal(output.exampleNotice, fictionalSwitchNotice);
  const templateOutput = sanitizedSwitchReport(report, null, "unverified-template");
  assert.ok("templateSourceUnverified" in templateOutput);
  assert.equal(templateOutput.templateSourceUnverified, true);
  assert.ok(!("fictionalExample" in sanitizedSwitchReport(report)));
  for (const term of ["fictional-model-", "fictional-case-", "fictional-input-", "fictional-config-", "fictional-scenario", "fictional-attempt-"]) assert.ok(!JSON.stringify(output).includes(term));
  console.log("PASS: public comparison summary, quick defaults, workload differences, directory sources and profile actions, 30 comparison CTAs (8 full, 5 partial, 13 unavailable, 4 replacement), selection guards, 83 canonical routes, Switch Check guidance, anonymous decisions and fictional report/export.");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
