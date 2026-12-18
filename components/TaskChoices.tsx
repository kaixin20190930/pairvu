"use client";

import Link from "next/link";
import { useState } from "react";
import { assessTask, tasks, type Task, type TaskRecord } from "@/lib/models/task-choices";

const batch = [
  ["claude-haiku-5-5", "USD $0.05 input / $0.25 output per million up to 100K prompt tokens, then $0.25 / $1.25."],
  ["claude-opus-5-5", "USD $2 input / $10 output per million."],
  ["claude-sonnet-5-5", "USD $1 input / $5 output per million."],
];

function Evidence({ model: m, local }: { model: TaskRecord; local: boolean }) {
  const { service, weights, notice } = m.reviews;
  const review = local ? weights : service;
  const sources = [m.spec, m.policy, ...(weights ? [weights.source] : []), ...(local ? [] : [m.priceSource])];
  const unique = [...new Map(sources.map(s => [s.url + s.accessed, s])).values()];
  return <div className="task-evidence">
    <p>{local ? "Hosted status · " : ""}{m.status} · {m.context.toLocaleString("en-US")} {m.kind === "Decision" ? "input tokens" : "catalog tokens"} · {m.open ? "Downloadable weights" : "Closed weights"}</p>
    {!local && !m.historical && <p>{m.service} · {m.region} · {m.mode} · {m.price === undefined ? "Input rate unknown" : `${m.currency} ${m.price} per 1M input tokens`}
      {m.kind === "Decision" && " · Generated text output N/A"}{m.tariff && <> · <Link href={m.tariff}>See peak rates</Link></>}</p>}
    {review && <p><a href={review.source.url}>{local ? "Weight release" : "Channel review"}</a> · checked {review.source.accessed}</p>}
    <details><summary>Sources and access</summary>
      {review && <p>{review.scope} Review target · {review.due}.</p>}
      {m.access && m.access !== review?.scope && <p>{m.access}</p>}
      {!local && notice && <p>From {notice.effective} · {notice.scope} <a href={notice.source.url}>{notice.source.label}</a> · checked {notice.source.accessed}</p>}
      {unique.filter(s => s.url !== review?.source.url || s.accessed !== review.source.accessed)
        .map(source => <p key={source.url + source.accessed}><a href={source.url}>{source.label}</a> · checked {source.accessed}</p>)}
    </details>
  </div>;
}

