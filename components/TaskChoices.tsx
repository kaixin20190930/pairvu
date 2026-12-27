"use client";

import Link from "next/link";
import { opusRetention, claudeSources } from "@/lib/models/claude-ada";
import { useEffect, useState } from "react";
import { markDecisionSignal } from "./DecisionAnalytics";
import { assessTask, goals, manualBaseline, tasks, type Goal, type Scope, type Task, type TaskRecord } from "@/lib/models/task-choices";

const batch = [
  ["claude-opus-5-6", "USD $2 input / $10 output per million. Check cache rates separately and confirm retention eligibility."],
  ["claude-sonnet-5-6", "USD $1 input / $5 output per million. Check cache rates separately."],
  ["claude-haiku-5-5", "USD $0.05 input / $0.25 output per million up to 100K prompt tokens, then $0.25 / $1.25."],
  ["claude-opus-5-5", "USD $2 input / $10 output per million."],
  ["claude-sonnet-5-5", "USD $1 input / $5 output per million."],
];

function Evidence({ model: m, local }: { model: TaskRecord; local: boolean }) {
  const { service, weights, notice } = m.reviews;
  const review = local ? weights : service;
  const sources = [...m.sources, m.policy, ...(weights ? [weights.source] : []), ...(local ? [] : [m.priceSource])];
  const unique = [...new Map(sources.map(s => [s.url + s.accessed, s])).values()];
  return <div className="task-evidence">
    <p>{local ? "Hosted status · " : ""}{m.status} · {m.nominalContext ?? (m.context === null ? "Context undisclosed" : `${m.context.toLocaleString("en-US")} ${m.kind === "Decision" ? "input tokens" : "catalog tokens"}`)} · {m.open === null ? "Public weights unconfirmed" : m.open ? "Downloadable weights" : "Closed weights"}</p>
    {!local && !m.historical && <p>{m.service} · {m.region} · {m.mode} · {m.durationPrice ?? (m.price === undefined ? "Input rate unknown" : `${m.currency} ${m.price} per 1M input tokens`)}
      {m.durationPrice ? " · Token rates N/A" : m.kind === "Decision" ? " · Generated text output N/A" : m.output === undefined ? " · Output rate unknown" : ` · ${m.currency} ${m.output} per 1M output tokens`}{m.tariff && <> · <Link href={m.tariff}>See peak rates</Link></>}</p>}
    {review && <p><a data-decision-source-role={local ? "specification" : "availability"} href={review.source.url}>{local ? "Weight release" : "Channel review"}</a> · checked {review.source.accessed}</p>}
    <details><summary>Sources and access</summary>
      {review && <p>{review.scope} Review target · {review.due}.</p>}
      {!local && m.priceNote && <p>{m.priceNote}</p>}
      {m.access && m.access !== review?.scope && <p>{m.access}</p>}
      {!local && notice && <p>From {notice.effective} · {notice.scope} <a data-decision-source-role="pricing" href={notice.source.url}>{notice.source.label}</a> · checked {notice.source.accessed}</p>}
      {unique.filter(s => s.url !== review?.source.url || s.accessed !== review.source.accessed)
        .map(source => <p key={source.url + source.accessed}><a href={source.url}>{source.label}</a> · checked {source.accessed}</p>)}
    </details>
  </div>;
}

export function OpusMigrationTargets({ results }: { results: ReturnType<typeof assessTask>["results"] }) {
  const available = (id: string) => results.some(result => result.model.id === id && result.outcome !== "Excluded");
  const preferred = available("claude-opus-5-6");
  const fallback = available("claude-opus-5-5");
  return <>
    <p>Published retention policy · {opusRetention} <a href={claudeSources.migration.url}>Migration guide</a></p>
    {preferred || fallback ? <p>Check against your current filters · {preferred && <Link href="/models/claude-opus-5-6">Preferred Opus 5.6 if eligible</Link>}
      {preferred && fallback && " · "}{fallback && <Link href="/models/claude-opus-5-5">Opus 5.5 fallback only if retention requirements cannot be met</Link>}</p>
      : <p>Both Opus migration targets are excluded by your current filters.</p>}
  </>;
}

