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
  const sources = [m.spec, m.policy, ...(local ? (m.weights ? [m.weights] : []) : [m.priceSource])];
  const unique = [...new Map(sources.map(s => [s.url + s.accessed, s])).values()];
  return <div className="task-evidence">
    <p>{m.status} · {m.context.toLocaleString("en-US")} {m.kind === "Decision" ? "input tokens" : "tokens"} · {m.open ? "Downloadable weights" : "Closed weights"}</p>
    {!local && !m.historical && <p>{m.service} · {m.region} · {m.mode} · {m.price === undefined ? "Input rate unknown" : `${m.currency} ${m.price} per 1M input tokens`}
      {m.kind === "Decision" && " · Generated text output N/A"}{m.tariff && <> · <Link href={m.tariff}>See peak rates</Link></>}</p>}
    <details><summary>Sources and access</summary>
      {m.access && <p>{m.access}</p>}
      {unique.map(source => <p key={source.url + source.accessed}><a href={source.url}>{source.label}</a> · checked {source.accessed}</p>)}
    </details>
  </div>;
}

export function TaskChoices({ records, selected }: { records: TaskRecord[]; selected: string[] }) {
  const [task, setTask] = useState<Task>("coding");
  const [current, setCurrent] = useState("");
  const [windowText, setWindowText] = useState("");
  const [cap, setCap] = useState("");
  const [weights, setWeights] = useState(false);
  const local = task === "private";
  const minimum = Number(windowText);
  const ceiling = local || cap === "" ? null : Number(cap);
  const error = !/^\d*$/.test(windowText) || !Number.isSafeInteger(minimum)
    ? "Enter the minimum window as a whole number of tokens."
    : ceiling !== null && (!/^(?:\d+\.?\d*|\.\d+)$/.test(cap) || !Number.isFinite(ceiling))
      ? "Enter a nonnegative input rate in USD." : null;
  const { results, eligible } = assessTask(records, task, { current, minimum, ceiling, weights }, selected);

  return <section id="tasks" className="task-choices" aria-labelledby="task-heading">
    <h2 id="task-heading">Start with your task</h2>
    <p>Screen a curated shortlist{selected.length > 0 && " and the models in your comparison"}. The first eligible alternative follows editorial order. Confirm account access and measure quality on your own cases before switching.</p>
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
      <button type="button" onClick={() => {setCurrent("");setWindowText("");setCap("");setWeights(false);}}>Reset constraints</button>
    </div>
    <p className="note">{local
      ? "Local generation requires weights. The API price cap is inactive. Download access does not establish commercial permission, hardware compatibility or private operating cost."
      : "The cap checks only the first listed USD input tier, excluding output, tools, peak or longer-input surcharges. It cannot predict your total bill."} The window is a published limit, not a guarantee of usable input.</p>
    {error ? <p role="alert">{error}</p> : <section data-decision-task={task}>
      <div className="task-next">
        <strong>Next check</strong> · {tasks[task].check}
        <p role="status">{eligible.length === 0 ? "No match for evaluation under these constraints. Review the reasons below or adjust a limit."
          : eligible.length === 1 ? "One candidate for evaluation. Check its evidence before proceeding." : `${eligible.length} candidates for evaluation.`}</p>
        {eligible.length >= 2 && eligible.length <= 5 && <Link className="primary-link-button" href={`/compare?models=${eligible.join(",")}#pair-heading`}>Compare {eligible.length} candidates</Link>}
        {task === "decisions" && <Link href="/compare/gemini-decision-2-vs-nemotron-3-5-decision">Check hosted and local decision evidence</Link>}
      </div>
      <ul className="task-results">
        {results.map(({model, outcome, reason}) => <li key={model.id}>
          <div><strong>{outcome}</strong>{model.id === current && " · Current model"}{selected.includes(model.id) && " · In comparison"}
            <h3><Link href={`/models/${model.id}`}>{model.name}</Link></h3><p>{reason}</p></div>
          <Evidence model={model} local={local}/>
        </li>)}
      </ul>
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
