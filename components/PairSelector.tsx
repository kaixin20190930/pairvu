import Link from "next/link";
import { argonStatus, comparisons, fxSnapshot, modelMap, models, priceText } from "@/lib/models/catalog";
import { type CatalogEntry, channelText, versionText } from "@/lib/models/identity";
import { workloadRecord, workloadUnavailableReason } from "@/lib/models/workload-billing";
import { CompareEditor } from "./CompareEditor";

export type PairQuery = Record<string, string | string[] | undefined>;
type Selection = { ids: string[]; error?: string; conflict?: boolean };
const blank = ["", ""];

export function selectionFor(query: PairQuery): Selection {
  const keys = Object.keys(query);
  if (!keys.length) return { ids: blank };
  if (keys.length === 1 && typeof query.replacement === "string" && modelMap.has(query.replacement) && !modelMap.get(query.replacement)?.restrictedAccess) return { ids: blank };
  if (keys.some(key => !["models", "a", "b"].includes(key))) return { ids: blank, error: "Unknown comparison parameter. Use the model picker to rebuild the link." };
  if (keys.some(key => typeof query[key] !== "string")) return { ids: blank, error: "Each parameter must appear only once." };
  if ("models" in query && keys.length > 1) return { ids: blank, error: "Use either models or the earlier a and b format in one link." };
  const ids = typeof query.models === "string" ? query.models.split(",") : [String(query.a ?? ""), String(query.b ?? "")];
  if (ids.length > 5) return { ids: blank, error: "Too many models. Choose up to five to create a new comparison." };
  if (ids.length < 2) ids.push("");
  const editable = ids.map(id => modelMap.has(id) ? id : "");
  if (ids.includes("")) return { ids: editable, error: "A model is missing. Fill each slot and choose at least two models." };
  if (editable.includes("")) return { ids: editable, error: "Unknown model ID. Replace the empty slot with a listed model." };
  if (new Set(ids).size < ids.length) return { ids, error: "Duplicate model in this link. Choose different models." };

  const routes = new Set<string>();
  for (const id of ids) {
    const model = modelMap.get(id)!;
    if (!model.route) continue;
    const key = model.routeChannel + "/" + model.route;
    if (routes.has(key)) return { ids, conflict: true, error: "A/B comparison blocked. " + argonStatus + " Both IDs would run Carbon on an existing project." };
    routes.add(key);
  }
  return { ids };
}

const facts: [string, (model: CatalogEntry) => string][] = [
  ["Developer", m => m.developer.name],
  ["Family", m => m.family.name],
  ["Task", m => m.task],
  ["Request ID", m => m.requestId ?? "Unconfirmed"],
  ["Checkpoint family", m => m.checkpointFamily ? m.modelId! : "Not separately listed"],
  ["Aliases", m => m.aliases?.join(", ") ?? "None recorded"],
  ["Version", versionText],
  ["Release", m => m.releaseDate],
  ["Service channels", channelText],
  ["Access and deployment", m => m.accessAndDeployment ?? m.pricing[0].region],
  ["Status", m => m.status + " · " + (m.availabilityStatus ?? "Verify access with the provider")],
  ["Context / input limit", m => m.nominalContext ?? (m.contextTokens === null ? "Not disclosed" : m.contextTokens.toLocaleString("en-US") + (m.task === "Decision" ? " input tokens" : " tokens") + (m.maxContextTokens ? " default · " + m.maxContextTokens.toLocaleString("en-US") + " Max Mode" : ""))],
  ["Inputs and outputs", m => m.modality ?? "Unconfirmed"],
  ["Weights", m => m.openWeights ? "Downloadable" + (m.artifacts ? " · " + m.artifacts.map(a => a.format).join(", ") : "") : m.openWeights === null ? "Unconfirmed" : "Closed"],
  ["Parameters", m => m.parameters ?? "Unknown"],
];

