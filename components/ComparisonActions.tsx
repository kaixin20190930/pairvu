import Link from "next/link";
import { type CatalogEntry } from "@/lib/models/identity";
import { selectionFor } from "./PairSelector";

/** Carry the public model selection into the tools without assuming a live baseline. */
export function ComparisonActions({ entries }: { entries: CatalogEntry[] }) {
  const retiring = entries.filter(model => model.historical || model.lifecycle === "Deprecated");
  if (retiring.length) return <div className="comparison-next">
    <p>{retiring.map(model => model.name).join(", ")} {retiring.length === 1 ? "is" : "are"} historical, retiring or forwarded. Review replacement options before planning a new comparison.</p>
    <div className="switch-actions">{retiring.map(model => <Link className="primary-link-button" key={model.slug} href={`/compare?replacement=${model.slug}#tasks`}>Find a replacement for {model.name}</Link>)}</div>
  </div>;

  const ids = entries.map(model => model.slug).join(",");
  const selection = selectionFor({ models: ids });
  if (selection.error) return <div className="comparison-next"><p>{selection.error}</p><Link href="/compare#pair-heading">Choose comparison models</Link></div>;

  const target = `/compare?models=${ids}`;
  return <div className="comparison-next">
    <p>Plan your own comparison. {entries[0].name} is the suggested cost baseline, and you can change the selection. {entries.every(model => model.task === "Decision") ? "The text-token estimator cannot price structured decision requests; use the decision pricing evidence on this page as well." : "Unsupported or missing tariffs remain unavailable in the estimator."}</p>
    <div className="switch-actions">
      <Link className="primary-link-button" href={`${target}#workload-cost`}>Estimate cost for these models</Link>
      <Link href={`${target}#switch-check`}>Try Switch Check</Link>
    </div>
  </div>;
}
