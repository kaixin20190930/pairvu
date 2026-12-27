import Link from "next/link";
import { argonStatus, comparisons, fxSnapshot, modelMap, models, priceText } from "@/lib/models/catalog";
import { type CatalogEntry, channelText, versionText } from "@/lib/models/identity";
import { money } from "@/lib/models/text-billing";
import { workloadRecord, workloadUnavailableReason } from "@/lib/models/workload-billing";
import { assessTask, taskRecord, tasks, type Task } from "@/lib/models/task-choices";
import { ComparisonShare } from "./ComparisonShare";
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

function publicFacts(model: CatalogEntry) {
  const quote = model.pricing[0];
  const context = model.nominalContext ?? (model.contextTokens === null ? "Context limit unconfirmed"
    : `${model.contextTokens.toLocaleString("en-US")} ${model.task === "Decision" ? "input tokens" : "context tokens"}`);
  const pricing = quote.durationRates ? `Session duration (USD/min, billed per second) · ${priceText(quote)}`
    : quote.inputPerMillion === undefined ? model.historical ? "No current quote." : "Hosted price unknown. Verify the exact route."
    : quote.decisionOnly ? priceText(quote) : `Per 1M tokens · ${priceText(quote)}`;
  return {
    name: model.name, id: model.slug,
    scope: `${model.restrictedAccess ? "Invitation-only" : model.status} · ${context} · ${model.modality ?? "Modalities unconfirmed"}`,
    pricing: model.historical ? `Historical reference only · ${pricing}` : pricing,
    checked: quote.accessedAt, source: quote.source.url,
  };
}

function contextContrast(entries: CatalogEntry[]) {
  const known = entries.filter(m => !m.nominalContext && m.contextTokens !== null);
  if (known.length < 2) return "";
  const limits = known.map(m => m.contextTokens!);
  const low = Math.min(...limits), high = Math.max(...limits);
  const names = (limit: number) => known.filter(m => m.contextTokens === limit).map(m => m.name).join(", ");
  const unit = known[0].task === "Decision" ? "input tokens" : "context tokens";
  if (low === high) return `${known.length === entries.length ? "All selected models" : names(high)} list ${high.toLocaleString("en-US")} ${unit}. Equal limits do not establish equal capabilities.`;
  return `Listed limits range from ${low.toLocaleString("en-US")} to ${high.toLocaleString("en-US")} ${unit}. Upper limit · ${names(high)}.`;
}

// Compare only like-for-like published base tiers. No workload or cached usage is assumed.
function rateContrast(entries: CatalogEntry[]) {
  if (entries.length !== 2 || entries.some(m => {
    const record = workloadRecord(m);
    return record.tariff?.kind !== "openai" || workloadUnavailableReason(record);
  })) return "";
  const [a, b] = entries.map(m => m.pricing[0]);
  if (a.channel !== b.channel || a.mode !== b.mode || a.unit !== b.unit || a.currency !== b.currency) return "";
  const input = a.inputPerMillion! - b.inputPerMillion!, output = a.outputPerMillion! - b.outputPerMillion!;
  if (input === 0 && output === 0) return `${a.mode} · Both list the same uncached input and output rates.`;
  if (input * output <= 0) return "";
  const [higher, lower] = input > 0 ? entries : [entries[1], entries[0]];
  return `${a.mode} · ${lower.name} lists USD ${money(Math.abs(input))} less per 1M uncached input tokens and USD ${money(Math.abs(output))} less per 1M output tokens than ${higher.name}. Longer requests use a separate tier.`;
}

// Show conditional starting points, using the existing task order only within the displayed set.
function taskExamples(entries: CatalogEntry[]) {
  const records = entries.map(taskRecord);
  const ids = records.map(m => m.id);
  const examples = new Map<string, string>();
  for (const task of Object.keys(tasks) as Task[]) {
    const { eligible, results } = assessTask(records, task, { current: "", minimum: 0, ceiling: null, weights: false }, ids);
    const first = results.find(r => r.model.id === eligible[0]);
    if (first && !examples.has(first.model.id)) {
      examples.set(first.model.id, `${tasks[task].title} · Test ${first.model.name} first. ${first.reason}`);
    }
    if (examples.size === 2) break;
  }
  return [...examples.values()];
}

function Differences({ entries }: { entries: CatalogEntry[] }) {
  const facts = entries.map(publicFacts);
  const unknownContext = entries.filter(m => !m.nominalContext && m.contextTokens === null);
  const downloadable = entries.filter(m => m.openWeights);
  const mixed = new Set(entries.map(m => m.task)).size > 1;
  const duration = entries.some(m => m.pricing[0].durationRates);
  const currencies = new Set(entries.map(m => m.pricing[0].currency).filter(Boolean));
  const caution = mixed ? "Structured decisions and generated text serve different tasks. Compare models within one task before assessing cost."
    : duration ? "Live sessions are billed by duration. Token workloads cannot establish session cost."
    : currencies.size > 1 ? "Original currencies differ. Check the original quotes before comparing charges."
    : entries.some(m => m.restrictedAccess || m.historical || m.lifecycle === "Deprecated") ? "Check access, retirement and routing before planning a new deployment."
    : null;
  const examples = caution || entries.some(m => m.inputQuote === undefined) ? [] : taskExamples(entries);
  const contrasts = [
    !mixed && !duration ? contextContrast(entries) : "",
    caution ?? rateContrast(entries),
    currencies.has("CNY") ? `USD conversions of CNY rates use the ${fxSnapshot.date} snapshot. Verify the original CNY tariff for billing.` : "",
    unknownContext.length ? `Context limit unconfirmed · ${unknownContext.map(m => m.name).join(", ")}.` : "",
    downloadable.length ? `Downloadable weights · ${downloadable.map(m => m.name).join(", ")}. Verify license and infrastructure costs.` : "",
  ].filter(Boolean);
  const link = `https://pairvu.com/compare?models=${facts.map(m => m.id).join(",")}`;
  const summary = ["Pairvu · Public model comparison",
    ...facts.map(m => `${m.name} · ${m.scope}\n${m.pricing} · checked ${m.checked}`),
    ...contrasts, "Published facts only. No measured quality or cost ranking.", link,
  ].join("\n\n");
  return <>
    <section className="difference-summary">
      <h3>What differs</h3>
      <div className="model-differences">
        {facts.map(m => <article key={m.id}>
          <h4><Link href={`/models/${m.id}`}>{m.name}</Link></h4>
          <p>{m.scope}</p><p>{m.pricing}</p>
          <a href={m.source}>Pricing source</a> · checked {m.checked}
        </article>)}
      </div>
      {contrasts.map(line => <p key={line}>{line}</p>)}
      {entries.filter(m => m.historical || m.lifecycle === "Deprecated").map(m => <p key={m.id}><strong>{m.name} · {m.historical ? "Historical reference only" : "Deprecated"}.</strong> {m.availabilityStatus}</p>)}
      {examples.length > 0 && <>
        <h4>Where to start with these models</h4>
        <p className="note">Examples use the catalog’s task order before your filters. Check your own constraints below.</p>
        {examples.map(example => <p key={example}>{example}</p>)}
      </>}
      <p className="note"><a href="#tasks">Check your task and limits</a>. These public facts do not establish a quality or cost ranking. Response versions have not been independently observed.</p>
    </section>
    <ComparisonShare key={link} link={link} summary={summary}/>
  </>;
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
