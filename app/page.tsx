import type { Metadata } from "next";
import Link from "next/link";
import { ModelTable } from "@/components/ModelTable";
import { comparisons, modelMap, publishedModelSlugs } from "@/lib/models/catalog";

export const metadata: Metadata = {
  title: "AI model comparison with sources",
  description: "Compare AI models by pricing, context, benchmarks and original sources.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <main>
    <section className="hero-models">
      <div>
        <h1>Choose a model. Test the switch.</h1>
        <p className="lede">Check published prices and limits, then compare your own results before changing a workflow.</p>
        <nav className="home-paths" aria-label="Model decision tools">
          <Link href="/compare#tasks"><strong>Choose by task</strong><span>Find a model for your workload or replace a current one.</span></Link>
          <Link href="/models"><strong>Explore models</strong><span>Find a model by provider, context or price.</span></Link>
          <Link href="/compare"><strong>Compare models</strong><span>Choose two to five models and estimate text costs.</span></Link>
          <Link href="/compare#switch-check"><strong>Verify your results</strong><span>Try a fictional sample or review two local JSON files in Switch Check.</span></Link>
        </nav>
      </div>
      <div className="quick-compare">
        <h2>Published comparisons</h2>
        {comparisons.slice(0, 6).map(c => {
          const a = modelMap.get(c.a)!, b = modelMap.get(c.b)!;
          return <Link key={c.slug} href={`/compare/${c.slug}`}>{a.name}<span>vs</span>{b.name}</Link>;
        })}
      </div>
    </section>
    <section className="model-shell home-section">
      <h2>Model facts at a glance</h2>
      <ModelTable subset={publishedModelSlugs.filter(slug => slug !== "qwen-4-max-preview")}/>
      <div className="entry-grid">
        <Link href="/compare"><strong>Comparisons</strong><span>Read side-by-side pricing and context notes.</span></Link>
        <Link href="/models"><strong>Models</strong><span>Check versions, access and original sources.</span></Link>
        <Link href="/benchmarks"><strong>Benchmarks</strong><span>Review scores and test conditions.</span></Link>
        <Link href="/leaderboard"><strong>Leaderboard</strong><span>Browse results by benchmark and configuration.</span></Link>
        <Link href="/llm-pricing"><strong>Pricing</strong><span>Check published rates and billing conditions.</span></Link>
        <Link href="/best/open-source-models"><strong>Best lists</strong><span>Review shortlists and selection criteria.</span></Link>
      </div>
    </section>
  </main>;
}