export function TaskChoices({ records, selected, supported, initialCurrent = "" }: { records: TaskRecord[]; selected: string[]; supported: string[]; initialCurrent?: string }) {
  const defaultTask = (id: string): Task => records.find(m => m.id === id)?.kind === "Decision" ? "decisions" : "coding";
  const [task, setTask] = useState<Task>(() => defaultTask(initialCurrent));
  const [current, setCurrent] = useState(initialCurrent);
  const [goal, setGoal] = useState<Goal>("fit");
  const [scope, setScope] = useState<Scope>("any");
  const [outage, setOutage] = useState(false);
  const [interacted, setInteracted] = useState(Boolean(initialCurrent));
  useEffect(() => {
    if (!initialCurrent) return;
    setCurrent(initialCurrent);
    setOutage(false);
    setTask(records.find(m => m.id === initialCurrent)?.kind === "Decision" ? "decisions" : "coding");
    setInteracted(true);
  }, [initialCurrent, records]);
  const [windowText, setWindowText] = useState("");
  const [cap, setCap] = useState("");
  const [weights, setWeights] = useState(false);
  const [picked, setPicked] = useState<string[]>();
  const local = task === "private" || goal === "private";
  const baseline = records.find(m => m.id === current);
  const minimum = Number(windowText);
  const ceiling = local || cap === "" ? null : Number(cap);
  const error = !/^\d*$/.test(windowText) || !Number.isSafeInteger(minimum)
    ? "Enter the minimum window as a whole number of tokens."
    : ceiling !== null && (!/^(?:\d+\.?\d*|\.\d+)$/.test(cap) || !Number.isFinite(ceiling))
      ? "Enter a nonnegative input rate in USD." : null;
  const { results, eligible } = assessTask(records, task, { current, minimum, ceiling, weights, goal, scope, outage }, selected);
  const alternatives = eligible.filter(id => id !== current);
  const baselineResult = results.find(r => r.model.id === current);
  const retired = baseline?.historical || baseline?.status === "Deprecated" || baseline?.status === "Retired";
  // The reference is independent of task eligibility and isn't a removable candidate.
  const reference = baseline && !retired && !baseline.restrictedAccess ? baseline : undefined;
  const suggestions = alternatives.slice(0, 3);
  const explicit = picked ?? (selected.length ? selected : undefined);
  const chosen = explicit ? explicit.filter(id => alternatives.includes(id)) : suggestions;
  // Preserve the published task order without recommending an unselected replacement.
  const screened = alternatives.filter(id => chosen.includes(id));
  const priority = results.find(r => r.model.id === screened[0]);
  const review = priority && (local ? priority.model.reviews.weights : priority.model.reviews.service);
  const remove = (id: string) => setPicked(chosen.filter(x => x !== id));
  const visible = new Set([current, ...(explicit ?? []), ...selected, ...suggestions]);
  const shortlist = [...visible].flatMap(id => results.filter(r => r.model.id === id));
  const rest = results.filter(r => !visible.has(r.model.id));
  const nameOf = (id: string) => records.find(m => m.id === id)!.name;

  // Both actions use the same order. Keep unavailable tariffs visible without substituting a baseline.
  const comparison = reference ? [reference.id, ...chosen] : chosen;
  const priced = comparison.filter(id => supported.includes(id));
  const unavailable = comparison.filter(id => !supported.includes(id));
  const target = comparison.length >= 2 ? `/compare?models=${comparison.join(",")}`
    : reference ? `/compare?replacement=${reference.id}` : null;
  const interact = (activeTask = task) => { setInteracted(true); markDecisionSignal(`task_${activeTask}_interaction`); };
  const renderResult = ({model, outcome, reason}: typeof results[number]) => <li key={model.id}>
    <div><strong>{priority?.model.id === model.id ? "Evaluate first" : outcome === "Evaluate first" ? "Alternative" : outcome}</strong>{model.id === current && " · Current model"}{selected.includes(model.id) && " · In comparison"}
      <h3><Link href={`/models/${model.id}`}>{model.name}</Link></h3><p>{reason}</p>
      {alternatives.includes(model.id) && <label className="task-pick">
        <input type="checkbox" checked={chosen.includes(model.id)} disabled={comparison.length >= 5 && !chosen.includes(model.id)}
          aria-label={`Compare ${model.name}`}
          onChange={event => { interact(); if (event.target.checked) { setPicked([...chosen, model.id]); markDecisionSignal("candidate_selected"); } else remove(model.id); }}/>
        Compare
      </label>}
    </div>
    <Evidence model={model} local={local}/>
  </li>;

  return <section id="tasks" tabIndex={-1} className="task-choices" aria-labelledby="task-heading" data-replacement-entry={initialCurrent || undefined}>
    <h2 id="task-heading">Find a model or replacement</h2>
    <p>Screen {records.length} models against your task, goal and hard limits. Start with a short evaluation list and verify the evidence on your own workload.</p>
    <div className="task-controls" onChange={event => { if (!(event.target instanceof HTMLSelectElement && event.target.name === "task")) interact(); }}>
      <label>Task<select name="task" value={task} onChange={event => { const next = event.target.value as Task; setTask(next); interact(next); }}>
        {Object.entries(tasks).map(([id, t]) => <option key={id} value={id}>{t.title}</option>)}
      </select></label>
      <label>Current solution<select value={current} onChange={event => { setCurrent(event.target.value); setOutage(false); }}>
        <option value="">First model / no baseline</option>
        <option value={manualBaseline}>Manual work or rules</option>
        {records.map(m => <option key={m.id} value={m.id} disabled={m.restrictedAccess}>{m.name}{m.restrictedAccess ? " · invitation-only" : ""}</option>)}
      </select></label>
      <label>Goal<select value={goal} onChange={event => setGoal(event.target.value as Goal)}>{Object.entries(goals).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
      <label>Model identity<select value={scope} onChange={event => setScope(event.target.value as Scope)}>
        <option value="any">Any family</option><option value="family">Keep current family</option><option value="exact">Keep exact version or weight release</option>
      </select></label>
      {baseline && <label>Current setup<select value={outage ? "outage" : "working"} onChange={event => setOutage(event.target.value === "outage")}><option value="working">Working / planned change</option><option value="outage">Failing or unavailable now</option></select></label>}
      <label>Minimum window (tokens)<input inputMode="numeric" placeholder="Any" value={windowText} onChange={event => setWindowText(event.target.value)}/></label>
      <label>Max USD / 1M input tokens<input inputMode="decimal" disabled={local} placeholder={local ? "Not applicable" : "No cap"} value={local ? "" : cap} onChange={event => setCap(event.target.value)}/></label>
      <label className="weights-control"><input type="checkbox" checked={local || weights} disabled={local} onChange={event => setWeights(event.target.checked)}/> Require downloadable weights</label>
      <button type="button" onClick={() => {setCurrent(initialCurrent);setGoal("fit");setScope("any");setOutage(false);setWindowText("");setCap("");setWeights(false);setPicked(undefined);interact();}}>Reset constraints</button>
    </div>
    <p className="note">{local
      ? "Local deployment requires weights. The API price cap is inactive. Download access does not establish commercial permission, hardware compatibility or private operating cost."
      : "The cap checks only the first listed USD input tier, excluding output, tools, peak or longer-input surcharges. It cannot predict your total bill."} The window is a published limit, not a guarantee of usable input.</p>
    {error ? <p role="alert">{error}</p> : <section data-decision-task={task} data-replacement-advice={interacted && current ? "true" : undefined}>
      <div className="task-next">
        <strong>Baseline</strong> · {baseline ? <Link href={`/models/${baseline.id}`}>{baseline.name}</Link> : current === manualBaseline ? "Manual or rule-based workflow" : "First model selection"}
        {baseline && <p>{baseline.restrictedAccess ? baseline.access : retired ? <>{baseline.access} <a data-decision-source-role="availability" href={baseline.policy.url}>Official lifecycle guidance</a>{baseline.forwarding && <> · Documented target ID: <code>{baseline.forwarding.replacement}</code>. Verify the request and actual response version. Do not compare two names for the same route.</>}</> : outage ? "Preserve the failing baseline and confirm the incident; the public catalog does not establish operational availability." : "Retain current settings if they meet your acceptance criteria. First test one configuration change at a time (reasoning, caching or request size when supported)."}</p>}
        {baseline?.id === "claude-opus-4-5" && <OpusMigrationTargets results={results}/>}
        {scope === "exact" && <p>Keep exact identity. Verify the actual response snapshot or artifact revision and format before changing channel or deployment. The catalog does not pin weight revision hashes.</p>}
        {local && goal === "channel" && <p>Changing hosted providers requires an API workflow. The private deployment task keeps its local weight constraint.</p>}
        {goal === "channel" && !local && baseline && <p>Check {baseline.channel} and the profile's published service details for an alternate channel serving the same version. Confirm the account, region and version rather than assuming equivalent hosting.</p>}
        {current === manualBaseline && <p>Freeze the current rules or manual acceptance cases, including exceptions and review time, before trying a model. There is no model price baseline.</p>}
        <p role="status">{alternatives.length === 0 ? baseline && outage ? "No verified backup under these constraints. Pause the affected step, reconcile incomplete or duplicate work and confirm a tested fallback before resuming." : retired ? "No independent alternative qualified. Follow the documented migration guidance and verify the target; do not silently relax the limits." : baselineResult?.outcome === "Keep as baseline" ? "No alternative qualified. Keep the healthy baseline if it still meets the acceptance criteria." : "No alternative qualified. Review the blockers below and verify missing evidence before changing your setup."
          : `${alternatives.length} separate catalog candidate${alternatives.length === 1 ? "" : "s"} for evaluation. ${outage && baseline ? "Pause the affected step and reconcile pending work until a fallback is tested." : "Public evidence supports evaluation; compatibility and results remain unverified."}`}</p>
        <div className="task-priority">
          <h3>{tasks[task].title} · {goals[goal]}</h3>
          {priority ? <>
            <p><strong>Evaluate first{explicit && " among your picks"}</strong> · <Link href={`/models/${priority.model.id}`}>{priority.model.name}</Link></p>
            <p>{priority.reason}</p>
            <p className="note">{local ? "Confirm the license, runtime and hardware cost." : "Check account and regional access. Quality and latency need a workload test."}
              {!local && goal === "cost" && !supported.includes(priority.model.id) && " Only the first-tier rate was screened. A full workload estimate is unavailable."}
              {review && <> <a href={review.source.url}>{local ? "Weight release" : "Channel evidence"}</a> · checked {review.source.accessed}</>}
            </p>
            {screened.length > 1 && <p>Also eligible · {screened.slice(1, 3).map(nameOf).join(", ")}</p>}
          </> : <p>{explicit && alternatives.length ? "No eligible alternative selected. Check the assessments below before choosing another model." : "No alternative meets the current requirements."} {tasks[task].gap}</p>}
          <p><strong>Next check</strong> · {tasks[task].check}</p>
        </div>
        {goal === "cost" && !local && <p>First-tier rates are ordered by input then output within the same currency. Actual workload cost also depends on token counts, applicable tiers and accepted outputs.</p>}
        {selected.length > 0 && <p><strong>Your comparison</strong> · {selected.map(nameOf).join(", ")}. See each task assessment below.</p>}
        {explicit?.filter(id => id !== current && !eligible.includes(id)).map(id => <p key={id}>{nameOf(id)} is outside the task shortlist. {results.find(r => r.model.id === id)?.reason}</p>)}
        {reference && <p>{reference.name} stays first as the comparison and cost baseline. {!eligible.includes(current) && baselineResult?.reason}</p>}
        {alternatives.length > 0 && <>
          <p><strong>{explicit ? "Your eligible picks" : "Suggested picks"}</strong> · Choose {reference ? "1–4 candidates alongside your baseline" : "2–5 models"} to compare. {explicit && "Other recommendations are separate until you select them."} {comparison.length === 5 && "Remove one to add another."}</p>
          <div className="task-picks">
            {chosen.map(id => <button type="button" key={id} aria-label={`Remove ${nameOf(id)}`} onClick={() => remove(id)}>{nameOf(id)} ×</button>)}
            {chosen.length > 0 && <button type="button" onClick={() => setPicked([])}>Clear picks</button>}
          </div>
          {target && comparison.length >= 2 && comparison.length <= 5 && <a className="primary-link-button" href={`${target}#pair-heading`} onClick={() => {interact(); markDecisionSignal("candidate_selected");}}>Compare {reference ? "baseline and " : ""}{chosen.length} candidate{chosen.length === 1 ? "" : "s"}</a>}
        </>}
        {comparison.length > 5 ? <p role="alert">Remove one candidate to include {reference?.name} as the baseline. You can compare up to five models.</p>
          : retired ? <p>Choose an active model before estimating a replacement cost.</p>
          : local ? <p>Hosted API tariffs cannot estimate a private deployment.</p>
          : comparison.length > 0 && <>
            {unavailable.length > 0 && <p>No text estimate for {unavailable.map(nameOf).join(", ")}. {reference && unavailable.includes(current) && "The current model stays as your reference. No difference can be calculated."} <Link href="/llm-pricing">Check pricing conditions</Link></p>}
            {target && priced.length > 0 && <p><a href={`${target}#workload-cost`}>Estimate monthly cost for {unavailable.length ? priced.map(nameOf).join(", ") + " only" : comparison.length === 1 ? nameOf(comparison[0]) : "these picks"}</a></p>}
          </>}
        <p><a href="#migration-report">Read a migration report</a> · <a href="#switch-check">Compare your local results</a></p>
        {task === "decisions" && <Link href="/compare/gemini-decision-2-vs-nemotron-3-5-decision">Check hosted and local decision evidence</Link>}
      </div>
      <ul className="task-results">{shortlist.map(renderResult)}</ul>
      <details key={task} onToggle={event => { if (event.currentTarget.open) interact(); }}>
        <summary>Review {rest.length} other models · candidates, evidence gaps and exclusions</summary>
        <ul className="task-results">{rest.map(renderResult)}</ul>
        <a href="#task-heading">Back to filters and picks</a>
      </details>
    </section>}
    <p className="note">For long documents, review <Link href="/models/gpt-6-2-sol">Sol</Link>, <Link href="/models/gpt-6-2-astra">Astra</Link> and <Link href="/models/gemini-4-carbon">Carbon</Link> window definitions. Check access and output limits separately.</p>
    <details data-decision-task="batch" className="task-batch">
      <summary>Asynchronous batch processing · separate billing reference</summary>
      <p>Claude API Message Batches at <code>POST /v1/messages/batches</code> discount standard input and output rates by 50%. Batches expire after 24 hours. Inspect per-request results and handle expiration. The interactive filters above exclude this discount.</p>
      <ul>{batch.map(([id, quote]) => <li key={id}><Link href={`/models/${id}`}>{records.find(m => m.id === id)!.name}</Link> · {quote}</li>)}</ul>
      <p><a href={claudeSources.pricing.url}>Claude 5.6 rates</a> · checked {claudeSources.pricing.accessed}.</p>
      <p><a href="https://platform.claude.com/docs/en/build-with-claude/batch-processing">Official prices, eligibility and expiry</a> · checked November 26, 2026. Tools, cache terms and other channels can change the bill.</p>
    </details>
  </section>;
}
