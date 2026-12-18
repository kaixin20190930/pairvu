import Link from "next/link";
import { argonPolicy, argonRoute, argonStatus, comparisons, formatTokens, modelMap, models, priceText, type ModelRecord } from "@/lib/models/catalog";
export type PairQuery = Record<string, string | string[] | undefined>;
function sameCarbonRoute({a, b}: PairQuery) {
  const forwarded = argonRoute(argonPolicy.checked, "existing", argonPolicy.channel);
  return forwarded === argonPolicy.replacement &&
    ((a === argonPolicy.requested && b === forwarded) || (b === argonPolicy.requested && a === forwarded));
}

export function resolvePair(query: PairQuery) {
  const valid = typeof query.a === "string" && typeof query.b === "string" && query.a !== query.b && modelMap.has(query.a) && modelMap.has(query.b);
  return valid && !sameCarbonRoute(query) ? [modelMap.get(query.a as string)!, modelMap.get(query.b as string)!] : null;
}
export function PairSelector({ query }: { query: PairQuery }) {
  const pair = resolvePair(query);
  const selected = (value: string | string[] | undefined) => typeof value === "string" && modelMap.has(value) ? value : "";
  const researched = pair && comparisons.find(c => (c.a === pair[0].slug && c.b === pair[1].slug) || (c.b === pair[0].slug && c.a === pair[1].slug));
  const facts: { label: string; render: (model: ModelRecord) => string }[] = [
    { label: "Context", render: model => formatTokens(model.contextTokens) + " tokens" + (model.maxContextTokens ? ` default; ${formatTokens(model.maxContextTokens)} Max Mode` : "") },
    { label: "Parameters", render: model => model.parameters ?? "Not established in this record" },
    { label: "Modality", render: model => model.modality ?? "See linked specification" },
    { label: "Status", render: model => `${model.lifecycle ?? "Unverified"} · ${model.availabilityStatus ?? "Current access not verified"}` },
  ];
  return <section aria-labelledby="pair-heading">
    <h2 id="pair-heading">Choose two models</h2>
    <form action="/compare" method="get" className="directory-controls">
      {(["a", "b"] as const).map((name, index) => <label key={name}>Model {index === 0 ? "A" : "B"}<select name={name} defaultValue={selected(query[name])}><option value="">Select a model</option>{models.map(model => <option key={model.slug} value={model.slug}>{model.name}{model.slug === argonPolicy.requested ? " (historical)" : model.lifecycle === "Deprecated" ? " (deprecated)" : ""}</option>)}</select></label>)}
      <button type="submit">Compare</button>
    </form>
    {sameCarbonRoute(query) ? <p role="alert">
      A/B comparison blocked. {argonStatus} Both IDs would run Carbon on an existing project.
      {" "}<Link href="/compare/gemini-4-argon-vs-gemini-4-carbon">Review historical prices and migration guidance</Link>
    </p> : Object.keys(query).length > 0 && !pair && <p role="alert">Choose two different listed models. Each selector must have one value.</p>}
    {pair && <>
      {pair.some(model => model.slug === argonPolicy.requested) && <p className="note">Historical reference only. {argonStatus}</p>}
      {pair[0].pricing[0].decisionOnly !== pair[1].pricing[0].decisionOnly && <p className="note">These models serve different tasks. A decision model returns structured judgments. Generated text pricing does not apply, so output rates cannot establish which task costs less.</p>}
      <div className="table-wrap"><table className="model-table"><thead><tr><th>Fact</th>{pair.map(model => <th key={model.slug}><Link href={`/models/${model.slug}`}>{model.name}</Link></th>)}</tr></thead><tbody>
        {facts.map(({ label, render }) => <tr key={label}><th>{label}</th>{pair.map(model => <td key={model.slug}>{render(model)}</td>)}</tr>)}
        <tr><th>Dated price quotes / 1M tokens</th>{pair.map(model => <td key={model.slug}>{model.pricing.map((quote, index) => <p key={index}>{priceText(quote)}{quote.inputPerMillion !== undefined && quote.note ? ` · ${quote.note}` : ""} · <a href={quote.source.url}>{quote.source.label}</a> · checked {quote.accessedAt}</p>)}</td>)}</tr>
        <tr><th>Specification sources</th>{pair.map(model => <td key={model.slug}>{[...new Map(model.sources.map(source => [source.url, source])).values()].map(source => <p key={source.url}><a href={source.url}>{source.label}</a> · checked {source.accessed}</p>)}</td>)}</tr>
      </tbody></table></div>
      <p>These are dated specifications and channel-specific quotes. They do not establish matched workload quality, latency or cost per successful task.</p>
      {researched && <p><Link href={`/compare/${researched.slug}`}>Read the researched {pair[0].name} and {pair[1].name} comparison</Link></p>}
    </>}
  </section>;
}