function Differences({ entries }: { entries: CatalogEntry[] }) {
  const decisions = entries.filter(m => m.task === "Decision");
  const mixed = decisions.length > 0 && decisions.length < entries.length;
  const names = (items: CatalogEntry[]) => items.map(m => m.name).join(", ");
  const downloadable = entries.filter(m => m.openWeights);
  const duration = entries.filter(m => m.pricing[0].durationRates);
  const unknown = entries.filter(m => !m.historical && m.inputQuote === undefined && !m.pricing[0].durationRates);
  const unknownContext = entries.filter(m => m.contextTokens === null);
  const nominal = entries.filter(m => m.nominalContext);
  const limits = entries.flatMap(m => m.contextTokens === null || m.nominalContext ? [] : [m.contextTokens]);
  const min = Math.min(...limits), max = Math.max(...limits);
  return <section className="difference-summary">
    <h3>What differs</h3>
    {mixed ? <p>Structured decisions · {names(decisions)}. Other selections generate text. Generated output prices and task costs cannot be compared across these groups.</p>
      : limits.length > 0 && <p>{min === max ? `${unknownContext.length || nominal.length ? "Documented limit" : "All list"} ${min.toLocaleString("en-US")} tokens.`
        : `Listed limits range from ${min.toLocaleString("en-US")} to ${max.toLocaleString("en-US")} tokens. Upper limit · ${names(entries.filter(m => !m.nominalContext && m.contextTokens === max))}.`}
        {decisions.length ? " These are input limits. Generated text output is not applicable." : " Check input and output allowances separately before sizing a request."}</p>}
    {nominal.length > 0 && <p>Nominal context only · {names(nominal)}. Verify exact shared limits; separately documented hosted limits apply to their named route.</p>}
    {unknownContext.length > 0 && <p>Context limit unconfirmed · {names(unknownContext)}.</p>}
    {duration.length > 0 && <p>Session duration (USD/min, billed per second) · {names(duration)}. Token and session-duration prices have different billing units. An equal token workload cannot estimate session charges.</p>}
    <p>{downloadable.length ? `Downloadable weights · ${names(downloadable)}. Budget for infrastructure and check license terms.` : "No downloadable weights are listed for this selection. Check provider access."}</p>
    {unknown.length > 0 && <p>Hosted price unknown · {names(unknown)}. Do not treat missing rates as free.</p>}
    {entries.filter(m => m.historical || m.lifecycle === "Deprecated").map(m => <p key={m.id}><strong>{m.name} · {m.historical ? "Historical reference only" : "Deprecated"}.</strong> {m.availabilityStatus}</p>)}
    <p>Next, confirm service eligibility and billing tiers in the sources below. Compare measured results under matched conditions. No shared quality or cost ranking is implied.</p>
  </section>;
}

export function comparisonCost(entries: CatalogEntry[]) {
  const retiring = entries.filter(m => m.historical || m.lifecycle === "Deprecated");
  const supported = entries.filter(m => !m.restrictedAccess && !workloadUnavailableReason(workloadRecord(m)));
  if (retiring.length) return { retiring, label: null, note: "Review replacement options for historical, retiring or forwarded models." };
  if (!supported.length) return {
    retiring, label: null,
    note: entries.every(m => m.task === "Decision")
      ? "Structured decisions use different billing units. Review decision pricing and deployment costs instead of a text-token estimate."
      : "No text estimate is available for this selection. Check the listed billing conditions and sources. Missing prices do not mean zero cost.",
  };
  if (supported.length < entries.length) {
    const unavailable = entries.filter(m => !supported.includes(m)).map(m => m.name).join(", ");
    const limit = supported.length === 1 ? "Only a standalone subtotal is available."
      : supported.includes(entries[0]) ? "Differences cover supported models only." : "Select a supported baseline to calculate differences.";
    return { retiring, label: `Estimate cost for ${supported.map(m => m.name).join(", ")} only`, note: `No text estimate for ${unavailable}. ${limit}` };
  }
  return { retiring, label: "Estimate cost differences", note: `${entries[0].name} is the suggested cost baseline. You can change it in the estimator.` };
}

