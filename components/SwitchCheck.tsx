"use client";

import { useEffect, useRef, useState } from "react";
import { SupportContact } from "./SupportContact";
import type { ReactNode } from "react";
import { fictionalSwitchTemplate, parseSwitchRun, SWITCH_FILE_BYTES, SWITCH_CASE_LIMIT, SWITCH_ATTEMPT_LIMIT, type SwitchCase, type SwitchRun } from "@/lib/models/switch-check-input";
import { applicationValid, buildSwitchReport, emptySwitchGates, endToEnd, fictionalSwitchNotice, sanitizedSwitchReport, switchEconomics, switchRecovery, switchScenarios, type EconomicsInput, type SwitchGates, type SwitchReport, type SwitchRow, type SwitchStats } from "@/lib/models/switch-check";
import { measurementAllowed } from "./DecisionAnalytics";
import { anonymousDecision, DecisionCopy, decisionText, FictionalSupportCases, nextCheck, ReviewGuidance, reviewTypes } from "./SwitchReview";

type Side = "baseline" | "candidate";
type Slot = { status: "empty" | "reading" } | { status: "error"; error: string } | { status: "ready"; run: SwitchRun };
type Slots = Record<Side, Slot>;
const emptySlots = (): Slots => ({ baseline: { status: "empty" }, candidate: { status: "empty" } });
const feedbackLabels = {
  sample_ready: "Fictional sample ready",
  own_start: "Explicit own-results intent",
  own_complete: "Voluntarily marked own comparison complete",
  own_export: "Voluntary own summary export intent",
} as const;
type FeedbackStep = keyof typeof feedbackLabels;
const alignmentText: Record<SwitchRow["alignment"], string> = {
  matched: "Exact declared alignment", provisional: "Provisional legacy metadata match", single: "Single side", "missing-baseline": "Missing baseline case", "missing-candidate": "Missing candidate case",
  "format-mismatch": "Different import formats", "version-missing": "Task or rubric version unknown", "task-changed": "Task version differs", "rubric-changed": "Rubric version differs", "split-changed": "Sample split differs",
  "scenario-changed": "Scenario differs", "fingerprint-missing": "Fingerprint unknown", "fingerprint-changed": "Fingerprint differs", "legacy-metadata-changed": "Legacy metadata differs", "same-run": "Comparison refused: identical run or route/configuration",
};
const outcomeText: Record<SwitchRow["outcome"], string> = { "both-pass": "Both passed", improved: "Improved", "new-failure": "New failure", "both-fail": "Both failed", operational: "Operational or delivery difference", unresolved: "Unresolved / unexecuted", unaligned: "Unaligned", single: "Single-side result" };
const unknown = "Unknown";
const number = (n: number | null | undefined) => n == null ? unknown : n.toLocaleString("en-US", { maximumFractionDigits: 9 });
const amount = (n: number | null | undefined, currency?: string | null) => n == null ? "Unavailable" : `${currency ? currency + " " : ""}${n === 0 ? "0" : n < .000000001 && n > -.000000001 ? n.toPrecision(4) : n.toLocaleString("en-US", { maximumFractionDigits: 9 })}`;
const yesNo = (value: boolean | null | undefined) => value == null ? unknown : value ? "Yes" : "No";
const ratio = (value: number, denominator: number) => denominator ? `${value}/${denominator} (${(value / denominator * 100).toFixed(1)}%)` : `${value}/0 (unavailable)`;
const decimal = (input: string) => /^(?:\d+\.?\d*|\.\d+)$/.test(input.trim()) && Number.isFinite(Number(input)) && Number(input) <= Number.MAX_SAFE_INTEGER ? Number(input) : null;

