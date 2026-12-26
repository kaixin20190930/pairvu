"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/models/text-billing";
import {
  estimateWorkload, monthlyDifference, parseWorkload, workloadFields, workloadModes, workloadUnavailableReason,
  type DeepSeekPeriod, type WorkloadEstimate, type WorkloadInput, type WorkloadMode, type WorkloadRecord,
} from "@/lib/models/workload-billing";

const labels: Record<typeof workloadFields[number], string> = {
  requests: "Billed requests per month (include billable retries)",
  uncachedInput: "Uncached input tokens / request",
  cacheRead: "Cache-read tokens / request",
  cacheWrite30m: "Cache-write tokens / request · 30 minutes",
  cacheWrite12h: "Cache-write tokens / request · 12 hours",
  output: "Billed output tokens / request (including reasoning)",
};
const emptyCounts = Object.fromEntries(workloadFields.map(field => [field, ""])) as WorkloadInput;

function sign(value: number) { return value < 0 ? "−" : value > 0 ? "+" : ""; }
function signedCost(value: number) { return `${sign(value)}$${money(Math.abs(value))}`; }
function signedPercent(value: number) {
  const magnitude = Math.abs(value);
  const digits = magnitude > 0 && magnitude < 0.01 ? magnitude.toPrecision(3) : magnitude.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${sign(value)}${digits}%`;
}

function EstimateRow({ record, result, baseline, first }: { record: WorkloadRecord; result: WorkloadEstimate; baseline?: WorkloadEstimate; first: boolean }) {
  const delta = first ? null : monthlyDifference(baseline, result);
  return <article className="workload-result">
    <h3><Link href={`/models/${record.id}`}>{record.name}</Link>{first && " · Baseline"}</h3>
    {!result.available ? <p><strong>Estimate unavailable.</strong> {result.reason}</p> : <>
      <dl className="workload-totals">
        <div><dt>Per request</dt><dd>${money(result.perRequest)}</dd></div>
        <div><dt>Monthly subtotal</dt><dd>${money(result.monthly)}</dd></div>
        {!first && <div><dt>Monthly difference vs baseline</dt><dd>{delta ? <>{signedCost(delta.amount)} ({delta.percent === null ? "percentage N/A" : signedPercent(delta.percent)})</> : "Unavailable"}</dd></div>}
      </dl>
      <p>{result.tier} · {result.mode} · USD · tariff estimate as of {result.asOf} (UTC)</p>
      <details><summary>Rates and calculation</summary>
        <div className="table-wrap" role="region" tabIndex={0} aria-label={`${record.name} text-token calculation`}>
          <table className="model-table">
            <thead><tr><th scope="col">Category</th><th scope="col">Tokens / request</th><th scope="col">USD / 1M</th><th scope="col">USD / request</th></tr></thead>
            <tbody>{result.lines.map(line => <tr key={line.field}><th scope="row">{labels[line.field]}</th><td>{line.tokens.toLocaleString("en-US")}</td><td>{line.rate === null ? "N/A" : `$${money(line.rate)}`}</td><td>{line.rate === null ? "Not billed (0 tokens)" : `$${money(line.subtotal)}`}</td></tr>)}</tbody>
          </table>
        </div>
        <p>Monthly subtotal = ${money(result.perRequest)} × {result.workload.requests.toLocaleString("en-US")} billable requests.</p>
      </details>
      <p>{result.conditions}</p>
    </>}
    <p className="note">{record.scope} · <a href={record.source.url}>Official tariff source</a> · checked {record.priceDate}{record.source.accessed !== record.priceDate && ` · source accessed ${record.source.accessed}`} · <a href={record.review?.source.url ?? record.source.url}>Channel evidence</a>{record.review && ` · checked ${record.review.source.accessed}`}{record.startsOn && ` · pricing from ${record.startsOn}`}{record.endsBefore && ` · pricing ends before ${record.endsBefore}`}</p>
    {record.notice && <p className="note"><a href={record.notice.source.url}>Cache policy change from {record.notice.effective}</a> · checked {record.notice.source.accessed}. {record.notice.scope}</p>}
  </article>;
}

type Selection = { baseline: string; candidates: string[] };
export function WorkloadCostEstimator({ records, initialBaseline = "", initialModels = [], reportHref = "/compare#migration-report" }: { records: WorkloadRecord[]; initialBaseline?: string; initialModels?: string[]; reportHref?: string }) {
  const key = [initialBaseline, ...initialModels].join(",");
  const firstModel = initialBaseline || initialModels[0] || "";
  const initialCandidates = initialModels.filter(id => id !== firstModel);
  const [picked, setPicked] = useState<{ key: string; selection: Selection }>();
  const selection = picked?.key === key ? picked.selection : { baseline: firstModel, candidates: initialCandidates.length ? initialCandidates : [""] };
  const update = (next: Selection) => setPicked({ key, selection: next });
  function changeBaseline(id: string) {
    const candidates = selection.candidates.map(candidate => id && candidate === id ? selection.baseline : candidate);
    update({ baseline: id, candidates });
  }
  const [input, setInput] = useState<WorkloadInput>(emptyCounts);
  const [mode, setMode] = useState<WorkloadMode | "">("");
  const [period, setPeriod] = useState<DeepSeekPeriod>("");
  const chosen = [selection.baseline, ...selection.candidates].filter(Boolean);
  const parsed = parseWorkload(input);
  let error = "error" in parsed ? parsed.error : !mode ? "Choose the processing mode." : "";
  if (!chosen.length) error = "Choose at least one model to estimate.";
  const includeDeepSeek = chosen.includes("deepseek-v4-1-flash");
  const asOf = new Date().toISOString().slice(0, 10);
  const availability = new Map(records.map(record => [record.id, workloadUnavailableReason(record, asOf)]));
  const results = chosen.flatMap(id => {
    const record = records.find(m => m.id === id);
    if (!record) return [];
    if (!error && "usage" in parsed && mode) return [{ record, result: estimateWorkload(record, parsed.usage, mode, includeDeepSeek ? period : "", asOf) }];
    const reason = availability.get(id);
    return reason ? [{ record, result: { available: false, reason } as WorkloadEstimate }] : [];
  });
  const baseline = results.find(item => item.record.id === selection.baseline)?.result;
  const count = records.filter(record => !availability.get(record.id)).length;
  const modelOptions = (current: string, allowSwap = false) => <>
    <option value="">Choose a model</option>
    {records.map(record => <option key={record.id} value={record.id} disabled={record.currency === null || (!allowSwap && current !== record.id && chosen.includes(record.id))}>{record.name}{availability.get(record.id) ? " · unavailable" : ""}</option>)}
  </>;

  return <section id="workload-cost" tabIndex={-1} className="workload-cost" aria-labelledby="workload-heading">
    <h2 id="workload-heading">Estimate monthly text API cost</h2>
    <p>Estimate one repeated text workload for {count} of {records.length} models. Unsupported tariffs have no estimate. <Link href={reportHref.startsWith("#") ? "#switch-check" : "/compare#switch-check"}>Check your own results</Link> · <Link href={reportHref}>View an example report</Link></p>
    <div className="task-controls workload-controls">
      <label>Baseline model (optional)<select value={selection.baseline} onChange={event => changeBaseline(event.target.value)}>{modelOptions(selection.baseline, true)}</select></label>
      {selection.candidates.map((id, index) => <div key={index} className="workload-model-slot">
        <label>Candidate {index + 1}<select value={id} onChange={event => update({ ...selection, candidates: selection.candidates.map((old, i) => i === index ? event.target.value : old) })}>{modelOptions(id)}</select></label>
        {selection.candidates.length > 1 && <button type="button" aria-label={`Remove candidate ${index + 1}`} onClick={() => update({ ...selection, candidates: selection.candidates.filter((_, i) => i !== index) })}>Remove</button>}
      </div>)}
      {selection.candidates.length < 4 && <button type="button" onClick={() => update({ ...selection, candidates: [...selection.candidates, ""] })}>+ Add candidate</button>}
    </div>
    <div aria-live="polite" className="workload-results">
      {results.filter(item => !item.result.available).map(({ record, result }) =>
        <EstimateRow key={record.id} record={record} result={result} first={record.id === selection.baseline}/>)}
    </div>
    <p className="note">When models are carried over from a comparison, the first is suggested as the planning baseline. Select another model or leave the baseline empty for stand-alone subtotals.</p>
    <div className="task-controls workload-controls">
      {workloadFields.map(field => <label key={field}>{labels[field]}<input inputMode="numeric" value={input[field]} onChange={event => setInput({ ...input, [field]: event.target.value })} placeholder="Enter a count"/></label>)}
      <label>Processing mode<select value={mode} onChange={event => setMode(event.target.value as WorkloadMode | "")}><option value="">Choose mode</option>{workloadModes.map(item => <option key={item}>{item}</option>)}</select></label>
      {includeDeepSeek && <label>DeepSeek billing period<select value={period} onChange={event => setPeriod(event.target.value as DeepSeekPeriod)}><option value="">Choose all peak or all off-peak</option><option value="Peak">All requests at Peak rate</option><option value="Off-peak">All requests at Off-peak rate</option></select></label>}
    </div>
    <p>Count each input token once across uncached input, cache reads and the two write-retention categories. Their sum determines the request tier. Use 0 only for categories with no billed usage. Workloads with other billed cache-write retention, such as Fable's 5-minute or 1-hour writes, cannot be estimated here. For mixed request sizes, modes, retention periods or DeepSeek billing times, estimate each workload separately and sum the subtotals.</p>
    <p className="note">Each monthly figure applies the current rate snapshot to the entered volume. It excludes standalone DeepSeek Search requests, other tool calls, separate media charges, storage, subscriptions, regional premiums, taxes, and other processing modes (including Ultrafast and Priority). Actual tokens, tokenization, retries, acceptance and provider access may differ. This is a local subtotal estimate, and no work or payment is submitted.</p>
    {error && <p role="status">{error}</p>}
    {results.some(item => item.result.available) && <div aria-live="polite" className="workload-results">
      {!error && <p>Difference = candidate subtotal minus a comparable baseline at identical usage and mode. Percentage is available only for a positive baseline. A negative value represents lower listed token charges for this workload; actual cost per successful task requires measured outcomes.</p>}
      {results.filter(item => item.result.available).map(({ record, result }) => <EstimateRow key={record.id} record={record} result={result} baseline={baseline} first={record.id === selection.baseline}/>)}
    </div>}
  </section>;
}