function Comparison({ entries }: { entries: CatalogEntry[] }) {
  const cost = comparisonCost(entries);
  const researched = entries.length === 2 && comparisons.find(c => entries.some(m => m.slug === c.a) && entries.some(m => m.slug === c.b));
  return <>
    <nav className="report-links" aria-label="Next steps for this selection">
      <a href="#tasks">Check task fit</a>
      {cost.retiring.map(m => <a key={m.id} href={`/compare?replacement=${m.slug}#tasks`}>Find a replacement for {m.name}</a>)}
      {cost.label && <a href="#workload-cost">{cost.label}</a>}
      <a href="#switch-check">Verify local results</a>
    </nav>
    <p>{cost.note}</p>
    <Differences entries={entries}/>
    <div className="comparison-results">
      <label className="differences-toggle"><input type="checkbox"/> Only show differences</label>
      <p className="note">Share the URL in your address bar. It always opens the latest public records. Response versions have not been independently observed.</p>
      <div className="table-wrap model-browser" tabIndex={0} role="region" aria-label="Model comparison">
        <table className="model-table comparison-table" style={{ minWidth: `calc(var(--fact-width) + ${entries.length} * var(--model-width))` }}>
          <thead><tr><th scope="col">Fact</th>{entries.map(m => <th scope="col" key={m.id}><Link href={`/models/${m.slug}`}>{m.name}</Link></th>)}</tr></thead>
          <tbody>
            {facts.map(([label, render]) => {
              const values = entries.map(render);
              return <tr key={label} className={new Set(values).size === 1 ? "same-fact" : undefined}>
                <th scope="row">{label}</th>{entries.map((m, i) => <td key={m.id}>{values[i]}</td>)}
              </tr>;
            })}
            {entries.some(m => m.nativeApiId) && <tr><th scope="row">Announced direct API</th>{entries.map(m => <td key={m.id}>{m.nativeApiId ? m.nativeApiId + " · pending launch" : "See profile"}</td>)}</tr>}
            {entries.some(m => m.nativeWeightId) && <tr><th scope="row">Native weight ID and license</th>{entries.map(m => <td key={m.id}>{m.nativeWeightId ?? "See profile"} · {m.licenseAndWeights ?? "License conditions unconfirmed"}</td>)}</tr>}
            {entries.some(m => m.reportedOutputLimit || m.pricing[0].hostedLimits) && <tr><th scope="row">Reported maximum output / scoped hosted limits</th>{entries.map(m => <td key={m.id}>{m.reportedOutputLimit ?? (m.pricing[0].hostedLimits ? `${m.pricing[0].channel}: ${m.pricing[0].hostedLimits.contextTokens.toLocaleString("en-US")} context, ${m.pricing[0].hostedLimits.maxOutputTokens.toLocaleString("en-US")} maximum completion tokens` : m.restrictedAccess ? "Unconfirmed" : "See profile")}</td>)}</tr>}
            <tr><th scope="row">Dated quotes · per 1M tokens unless shown USD/min</th>{entries.map(m => <td key={m.id}>{m.pricing.map((q, index) =>
              <p key={index}><strong>{q.provider}</strong><br/>{priceText(q)}{(q.inputPerMillion !== undefined || q.durationRates) && q.note ? " · " + q.note : ""}
                {q.detailsHref && <> · <Link href={q.detailsHref}>Full tariff</Link></>}<br/>
                <a href={q.source.url}>Source</a> · {q.accessedAt}</p>)}</td>)}</tr>
            <tr><th scope="row">Evidence and check dates</th>{entries.map(m => <td key={m.id}>{m.evidence.map(s =>
              <p key={s.url + s.accessed}><a href={s.url}>{s.label}</a> · {s.accessed}</p>)}</td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
    {entries.some(m => m.pricing.some(q => q.currency === "CNY")) && <p>CNY conversion uses <a href={fxSnapshot.source.url}>USD 1 = CNY {fxSnapshot.cnyPerUsd}</a> on {fxSnapshot.date}. Use the original rate for billing.</p>}
    {researched && <Link href={`/compare/${researched.slug}`}>Read the researched {entries[0].name} and {entries[1].name} comparison</Link>}
  </>;
}

export function PairSelector({ query }: { query: PairQuery }) {
  const { ids, error, conflict } = selectionFor(query);
  const options = models.map(m => ({
    slug: m.slug, label: m.name + (m.restrictedAccess ? " (invitation-only)" : m.historical ? " (historical)" : m.lifecycle === "Deprecated" ? " (deprecated)" : ""),
  }));
  return <section aria-labelledby="pair-heading">
    <h2 id="pair-heading" tabIndex={-1}>Choose two to five models</h2>
    <CompareEditor key={ids.join(",")} initial={ids} options={options}/>
    {error && <p role="alert">{error} {conflict && <Link href="/compare/gemini-4-argon-vs-gemini-4-carbon">Review historical prices and migration guidance</Link>} <Link href="/compare">Start over</Link></p>}
    {!error && ids.every(Boolean) && <div data-comparison-result={ids.join(",")}><Comparison entries={ids.map(id => modelMap.get(id)!)}/></div>}
  </section>;
}
