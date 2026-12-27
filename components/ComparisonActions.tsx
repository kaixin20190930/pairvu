import Link from "next/link";
import { type CatalogEntry } from "@/lib/models/identity";
import { comparisonCost, selectionFor } from "./PairSelector";

/** Preserve the public comparison order, even when only one tariff is supported. */
export function ComparisonActions({ entries }: { entries: CatalogEntry[] }) {
  const { retiring, label, note } = comparisonCost(entries);
  if (retiring.length) return <div className="comparison-next">
    <p>{note}</p>
    <div className="switch-actions">{retiring.map(model => <a className="primary-link-button" key={model.slug} href={`/compare?replacement=${model.slug}#tasks`}>Find a replacement for {model.name}</a>)}</div>
  </div>;

  const ids = entries.map(model => model.slug).join(",");
  const selection = selectionFor({ models: ids });
  if (selection.error) return <div className="comparison-next"><p>{selection.error}</p><a href="/compare#pair-heading">Choose comparison models</a></div>;

  const target = `/compare?models=${ids}`;
  return <div className="comparison-next">
    <p>{note}</p>
    <div className="switch-actions">
      {label ? <a className="primary-link-button" href={`${target}#workload-cost`}>{label}</a> : <Link href="/llm-pricing">Review API pricing</Link>}
      <a href={`${target}#switch-check`}>Try Switch Check</a>
    </div>
  </div>;
}