export function TaskChoices({ records, selected }: { records: TaskRecord[]; selected: string[] }) {
  const [task, setTask] = useState<Task>("coding");
  const [current, setCurrent] = useState("");
  const [windowText, setWindowText] = useState("");
  const [cap, setCap] = useState("");
  const [weights, setWeights] = useState(false);
  const [picked, setPicked] = useState<{ key: string; ids: string[] }>();
  const local = task === "private";
  const minimum = Number(windowText);
  const ceiling = local || cap === "" ? null : Number(cap);
  const error = !/^\d*$/.test(windowText) || !Number.isSafeInteger(minimum)
    ? "Enter the minimum window as a whole number of tokens."
    : ceiling !== null && (!/^(?:\d+\.?\d*|\.\d+)$/.test(cap) || !Number.isFinite(ceiling))
      ? "Enter a nonnegative input rate in USD." : null;
  const { results, eligible } = assessTask(records, task, { current, minimum, ceiling, weights }, selected);

  const key = [task, current, ...selected].join(",");
  const defaults = [...new Set([...selected.filter(id => eligible.includes(id)), ...eligible])].slice(0, 5);
  const chosen = picked?.key === key ? picked.ids.filter(id => eligible.includes(id)) : defaults;
  const remove = (id: string) => setPicked({key, ids: chosen.filter(x => x !== id)});
  const first = eligible.length && task !== "decisions" ? eligible : Object.keys(tasks[task].options);
  const visible = new Set([current, ...selected, ...first.slice(0, 4)]);
  const rest = results.filter(r => !visible.has(r.model.id));
  const renderResult = ({model, outcome, reason}: typeof results[number]) => <li key={model.id}>
    <div><strong>{outcome}</strong>{model.id === current && " · Current model"}{selected.includes(model.id) && " · In comparison"}
      <h3><Link href={`/models/${model.id}`}>{model.name}</Link></h3><p>{reason}</p>
      {eligible.length >= 2 && eligible.includes(model.id) && <label className="task-pick">
        <input type="checkbox" checked={chosen.includes(model.id)} disabled={chosen.length === 5 && !chosen.includes(model.id)}
          aria-label={`Compare ${model.name}`}
          onChange={event => event.target.checked ? setPicked({key, ids: [...chosen, model.id]}) : remove(model.id)}/>
        Compare
      </label>}
    </div>
    <Evidence model={model} local={local}/>
  </li>;

  return <section id="tasks" className="task-choices" aria-labelledby="task-heading">
    <h2 id="task-heading">Start with your task</h2>
    <p>Screen all {records.length} models. Start with the shortlist or expand the other results. The first eligible alternative follows editorial order. Confirm account access and measure quality on your own cases before switching.</p>
    <div className="task-controls">
      <label>Task<select value={task} onChange={event => setTask(event.target.value as Task)}>
        {Object.entries(tasks).map(([id, t]) => <option key={id} value={id}>{t.title}</option>)}
      </select></label>
      <label>Current model (optional)<select value={current} onChange={event => setCurrent(event.target.value)}>
        <option value="">No baseline</option>
        {records.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select></label>
      <label>Minimum window (tokens)<input inputMode="numeric" placeholder="Any" value={windowText} onChange={event => setWindowText(event.target.value)}/></label>
      <label>Max USD / 1M input tokens<input inputMode="decimal" disabled={local} placeholder={local ? "Not applicable" : "No cap"} value={local ? "" : cap} onChange={event => setCap(event.target.value)}/></label>
      <label className="weights-control"><input type="checkbox" checked={local || weights} disabled={local} onChange={event => setWeights(event.target.checked)}/> Require downloadable weights</label>
      <button type="button" onClick={() => {setCurrent("");setWindowText("");setCap("");setWeights(false);setPicked(undefined);}}>Reset constraints</button>
    </div>
    <p className="note">{local
      ? "Local generation requires weights. The API price cap is inactive. Download access does not establish commercial permission, hardware compatibility or private operating cost."
      : "The cap checks only the first listed USD input tier, excluding output, tools, peak or longer-input surcharges. It cannot predict your total bill."} The window is a published limit, not a guarantee of usable input.</p>
    {error ? <p role="alert">{error}</p> : <section data-decision-task={task}>
      <div className="task-next">
        <strong>Next check</strong> · {tasks[task].check}
        <p role="status">{eligible.length === 0 ? "No match for evaluation under these constraints. Review the reasons below or adjust a limit."
          : eligible.length === 1 ? "One candidate for evaluation. Check its evidence before proceeding." : `${eligible.length} candidates for evaluation.`}</p>
        {eligible.length >= 2 && <>
          <p>Choose 2–5 to compare. Eligible models from your comparison get the first slots. {chosen.length === 5 && "Remove one to add another."}</p>
          <div className="task-picks">
            {chosen.map(id => {
              const name = records.find(m => m.id === id)!.name;
              return <button type="button" key={id} aria-label={`Remove ${name}`} onClick={() => remove(id)}>{name} ×</button>;
            })}
            {chosen.length > 0 && <button type="button" onClick={() => setPicked({key, ids: []})}>Clear picks</button>}
          </div>
          {chosen.length >= 2 && <Link className="primary-link-button" href={`/compare?models=${chosen.join(",")}#pair-heading`}>Compare {chosen.length} candidates</Link>}
        </>}
        {task === "decisions" && <Link href="/compare/gemini-decision-2-vs-nemotron-3-5-decision">Check hosted and local decision evidence</Link>}
      </div>
      <ul className="task-results">{results.filter(r => visible.has(r.model.id)).map(renderResult)}</ul>
      <details key={task}>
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
      <p><a href="https://platform.claude.com/docs/en/build-with-claude/batch-processing">Official prices, eligibility and expiry</a> · checked November 26, 2026. Tools, cache terms and other channels can change the bill.</p>
    </details>
  </section>;
}