function downloadJson(value: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  try { anchor.click(); } finally { anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 0); }
}
function Table({ label, labels, rows }: { label: string; labels: string[]; rows: ReactNode[][] }) {
  return <div className="table-wrap" role="region" tabIndex={0} aria-label={label}><table className="model-table switch-table">
    <thead><tr>{labels.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{rows.map(([heading, ...cells], i) => <tr key={i}><th scope="row">{heading}</th>{cells.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}
function Identity({ run, title }: { run: SwitchRun; title: string }) {
  const identity = run.identity;
  return <div className="switch-card"><h4>{title} · {run.kind}</h4>
    <p>{run.format === "legacy" ? "Legacy · provisional" : "Native JSON v1"} · importer-declared identity verification: {yesNo(identity.verified)}</p>
    <dl className="switch-facts">
      <dt>Task / rubric</dt><dd>{run.taskVersion ?? unknown} / {run.rubricVersion ?? unknown}</dd>
      <dt>Requested / returned model</dt><dd>{identity.requestedId ?? unknown} / {identity.returnedId ?? unknown}</dd>
      <dt>Snapshot</dt><dd>{identity.snapshot ?? unknown}</dd><dt>Channel / effective route</dt><dd>{identity.channel ?? unknown} / {identity.route ?? unknown}</dd>
      <dt>Configuration fingerprint</dt><dd>{identity.configHash ?? unknown}</dd><dt>Cost scope / basis / currency</dt><dd>{run.costScope} / {run.costBasis} / {run.currency ?? unknown}</dd><dt>Timing boundary</dt><dd>{run.timing}</dd>
    </dl>
  </div>;
}
function StatsTable({ baseline, candidate, report }: { baseline?: SwitchRun; candidate: SwitchRun; report: SwitchReport }) {
  const modelOnly = candidate.kind === "model" && (!baseline || baseline.kind === "model");
  const localOnly = candidate.kind !== "model" && (!baseline || baseline.kind !== "model");
  const unit = modelOnly ? "request" : localOnly ? "local execution" : "attempt (model request or local execution)";
  const rows: [string, (stats: SwitchStats, run: SwitchRun) => ReactNode][] = [
    ["Planned original tasks", s => s.planned], ["Attempted / unexecuted tasks", s => `${s.attempted} / ${s.unexecuted}`],
    ["All attempts / additional attempts", s => `${s.attempts} / ${s.retries}`], ["Final run OK (of attempted tasks)", s => ratio(s.successes, s.attempted)],
    ["Final application result parsed", s => ratio(s.parsed, s.attempted)], ["Final application-valid delivery", s => ratio(s.delivered, s.attempted)],
    ["Content qualification among judged deliveries", s => ratio(s.qualified, s.judged)], ["Content failed / delivered unjudged", s => `${s.contentFailed} / ${s.applicationUnjudged}`],
    ["End-to-end qualified (of original attempted tasks)", s => <strong>{ratio(s.qualified, s.attempted)}</strong>], ["End-to-end known nonqualified / unknown", s => `${s.e2eNonqualified - s.uncertain} / ${s.uncertain}`],
    ["Critical failure / critical judgment unknown (planned)", s => `${s.criticalFailed} / ${s.criticalUnknown}`],
    ["Attempt statuses (all recorded attempts)", s => Object.entries(s.statuses).map(([state, count]) => `${state}: ${count}`).join(" · ")],
    ["Cost coverage", (s, r) => `${s.knownCosts}/${s.attempts} attempts · ${r.currency ?? unknown}, ${r.costScope}, ${r.costBasis}`],
    ["Sum of known recorded cost fields (may be partial)", (s, r) => amount(s.knownCost, r.currency)],
    ["All-attempt cost subtotal", (s, r) => amount(s.totalCost, r.currency)],
    [`Cost per recorded ${unit}`, (s, r) => amount(s.units.perAttempt, r.currency)],
    [`Cost / 1,000 recorded ${unit}${modelOnly || localOnly ? "s" : ""}`, (s, r) => amount(s.units.perThousandAttempts, r.currency)],
    ["Cost / 1,000 original attempted tasks", (s, r) => amount(s.units.perThousandTasks, r.currency)],
    ["Cost / 1,000 qualified tasks", (s, r) => amount(s.uncertain ? null : s.units.perThousandQualified, r.currency)],
    ["Recorded timing coverage", (s, r) => `${s.durationCount}/${s.attempts} attempts · ${r.timing}`],
    ["P50 / P95 (seconds, all recorded attempts)", s => `${number(s.p50)} / ${number(s.p95)}`],
    ["Successful attempt timing coverage", s => `${s.successfulDurationCount}/${s.successfulAttempts}`],
    ["P50 / P95 (seconds, successful attempts only)", s => `${number(s.successfulP50)} / ${number(s.successfulP95)}`],
  ];
  return <><Table label="Run delivery, cost and timing" labels={["Metric", ...(baseline ? ["Baseline"] : []), "Candidate"]} rows={rows.map(([label, render]) => [label, ...(baseline && report.baseline ? [render(report.baseline, baseline)] : []), render(report.candidate, candidate)])}/>
    <p>Unexecuted and operational failures stay outside the content-quality denominator. An incomplete or failed delivery stays in attempted-task end-to-end results. Unknown outcomes remain visible. Manual and rules attempts describe local executions. Costs use supplied attempt amounts, including failed attempts and retries; token usage is display-only, and reasoning is never billed again here.</p>
    <p>Percentiles use recorded attempt durations, sorted by nearest rank. All-attempt and successful (status OK) samples are shown separately; the P95 decision gate uses all recorded attempts. A partial set remains visible with its sample count. Unrecorded retry gaps and user waiting time are unknown. Comparison requires a common timing boundary and complete coverage.</p>
    {report.baseline && <p><strong>Comparable cost difference (candidate minus baseline, recorded totals):</strong> {report.costComparable ? amount(report.candidate.totalCost! - report.baseline.totalCost!, candidate.currency) : "Unavailable — confirm the same attempted population, currency, scope and basis."} <strong>Comparable P95 difference:</strong> {report.timingComparable ? `${number(report.candidate.p95! - report.baseline.p95!)} seconds` : "Unavailable — confirm boundary and complete timing."}</p>}
  </>;
}
function CaseDetails({ item, run, title, example }: { item: SwitchCase | undefined; run: SwitchRun | undefined; title: string; example: boolean }) {
  if (!item || !run) return <div className="switch-card"><h4>{title}</h4><p>Case absent in this scope.</p></div>;
  return <div className="switch-card"><h4>{title}</h4><dl className="switch-facts">
    <dt>Local case ID</dt><dd>{item.id}</dd><dt>Split / scenario</dt><dd>{item.split} / {item.scenario ?? unknown}</dd>
    <dt>Input / alignment fingerprint</dt><dd>{item.inputHash ?? unknown} / {item.alignmentHash ?? unknown}</dd>
    <dt>Final delivery</dt><dd>{item.attempts.length ? applicationValid(item) ? "Application valid" : "Incomplete, failed or unknown" : "Unexecuted"}</dd>
    <dt>Content qualification / critical check</dt><dd>{item.qualified} / {item.critical}</dd><dt>End-to-end</dt><dd>{endToEnd(item)}</dd>
  </dl><p><strong>Reason</strong> · {item.reason ?? unknown}</p>{item.evidence && <p><strong>Evidence</strong> · {item.evidence}</p>}{item.diagnostics && <p><strong>Diagnostics</strong> · {item.diagnostics}</p>}
    {item.attempts.length > 0 && <ol className="switch-attempts">{item.attempts.map((attempt, index) => <li key={index}><strong>{index === item.attempts.length - 1 ? "Final attempt" : `Attempt ${index + 1}`}</strong> · {attempt.status} · local ID {attempt.id}<br/>Parsed {yesNo(attempt.parsed)} · delivered {yesNo(attempt.delivered)} · {example ? "Example cost" : "Cost"} {amount(attempt.cost, run.currency)} · duration {number(attempt.seconds)} s
      {attempt.usage && <p>Declared token usage: {Object.entries(attempt.usage).map(([field, value]) => `${field}: ${number(value)}`).join(" · ")}. Display only.</p>}</li>)}</ol>}
  </div>;
}
function isVisible(row: SwitchRow, filter: string) {
  if (filter === "new") return row.newIssue;
  if (filter === "changed") return row.changed;
  if (filter === "candidate-not-passed") return !row.candidate || endToEnd(row.candidate) !== "pass" || row.candidate.critical === "fail";
  return reviewTypes.find(type => type.key === filter)?.matches(row) ?? true;
}
const emptyEconomics = { monthlyQualified: "", sharePercent: "", fixedMonthly: "", oneTime: "" };
type EconomicsValues = typeof emptyEconomics;
function parseEconomics(values: EconomicsValues): EconomicsInput | null {
  const parsed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, decimal(value)])) as Record<keyof typeof values, number | null>;
  if (!Object.values(parsed).every(value => value !== null) || !Number.isSafeInteger(parsed.monthlyQualified) || parsed.sharePercent! > 100) return null;
  return { monthlyQualified: parsed.monthlyQualified!, sharePercent: parsed.sharePercent!, fixedMonthly: parsed.fixedMonthly!, oneTime: parsed.oneTime! };
}
function Economics({ report, currency, values, setValues }: { report: SwitchReport; currency: string | null; values: EconomicsValues; setValues: (v: EconomicsValues) => void }) {
  const labels = { monthlyQualified: "Monthly qualified tasks", sharePercent: "Applicable share (%)", fixedMonthly: "Additional monthly fixed cost", oneTime: "One-time transition cost" };
  const parsed = parseEconomics(values);
  const result = parsed ? switchEconomics(report, parsed) : null;
  return <section><h3>Conditional monthly economics</h3>
    <p>Projection uses a comparable, complete full-cost subtotal per qualified task in the same currency and original population. Assume the entered monthly workload and applicable share explicitly. Delivery quality and actual operating costs require separate verification.</p>
    {!report.fullCostComparable ? <p>Unavailable: comparable complete full costs and positive known qualified denominators are required.</p> : <>
      <div className="task-controls">{Object.entries(labels).map(([key, label]) => <label key={key}>{label}<input inputMode="decimal" value={values[key as keyof typeof values]} onChange={event => setValues({...values, [key]: event.target.value})}/></label>)}</div>
      {result ? <p><strong>Gross monthly difference:</strong> {amount(result.gross, currency)} · <strong>Net monthly savings:</strong> {amount(result.net, currency)} · <strong>Payback:</strong> {result.paybackMonths === null ? "Unavailable (no positive net savings)" : `${number(result.paybackMonths)} months`}. This scenario assumes the supplied costs and share; it conveys no rollout authorization.</p> : <p>Enter nonnegative assumptions (whole monthly tasks and share from 0 to 100).</p>}
    </>}
  </section>;
}

function correctiveStep(message: string) {
  if (message.includes("duplicate")) return "Check the original IDs. Keep retries under the same case with unique attempt IDs.";
  if (message.includes("5 MB") || message.includes("Too many attempts")) return "Prepare a smaller matched set on both sides. Keep all retries for each included task.";
  if (message.includes("delivery") || message.includes("delivered") || message.includes("parse.")) return "Reconcile the final status, parse and delivery flags. Use unknown judgments for undelivered content.";
  return "Check the source export against the format guide below, then select the corrected file again.";
}

function PreparationGuide() {
  return <details className="switch-preparation">
    <summary>Prepare your results</summary>
    <ol>
      <li>Decide what qualifies and which errors must stop a switch. Freeze the rubric, quality target, P95 limit and budget before testing. Reserve untouched cases.</li>
      <li>Export an already judged run for each side. Use the current model, rules or manual process as baseline. Use the proposed setup as candidate. For one file, choose single candidate review.</li>
      <li>Remove private text and identifiers. Match each case by a stable anonymous ID, input and alignment fingerprints, task and rubric versions, split and scenario. Keep the two run IDs and actual configurations distinct.</li>
      <li>Keep every attempt in order, including failures and retries. Record final parsing and delivery, consistent cost and timing boundaries, and unknowns where unmeasured. Use the templates for structure only.</li>
    </ol>
    <p>After import, check both identities and the paired case counts. Correct mismatches in the source files and reselect them. Legacy matches remain provisional.</p>
  </details>;
}

export function SwitchDecision({ report, sample, importedTemplate, onFilter }: {
  report: SwitchReport; sample: boolean; importedTemplate: boolean; onFilter: (filter: string) => void;
}) {
  const issues = report.rows.filter(row => row.newIssue);
  const improvements = report.rows.filter(row => row.outcome === "improved");
  const counts = report.baseline;
  const costA = counts?.totalCost;
  const costB = report.candidate.totalCost;
  const example = sample || importedTemplate;
  return <div className="switch-decision" aria-live="polite">
    {example && <p className="example-label">{sample ? fictionalSwitchNotice : "Fictional template identifiers · Source unverified"}</p>}
    <h3>{decisionText[report.decision]}</h3>
    {!!report.knownFailures.length && <div className="switch-blockers">
      <h4>Known blockers</h4>
      <ul>{report.knownFailures.map(reason => <li key={reason}>{reason}</li>)}</ul>
    </div>}
    <p><strong>Next step</strong> · {nextCheck(report)}</p>
    <div className="switch-actions">
      {issues.length > 0 && <a href="#switch-cases" onClick={() => onFilter("new")}>Review new issues</a>}
      {counts && <a href="#switch-gates">Check decision gates</a>}
      <a href="#switch-cases" onClick={() => onFilter("all")}>All case details</a>
    </div>
    {counts && <div className="switch-summary">
      <p><strong>{example ? "Example qualification" : "Qualified tasks"}</strong> · Baseline {counts.qualified}/{counts.attempted} · Candidate {report.candidate.qualified}/{report.candidate.attempted}</p>
      <p>New content failures: {report.rows.filter(row => row.outcome === "new-failure").map(row => `Case ${row.index}`).join(", ") || "None"} · Improvements: {improvements.map(row => `Case ${row.index}`).join(", ") || "None"}.</p>
      {example && costA != null && costB != null && <p><strong>{sample ? "Invented recorded totals" : "Unverified template totals"}</strong> · {amount(costA, report.basis.baseline?.currency)} → {amount(costB, report.basis.candidate.currency)}
        {sample && costA > 0 && <> ({((costA - costB) / costA * 100).toFixed(1)}% lower in this example)</>}. {report.costComparable ? "Compare only within the declared conditions." : "These totals cannot establish comparable savings."}</p>}
    </div>}
    {!counts && <p><strong>Single candidate only</strong> · {report.candidate.qualified} qualified out of {report.candidate.attempted} attempted tasks. No comparative savings or migration approval.</p>}
    {sample && counts && <FictionalSupportCases/>}
    <ReviewGuidance report={report} onFilter={onFilter}/>
    {importedTemplate && <p className="note">This template import is excluded from own-results completion feedback.</p>}
    {!!report.reasons.length && <details>
      <summary>Missing evidence and unconfirmed conditions ({report.reasons.length})</summary>
      <ul>{report.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
    </details>}
    <p className="note">{report.change}. Scope: {report.scenario ?? "all declared cases"}.</p>
  </div>;
}

export function SwitchCheck({ planningModels = [] }: { planningModels?: string[] }) {
  const [mode, setMode] = useState<"paired" | "single">("paired");
  const [sample, setSample] = useState(false);
  const [sampleError, setSampleError] = useState(false);
  const [slots, setSlots] = useState<Slots>(emptySlots);
  const [gate, setGate] = useState<SwitchGates>(emptySwitchGates);
  const [thresholds, setThresholds] = useState({ minQualifiedPercent: "", maxP95Seconds: "", maxCost: "" });
  const [scenario, setScenario] = useState<string | null>(null);
  const [economics, setEconomics] = useState<EconomicsValues>(emptyEconomics);
  const [filter, setFilter] = useState("all");
  const [revision, setRevision] = useState(0);
  const [copyRevision, setCopyRevision] = useState(0);
  const [feedback, setFeedback] = useState({ sample_ready: false, own_start: false, own_complete: false, own_export: false });
  const [feedbackConsent, setFeedbackConsent] = useState(false);
  const sequence = useRef({ baseline: 0, candidate: 0 });
  const resultStart = useRef<HTMLDivElement>(null);
  function markFeedback(step: FeedbackStep) {
    // This bounded preview is component-local. It does not emit a signal or persist a record.
    if (measurementAllowed()) setFeedback(current => current[step] ? current : { ...current, [step]: true });
  }
  function invalidateReport() {
    setGate(emptySwitchGates); setThresholds({ minQualifiedPercent: "", maxP95Seconds: "", maxCost: "" }); setScenario(null); setEconomics(emptyEconomics); setFilter("all"); setRevision(value => value + 1); setFeedbackConsent(false);
  }
  function reset(nextMode = mode) {
    sequence.current.baseline++; sequence.current.candidate++; setMode(nextMode); setSlots(emptySlots()); setSample(false); setSampleError(false); invalidateReport();
  }
  function runSample() {
    if (sample) { resultStart.current?.focus(); return; }
    if (Object.values(slots).some(value => value.status !== "empty") && !window.confirm("Replace your local results with the fictional example?")) return;
    const exampleBaseline = parseSwitchRun(JSON.stringify(fictionalSwitchTemplate("baseline")));
    const exampleCandidate = parseSwitchRun(JSON.stringify(fictionalSwitchTemplate("candidate")));
    if (!("run" in exampleBaseline) || !("run" in exampleCandidate)) { setSampleError(true); return; }
    reset("paired");
    setSample(true);
    setSlots({ baseline: { status: "ready", run: exampleBaseline.run }, candidate: { status: "ready", run: exampleCandidate.run } });
    markFeedback("sample_ready");
  }
  function useOwnResults() {
    if (sample) reset("paired");
    markFeedback("own_start");
  }
  async function load(side: Side, file: File | null) {
    const ticket = ++sequence.current[side];
    invalidateReport();
    const place = (slot: Slot) => setSlots(current => ({ ...current, [side]: slot }));
    if (!file) { place({ status: "empty" }); return; }
    if (file.size > SWITCH_FILE_BYTES) { place({ status: "error", error: "File exceeds the 5 MB limit." }); return; }
    place({ status: "reading" });
    try {
      const text = await file.text();
      if (sequence.current[side] !== ticket) return;
      const result = parseSwitchRun(text);
      if (sequence.current[side] !== ticket) return;
      place("run" in result ? { status: "ready", run: result.run } : { status: "error", error: result.error });
    } catch { if (sequence.current[side] === ticket) place({ status: "error", error: "The JSON file could not be read." }); }
  }
  const candidate = slots.candidate.status === "ready" ? slots.candidate.run : undefined;
  const baseline = mode === "paired" && slots.baseline.status === "ready" ? slots.baseline.run : undefined;
  const report = candidate && (mode === "single" || baseline) ? buildSwitchReport(baseline, candidate, { ...gate, ...Object.fromEntries(Object.entries(thresholds).map(([key, value]) => [key, decimal(value)])) }, scenario) : undefined;
  const importedTemplate = !sample && [baseline, candidate].some(run => run?.format === "native" && run.taskVersion === "fictional-task-v1" && ["fictional-baseline", "fictional-candidate"].includes(run.runId));
  const reportReady = Boolean(report);
  useEffect(() => {
    if (reportReady) resultStart.current?.focus();
  }, [reportReady, sample]);
  const exampleLabel = sample ? "Fictional example · invented outcomes and costs" : importedTemplate ? "Template import · unverified outcomes and costs" : "";
  const ownPairedReport = Boolean(!sample && baseline && candidate && report && !report.comparisonError && !importedTemplate && report.rows.some(row => row.alignment === "matched" && ["both-pass", "improved", "new-failure", "both-fail"].includes(row.outcome)));
  function exportReport() {
    if (!report) return;
    const summary = sanitizedSwitchReport(report, parseEconomics(economics), sample ? "fictional-example" : importedTemplate ? "unverified-template" : undefined);
    downloadJson(summary, sample ? "switch-check-fictional-summary.json" : "switch-check-summary.json");
    if (ownPairedReport && feedbackConsent) markFeedback("own_export");
  }
  const gateLabels = { sameConditions: "I confirmed the same workload, criteria, conditions and cost/timing boundaries.", identityConfirmed: "I verified the effective identities, permissions and frozen configurations.", holdoutConfirmed: "I confirmed this declared held-out sample was independent of tuning and suitable for the stated scope.", rollbackConfirmed: "I tested recovery or fallback and confirmed who can stop and reconcile.", baselineCurrentConfirmed: "I separately confirmed the baseline is the healthy current setup (for a retain recommendation).", thresholdsFrozen: "I set these quality, latency and budget thresholds before the evaluation." } as const;
  function slot(side: Side) {
    const value = slots[side];
    return <div className="switch-card"><label><strong>{side === "baseline" ? "Baseline results JSON" : "Candidate results JSON"}</strong><input type="file" accept=".json,application/json" onChange={event => { const file = event.currentTarget.files?.[0] ?? null; event.currentTarget.value = ""; void load(side, file); }}/></label>
      <p role={value.status === "error" ? "alert" : "status"}>{value.status === "ready" ? `${value.run.format === "native" ? "Native v1" : "Legacy provisional"} · ${value.run.cases.length} cases loaded locally.` : value.status === "error" ? `${value.error} ${correctiveStep(value.error)}` : value.status === "reading" ? "Reading locally…" : "No file selected."}</p>
      <button type="button" onClick={() => void load(side, null)}>Clear {side}</button></div>;
  }
  return <section id="switch-check" tabIndex={-1} className="switch-check" aria-labelledby="switch-check-heading">
    <p className="eyebrow">Local result comparison</p><h2 id="switch-check-heading">Switch Check</h2>
    <p>Try a fictional comparison or import your evaluated text results. Files stay in this browser’s memory. Switch Check compares your judgments and costs without calling a model.</p>
    <nav className="report-links" aria-label="Comparison tools"><a href="#pair-heading">Pick models</a><a href="#tasks">Check task fit</a><a href="#workload-cost">Estimate cost</a></nav>
    <div className="switch-actions"><button className="switch-sample-action" type="button" onClick={runSample}>Run a sample comparison</button><button type="button" onClick={useOwnResults}>Use my own results</button></div>
    {planningModels.length > 0 && <p className="note">Selected catalog models for planning: {planningModels.join(" · ")}. Imported run identities come from the files. The fictional example uses invented identities.</p>}
    {sampleError && <p role="alert">The fictional example could not be loaded.</p>}
    {sample ? <p role="status">Choose “Use my own results” to clear the sample and start a local import.</p> : <>
    <div className="switch-import">
      <PreparationGuide/>
      <label>Evaluation mode<select value={mode} onChange={event => reset(event.target.value as typeof mode)}><option value="paired">Compare baseline and candidate</option><option value="single">Single candidate only</option></select></label>
      <div className="switch-grid">{mode === "paired" && slot("baseline")}{slot("candidate")}</div>
      <div className="switch-actions"><button type="button" onClick={() => reset()}>Clear all and reset</button><button type="button" onClick={() => downloadJson(fictionalSwitchTemplate("baseline"), "switch-check-fictional-baseline.json")}>Download fictional baseline template</button><button type="button" onClick={() => downloadJson(fictionalSwitchTemplate("candidate"), "switch-check-fictional-candidate.json")}>Download fictional candidate template</button></div>
      <p className="note">Maximum 5 MB and {SWITCH_CASE_LIMIT} cases per file, up to 20 attempts per case and {SWITCH_ATTEMPT_LIMIT.toLocaleString("en-US")} per run. Templates contain invented data showing equal aggregate pass counts and one new failure.</p>
      <details><summary>JSON format and required fields</summary>
        <p>Native <code>schemaVersion: 1</code> uses <code>runId, kind, taskVersion, rubricVersion, identity, timing, currency, costScope, costBasis, cases</code>. Use exact opaque identifiers for versions and fingerprints; enter <code>null</code> explicitly where unknown. <code>kind</code> is model, manual or rules; model identity includes requestedId, returnedId, snapshot, channel, route, configHash and importer-declared verified.</p>
        <p>Cases contain <code>id, inputHash, alignmentHash, split, scenario, qualified, critical, reason, attempts</code>, with optional evidence and diagnostics. Split is holdout, development, historical or unknown. Qualification and critical judgments are pass, fail or unknown. Ordered attempts use <code>id, status, parsed, delivered, cost, seconds</code> and optional numeric usage. The latest attempt represents final delivery; an empty attempt array means unexecuted. IDs must be unique within the file. A qualifying case requires final OK, parsed and delivered. Operational errors and incomplete delivery use unknown content judgments.</p>
        <p>Attempt statuses: ok, incomplete, auth, network, quota, access, timeout, protocol, failed. Cost is a nonnegative amount in the declared uppercase currency; select api, full or unknown scope and estimate, invoice, user_reported or unknown basis. Timing is request, end-to-end or unknown, in seconds per attempt. Use null for unmeasured amounts, booleans and timing, rather than inventing zero. Unrecognized fields are ignored. Legacy <code>{'{"model":"…","results":[…]}'}</code> document-feedback exports are supported with provisional metadata equality only; exact fingerprints, verified identity, latency and costs remain unknown.</p>
      </details>
    </div>
    </>}
    {!report || !candidate ? <p role="status">Load valid results for the selected evaluation mode to see a decision. A new or invalid file clears the previous report.</p> : <div key={revision} className="switch-report" tabIndex={-1} ref={resultStart} onChangeCapture={() => setCopyRevision(value => value + 1)}>
      <SupportContact/>
      <SwitchDecision report={report} sample={sample} importedTemplate={importedTemplate} onFilter={value => { setFilter(value); setCopyRevision(previous => previous + 1); }}/>
      <DecisionCopy key={copyRevision} text={anonymousDecision(report, sample, importedTemplate)}/>
      {baseline && <section id="switch-gates" tabIndex={-1}><h3>Declare the decision gates</h3><div className="task-controls">
        <label>Evaluation scope<select value={scenario ?? ""} onChange={event => {setScenario(event.target.value || null); setGate(emptySwitchGates); setEconomics(emptyEconomics); setFilter("all"); setFeedbackConsent(false); setRevision(value => value + 1);}}><option value="">All declared cases</option>{switchScenarios(baseline, candidate).map(value => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>Minimum end-to-end qualification (%)<input inputMode="decimal" value={thresholds.minQualifiedPercent} onChange={event => {setThresholds({...thresholds,minQualifiedPercent:event.target.value});setGate({...gate,thresholdsFrozen:false});}}/></label>
        <label>Maximum P95 per recorded attempt (seconds)<input inputMode="decimal" value={thresholds.maxP95Seconds} onChange={event => {setThresholds({...thresholds,maxP95Seconds:event.target.value});setGate({...gate,thresholdsFrozen:false});}}/></label>
        <label>Maximum total candidate cost in scope ({candidate.currency ?? "declared currency"})<input inputMode="decimal" value={thresholds.maxCost} onChange={event => {setThresholds({...thresholds,maxCost:event.target.value});setGate({...gate,thresholdsFrozen:false});}}/></label>
      </div><p>Any new material failure or critical candidate failure stops the recommendation. A declared scenario is considered only with aligned, independently held-out evidence in that exact group.</p>
      <div className="switch-confirmations">{Object.entries(gateLabels).map(([key,label]) => <label key={key}><input type="checkbox" checked={gate[key as keyof typeof gateLabels]} onChange={event => setGate({...gate,[key]:event.target.checked})}/>{label}</label>)}</div></section>}
      <div className="switch-grid">{baseline && <Identity run={baseline} title="Baseline"/>}<Identity run={candidate} title="Candidate"/></div>
      <h3>Delivery, qualification and cost</h3>{exampleLabel && <p className="example-label">{exampleLabel}</p>}<StatsTable baseline={baseline} candidate={candidate} report={report}/>
      {baseline && <><h3>Paired content outcomes</h3><p>Exact declared matches: {report.alignment.exact} · Provisional metadata matches: {report.alignment.provisional} · Content-judged pairs: {report.alignment.contentPairs}.</p><p>Both passed: {report.grid.bothPass} · Improved: {report.grid.improved} · New failures: {report.grid.newFailure} · Both failed: {report.grid.bothFail}. Operational or delivery differences: {report.grid.operational} · Unresolved or unexecuted: {report.grid.unresolved} · Unaligned: {report.grid.unaligned}. Four-grid outcomes include only known content judgments after matched delivery. Legacy matches are provisional.</p>
        {exampleLabel && <p className="example-label">{exampleLabel} · projection only</p>}<Economics report={report} currency={candidate.currency} values={economics} setValues={setEconomics}/></>}
      <h3 id="switch-cases" tabIndex={-1}>Case details</h3>{exampleLabel && <p className="example-label">{exampleLabel}</p>}<label>Filter cases<select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All cases</option><option value="new">New issues</option><option value="changed">Changed cases</option><option value="candidate-not-passed">Candidate not passed</option>
        {reviewTypes.filter(type => report.rows.some(type.matches)).map(type => <option key={type.key} value={type.key}>{type.label}</option>)}
      </select></label>
      {report.rows.filter(row => isVisible(row, filter)).length === 0 && <p>No cases match this filter.</p>}
      <div className="switch-cases">{report.rows.filter(row => isVisible(row, filter)).map(row => <details key={row.index}><summary>Case {row.index} · {outcomeText[row.outcome]} · {alignmentText[row.alignment]}{row.newIssue ? " · New issue" : ""}</summary><div className="switch-grid">{baseline && <CaseDetails item={row.baseline} run={baseline} title="Baseline" example={!!exampleLabel}/>}<CaseDetails item={row.candidate} run={candidate} title="Candidate" example={!!exampleLabel}/></div></details>)}</div>
      <h3>Retest and recovery</h3><ol>{switchRecovery.map(step => <li key={step}>{step}</li>)}</ol>
      {ownPairedReport && <div className="switch-confirmations"><label><input type="checkbox" checked={feedbackConsent} onChange={event => setFeedbackConsent(event.target.checked)}/> I want to record my own completion or export intent in this tab's local-only feedback preview.</label><div><button type="button" disabled={!feedbackConsent} onClick={() => markFeedback("own_complete")}>Mark my own comparison complete locally</button></div></div>}
      {exampleLabel && <p className="example-label">{exampleLabel} · the export identifies this source.</p>}
      <button type="button" onClick={exportReport}>Download anonymized summary (JSON)</button><p className="note">Export contains aggregate counts, amounts, classifications, gate conditions, generated decision limitations, recovery steps and anonymous case indexes. Local evidence, user text, identities, filenames and input fingerprints stay on this device. Refresh or clear to discard local state.</p>
    </div>}
    <details className="switch-feedback"><summary>Local-only feedback preview</summary><p>These are boolean indicators for this page only. Nothing here is sent or saved. Own completion and export require an explicit choice and at least one exactly aligned, content-judged pair. Known fictional template imports are excluded. Opt-out, Do Not Track and Global Privacy Control pause new indicators.</p><ul>{Object.entries(feedbackLabels).map(([step, label]) => <li key={step}>{label} · {feedback[step as FeedbackStep] ? "Recorded locally" : "Unknown / no explicit action"}</li>)}</ul><p className="note">A voluntary self-report or download intent does not verify the source, external adoption or successful saving of a file.</p></details>
  </section>;
}
