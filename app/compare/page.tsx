import type { Metadata } from "next";
import Link from "next/link";
import { SwitchCheck } from "@/components/SwitchCheck";
import { SupportContact } from "@/components/SupportContact";
import { MigrationReportExample } from "@/components/MigrationReportExample";
import { WorkloadCostEstimator } from "@/components/WorkloadCostEstimator";
import { workloadRecord, workloadUnavailableReason } from "@/lib/models/workload-billing";
import { taskRecord } from "@/lib/models/task-choices";
import { PairSelector, comparisonCost, selectionFor, type PairQuery } from "@/components/PairSelector";
import { TaskChoices } from "@/components/TaskChoices";
import { comparisons, modelMap, models } from "@/lib/models/catalog";

const baseMetadata: Metadata = {
  title: "Compare AI models",
  description: "Evidence-linked AI model comparisons for pricing, context and benchmarks.",
  alternates: { canonical: "/compare" },
};
export async function generateMetadata({ searchParams }: { searchParams: Promise<PairQuery> }): Promise<Metadata> {
  const query = await searchParams;
  return { ...baseMetadata, robots: { index: Object.keys(query).length === 0, follow: true } };
}

export default async function Page({ searchParams }: { searchParams: Promise<PairQuery> }) {
  const query = await searchParams;
  const selection = selectionFor(query);
  const selected = selection.error ? [] : selection.ids.filter(Boolean);
  const initialCurrent = !selection.error && typeof query.replacement === "string" ? query.replacement : "";
  const entries = selected.map(id => modelMap.get(id)!);
  const planningModels = entries.map(m => m.name);
  const selectionKey = [initialCurrent, ...selected].join(",");
  const workload = models.map(workloadRecord);
  const supported = workload.filter(m => !workloadUnavailableReason(m)).map(m => m.id);
  const costLabel = entries.length ? comparisonCost(entries).label
    : initialCurrent && !supported.includes(initialCurrent) ? null : "Estimate cost";
  return <main className="model-shell compare-page">
    <h1>Compare AI models</h1>
    <p className="lede">{planningModels.length ? planningModels.join(" · ") : "Choose models by their published facts or start with your own results."}</p>
    <nav className="compare-paths" aria-label="Comparison tools">
      <div>
        <strong>Model selection</strong>
        <a href="#pair-heading">Pick models</a>
        <a href="#tasks">Choose by task</a>
      </div>
      <div>
        <strong>Workload costs</strong>
        {costLabel ? <a href="#workload-cost">{costLabel}</a> : <Link href="/llm-pricing">Pricing evidence</Link>}
      </div>
      <div>
        <strong>Validation</strong>
        <a href="#switch-check">Verify with Switch Check</a>
        <a href="#migration-report">Example report</a>
      </div>
      <div>
        <strong>Research</strong>
        <a href="#comparisons">Published comparisons</a>
      </div>
    </nav>
    <SupportContact/>
    <PairSelector query={query}/>
    <TaskChoices key={`tasks-${selectionKey}`} records={models.map(taskRecord)} supported={supported} selected={selected} initialCurrent={initialCurrent}/>
    {selected.some(id => modelMap.get(id)?.restrictedAccess) && <p className="note">Invitation-only previews are excluded from cost estimates. Their public rates are unconfirmed.</p>}
    <WorkloadCostEstimator key={`cost-${selectionKey}`} records={workload} initialBaseline={initialCurrent || (entries[0]?.restrictedAccess ? "" : selected[0])}
      initialModels={selected.filter(id => !modelMap.get(id)?.restrictedAccess)} reportHref="#migration-report"/>
    <SwitchCheck planningModels={planningModels}/>
    <MigrationReportExample/>
    <h2 id="comparisons">Published comparisons</h2>
    <div className="card-grid">
      {comparisons.map(c => {
        const a = modelMap.get(c.a)!, b = modelMap.get(c.b)!;
        return <Link className="model-card" href={`/compare/${c.slug}`} key={c.slug}>
          <span>{a.provider} vs {b.provider}</span><strong>{a.name} vs {b.name}</strong>
          <p>{a.pricing[0].decisionOnly ? "Decision Index, hosted costs and GPU requirements."
            : c.slug === "gemini-4-argon-vs-gemini-4-carbon" ? "Historical Argon comparison · Carbon routing and billing."
            : c.slug === "qwen-4-max-preview-vs-gpt-5-2" ? "Retired preview · historical comparison and dated quotes."
            : "Context, token pricing, release facts, and a scoped choice guide."}</p>
        </Link>;
      })}
      <Link className="model-card" href="/compare/chatgpt-vs-claude-vs-gemini"><span>Fixed three-model view</span>
        <strong>ChatGPT vs Claude vs Gemini</strong><p>GPT-5.2, Claude Opus 4.5, and Gemini 3.1 Pro Preview.</p>
      </Link>
    </div>
    <h2>Other decision views</h2>
    <div className="pill-links"><Link href="/leaderboard">Model matrix</Link><Link href="/llm-pricing">Pricing</Link><Link href="/best/open-source-models">Open models</Link></div>
  </main>;
}
