import { channelText } from "@/lib/models/identity";
import Link from "next/link";
import { formatTokens, models, priceText, publishedModelSlugs } from "@/lib/models/catalog";

export function ModelTable({ subset, showSources=false }: { subset?: string[]; showSources?:boolean }) {
  const allowed = new Set(subset ?? publishedModelSlugs);
  const rows = models.filter((model) => allowed.has(model.slug));
  return <div className="table-wrap"><table className="model-table"><thead><tr><th>Model</th><th>Developer · family</th><th>Context</th><th>Listed price snapshot / 1M</th><th>Weights</th></tr></thead><tbody>{rows.map((model) => <tr key={model.slug}><th><Link href={`/models/${model.slug}`}>{model.name}</Link>{model.pricing[0].decisionOnly && <span className="note"> · Decision model</span>}{model.lifecycle === "Deprecated" && model.lifecycleSource && <span className="note"> · {model.availabilityStatus} <a href={model.lifecycleSource.url}>Policy</a> · checked {model.lifecycleSource.accessed}</span>}{model.slug === "qwen-4-max-preview" && <span className="note"> · Retired preview · historical record</span>}</th><td>{model.developer.name} · {model.family.name}<p className="note">{channelText(model)}</p></td><td>{formatTokens(model.contextTokens)}</td><td>{priceText(model.pricing[0])}{model.pricing[0].detailsHref&&<> · <Link href={model.pricing[0].detailsHref}>Full tariff</Link></>}{(showSources || model.pricing[0].decisionOnly || (["deepseek-v3-2", "kimi-k2-5", "minimax-m2-1"].includes(model.slug) && model.pricing[0].inputPerMillion === undefined)) && <> · <a href={model.pricing[0].source.url}>{model.pricing[0].source.label}</a> · checked {model.pricing[0].accessedAt}</>}</td><td>{model.openWeights ? "Open" : "Closed"}</td></tr>)}</tbody></table></div>;
}
