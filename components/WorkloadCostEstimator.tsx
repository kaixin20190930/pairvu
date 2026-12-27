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

const quickFields = ["requests", "uncachedInput", "output"] as const;

function monthlyChange({ amount, percent }: NonNullable<ReturnType<typeof monthlyDifference>>) {
  const dollars = money(Math.abs(amount));
  if (dollars === "0") return percent === null ? "Same monthly cost · $0 change" : "Same monthly cost · $0 change (0%)";
  const direction = amount < 0 ? `Save $${dollars} per month` : `Pay $${dollars} more per month`;
  if (percent === null) return direction;
  const magnitude = Math.abs(percent);
  const digits = magnitude < 0.01 ? magnitude.toPrecision(3) : magnitude.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${direction} (${digits}%)`;
}

type Estimate = { record: WorkloadRecord; result: WorkloadEstimate };
function EstimateRow({ record, result, baseline, first }: Estimate & { baseline?: Estimate; first: boolean }) {
  const delta = first ? null : monthlyDifference(baseline?.result, result);
  return <article className="workload-result" data-model={record.id}>
    <h3><Link href={`/models/${record.id}`}>{record.name}</Link>{first && " · Baseline"}</h3>
    {!result.available ? <p><strong>Estimate unavailable.</strong> {result.reason}</p> : <>
      <dl className="workload-totals">
        <div><dt>Monthly subtotal</dt><dd>${money(result.monthly)}</dd></div>
        {delta && baseline && <div className="workload-delta"><dt>Monthly change vs {baseline.record.name}</dt><dd>{monthlyChange(delta)}</dd></div>}
        <div><dt>Per request</dt><dd>${money(result.perRequest)}</dd></div>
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
export function WorkloadCostEstimator({ records, initialBaseline, initialModels = [], reportHref = "/compare#migration-report" }: { records: WorkloadRecord[]; initialBaseline?: string; initialModels?: string[]; reportHref?: string }) {
  const key = [initialBaseline, ...initialModels].join(",");
  const firstModel = initialBaseline ?? initialModels[0] ?? "";
  const initialCandidates = initialModels.filter(id => id !== firstModel);
  const [picked, setPicked] = useState<{ key: string; selection: Selection }>();
  const selection = picked?.key === key ? picked.selection : { baseline: firstModel, candidates: initialCandidates.length ? initialCandidates : [""] };
  const update = (next: Selection) => setPicked({ key, selection: next });
  function changeBaseline(id: string) {
    const candidates = selection.candidates.map(candidate => id && candidate === id ? selection.baseline : candidate);
    update({ baseline: id, candidates });
  }
  const [advanced, setAdvanced] = useState(false);
  const [quickCounts, setQuickCounts] = useState<WorkloadInput>(emptyCounts);
  const [advancedCounts, setAdvancedCounts] = useState<WorkloadInput>();
  const [confirmed, setConfirmed] = useState(false);
  const [processingMode, setProcessingMode] = useState<WorkloadMode | "">("");
  const [quickPeriod, setQuickPeriod] = useState<DeepSeekPeriod>("");
  const [advancedPeriod, setAdvancedPeriod] = useState<DeepSeekPeriod>("");
  function changeView(next: boolean) {
    if (advanced === next) return;
    // Seed only the three actual counts once. Cache assumptions never cross views.
    if (next && !advancedCounts) setAdvancedCounts(quickCounts);
    setConfirmed(false);
    setAdvanced(next);
  }
  const input = advanced ? advancedCounts ?? emptyCounts : quickCounts;
  const period = advanced ? advancedPeriod : quickPeriod;
  const mode = advanced ? processingMode : confirmed ? "Standard" : "";
  const chosen = [selection.baseline, ...selection.candidates].filter(Boolean);
  const parsed = parseWorkload(!advanced && confirmed
    ? { ...input, cacheRead: "0", cacheWrite30m: "0", cacheWrite12h: "0" } : input);
  let error = !advanced && !confirmed ? "Confirm Standard text processing with no cache reads or writes to calculate."
    : "error" in parsed ? parsed.error : !mode ? "Choose the processing mode." : "";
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
  const baseline = results.find(item => item.record.id === selection.baseline);
  const available = results.filter(item => item.result.available);
  const count = records.filter(record => !availability.get(record.id)).length;
  const modelOptions = (current: string, allowSwap = false) => <>
    <option value="">Choose a model</option>
    {records.map(record => <option key={record.id} value={record.id} disabled={record.currency === null || (!allowSwap && current !== record.id && chosen.includes(record.id))}>{record.name}{availability.get(record.id) ? " · unavailable" : ""}</option>)}
  </>;

  return <section id="workload-cost" tabIndex={-1} className="workload-cost" aria-labelledby="workload-heading">
    <h2 id="workload-heading">Estimate monthly text API cost</h2>
    <p>Estimate one repeated text workload for {count} of {records.length} models. Unsupported tariffs have no estimate. <a href={reportHref.startsWith("#") ? "#switch-check" : "/compare#switch-check"}>Check your own results</a> · <a href={reportHref}>View an example report</a></p>
    <div className="task-controls workload-controls">
      <label>Baseline model (optional)<select value={selection.baseline} onChange={event => changeBaseline(event.target.value)}>{modelOptions(selection.baseline, true)}</select></label>
      {selection.candidates.map((id, index) => <div key={index} className="workload-model-slot">
        <label>Candidate {index + 1}<select value={id} onChange={event => update({ ...selection, candidates: selection.candidates.map((old, i) => i === index ? event.target.value : old) })}>{modelOptions(id)}</select></label>
        {selection.candidates.length > 1 && <button type="button" aria-label={`Remove candidate ${index + 1}`} onClick={() => update({ ...selection, candidates: selection.candidates.filter((_, i) => i !== index) })}>Remove</button>}
      </div>)}
      {selection.candidates.length < 4 && <button type="button" onClick={() => update({ ...selection, candidates: [...selection.candidates, ""] })}>+ Add candidate</button>}
    </div>
    <p className="note">The first model in a comparison is the suggested planning baseline unless it is invitation-only. Choose a candidate as baseline to swap them, or leave it empty for standalone subtotals.</p>
    <div className="workload-view" role="group" aria-label="Estimate settings">
      <button type="button" aria-pressed={!advanced} onClick={() => changeView(false)}>Quick estimate</button>
      <button type="button" aria-pressed={advanced} onClick={() => changeView(true)}>Advanced</button>
    </div>
    <p>{advanced ? "Use separate counts for uncached input, cache reads and each write period. Enter 0 only for unused categories."
      : "Quick estimates cover Standard text requests with no cache usage. Choose Advanced for caching or other processing modes."}</p>
    {advancedCounts && <p className="note">Advanced starts with the three quick counts on first use. Edits then stay separate in each view.</p>}
    <div className="task-controls workload-controls workload-inputs">
      {(advanced ? workloadFields : quickFields).map(field => <label key={field}>{!advanced && field === "uncachedInput" ? "Input tokens / request" : labels[field]}
        <input name={field} inputMode="numeric" autoComplete="off" value={input[field]} onChange={event => {
          const values = { ...input, [field]: event.target.value };
          if (advanced) setAdvancedCounts(values);
          else setQuickCounts(values);
        }} placeholder="Enter a count"/>
      </label>)}
      {advanced && <label>Processing mode<select name="mode" value={processingMode} onChange={event => setProcessingMode(event.target.value as WorkloadMode | "")}><option value="">Choose mode</option>{workloadModes.map(item => <option key={item}>{item}</option>)}</select></label>}
      {includeDeepSeek && <label>DeepSeek billing period<select name="period" value={period} onChange={event => {
        const value = event.target.value as DeepSeekPeriod;
        if (advanced) setAdvancedPeriod(value);
        else setQuickPeriod(value);
      }}><option value="">Choose all peak or all off-peak</option><option value="Peak">All requests at Peak rate</option><option value="Off-peak">All requests at Off-peak rate</option></select></label>}
      {!advanced && <label className="workload-confirm"><input type="checkbox" name="confirmStandard" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/>I confirm Standard text processing with no cache reads or writes.</label>}
    </div>
    {error && <p role="status">{error}</p>}
    <div aria-live="polite" className="workload-results">
      {available.length > 0 && <div className="workload-scope">
        <strong>{baseline?.result.available ? `Cost baseline · ${baseline.record.name}`
          : baseline ? `No difference available · ${baseline.record.name} cannot be estimated` : "No baseline selected · Standalone subtotals only"}</strong>
        {available.length < results.length && <p>Estimates available only for {available.map(item => item.record.name).join(", ")}.</p>}
        {baseline?.result.available && baseline.result.monthly === 0 && <p>The baseline is zero. A percentage change is undefined.</p>}
      </div>}
      {results.map(({ record, result }) => <EstimateRow key={record.id} record={record} result={result} baseline={baseline} first={record.id === selection.baseline}/>)}
    </div>
    <details className="workload-assumptions">
      <summary>How estimates work and what they exclude</summary>
      <p>Monthly difference = candidate subtotal minus baseline subtotal at identical usage and mode. A negative difference means lower listed token charges. Percentage change uses a positive baseline. Cost per successful task requires measured outcomes.</p>
      <p>Count each input token once across uncached input, cache reads and the two write-retention categories. Their sum determines the request tier. Workloads with other billed cache-write retention, such as Fable's 5-minute or 1-hour writes, cannot be estimated here. For mixed request sizes, modes, retention periods or DeepSeek billing times, estimate each workload separately and sum the subtotals.</p>
      <p>Each monthly figure applies the current rate snapshot to the entered volume. It excludes standalone DeepSeek Search requests, other tool calls, separate media charges, storage, subscriptions, regional premiums, taxes, and other processing modes (including Ultrafast and Priority). Actual tokens, tokenization, retries, acceptance and provider access may differ.</p>
    </details>
    <p className="note">Local text API estimates only. Tools, media, taxes and human review are excluded. No work or payment is submitted.</p>
  </section>;
}
