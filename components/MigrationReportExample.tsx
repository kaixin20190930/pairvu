import Link from "next/link";
import type { ReactNode } from "react";
import { checkedPairing, documentFeedbackReport, lunaReportRates, lunaReportSubtotal, reportUnitCosts } from "@/lib/models/migration-report";

const report = documentFeedbackReport;
const { runs, tasks } = report;
const unknown = "Not separately reported";
const count = (n: number | null, total = tasks) => n === null ? unknown : `${n}/${total}`;
const tokens = (n: number | null) => n === null ? unknown : n.toLocaleString("en-US");
const cost = (value: number | null, places: number) => value === null ? "Unavailable" : `$${value.toFixed(places)}`;
const seconds = (value: number) => `${value.toFixed(3)} s`;

function ReportTable({ label, headers, rows }: { label: string; headers: string[]; rows: ReactNode[][] }) {
  return <div className="table-wrap" role="region" tabIndex={0} aria-label={label}>
    <table className="model-table report-table">
      <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody>{rows.map(([heading, ...cells], i) => <tr key={i}><th scope="row">{heading}</th>{cells.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
function ConfigurationTable({ label, rows }: { label: string; rows: [string, (run: typeof runs[number], index: number) => ReactNode][] }) {
  return <ReportTable label={label} headers={["Metric", ...runs.map(run => run.label)]} rows={rows.map(([heading, render]) => [heading, ...runs.map(render)])}/>;
}

export function MigrationReportExample() {
  const costs = runs.map(run => reportUnitCosts(run.estimatedCost, run.requests, run.originalTasks, run.qualified));
  return <section id="migration-report" tabIndex={-1} className="migration-report" aria-labelledby="migration-report-heading">
    <p className="eyebrow">Public example · anonymized aggregate · {report.date}</p>
    <h2 id="migration-report-heading">Migration decision report: document feedback</h2>
    <div className="report-decision">
      <h3>Retain the current setup, calibrate, then retest</h3>
      <p>Keep GPT-4o mini as the evaluation reference and Luna default as a candidate. The evidence supports further testing. Full migration and blanket effort reduction remain deferred.</p>
      <dl className="report-key-facts">
        <div><dt>Preset qualification</dt><dd>8/12 → 9/12</dd><small>4o mini → Luna default</small></div>
        <div><dt>Shared failures</dt><dd>3/12</dd><small>Partially on-topic documents</small></div>
        <div><dt>New critical failure</dt><dd>1 per lower effort</dd><small>Default → low or none</small></div>
      </dl>
      <ul>
        <li>The two lower effort settings lose the only repaired case. None also produces a conclusion contradicted by its own quoted evidence.</li>
        <li>Luna default had higher estimated token cost and longer observed request times in this small batch. Production speed and quality effects remain unknown.</li>
        <li>Baseline production identity, candidate fixed snapshot, full operating cost and fallback availability are unverified.</li>
      </ul>
    </div>
    <p>This read-only example uses retained anonymized results from an offline validation of 12 fictional documents with context enabled. The site has not rerun or independently reviewed the original samples. Current deployment and account access remain unverified. Any cutover needs separate authorization.</p>
    <nav className="report-links" aria-label="Decision tools"><a href="#tasks">Find a replacement</a><a href="#workload-cost">Estimate monthly text cost</a><Link href="/llm-pricing">Published API prices</Link><a href="#switch-check">Compare your local results</a></nav>

    <h3>1. What was compared</h3>
    <p>The same scoring implementation, document set and context were used. Requests matched after excluding only the model and, for the configuration runs, the reasoning-effort field. Responses API, strict JSON, a 45-second limit and <code>store=false</code> were used. Each configuration ran once per item at different times without randomized order.</p>
    <ConfigurationTable label="Requested and returned model identities" rows={[
      ["Requested model", run => <code>{run.requested}</code>],
      ["Returned model", run => <code>{run.returned}</code>],
      ["Reasoning effort", run => run.effort],
    ]}/>
    <p>GPT-4o mini returned a dated identifier. Luna returned <code>gpt-6-luna</code> across all three settings; no fixed dated snapshot was confirmed. The default request omitted effort and its response echo was not recorded. Medium is a reference inferred from the <a href={report.pricingSource}>provider documentation</a>, while low and none were echoed as requested.</p>
    <div className="report-note">
      <h4>Earlier run stopped at authentication</h4>
      <p>The first batch on {report.date} received HTTP 401 on both models (expired test credential). Per side, {report.historicalAuth.attemptsPerSide} request was attempted, {report.historicalAuth.failedPerSide} failed authentication, and {report.historicalAuth.unexecutedPerSide} remained unexecuted. Valid pairs: {report.historicalAuth.pairs}/{tasks}. Its quality, latency, usage and cost are unavailable. It is separate from the completed batches below and excluded from their quality denominators. Production credential status is unknown.</p>
    </div>

    <h3>2. Delivery and qualification</h3>
    <p>The original preset checks include request and application validity, topic-label agreement, exact location of displayed quotations and the programmatic word count. Parsing, application checks and business qualification are separate layers. The retained summary leaves the standalone application-valid aggregate unknown.</p>
    <ConfigurationTable label="Request, application and task qualification" rows={[
      ["Original tasks attempted", run => run.originalTasks],
      ["HTTP requests attempted", run => run.requests],
      ["HTTP 200", run => count(run.httpSuccess, run.requests)],
      ["Parseable results", run => count(run.parsed, run.requests)],
      ["HTTP failures / unexecuted / retries", run => `${run.httpFailures} / ${run.unexecuted} / ${run.retries}`],
      ["Application-valid results (standalone)", run => count(run.applicationValid)],
      ["Passed original preset criteria", run => <strong>{count(run.qualified)}</strong>],
    ]}/>
    <p>The completed model comparison produced 24 HTTP 200 responses. The two additional effort settings produced another 24, all parseable. The preset denominator for each configuration remains 12.</p>
    <ReportTable label="Paired outcomes across the same original tasks" headers={["Pair", "Preset pass A → B", "Both pass", "Improved", "New failure", "Both fail", "Decision"]} rows={report.pairings.map(pair => {
      const checked = checkedPairing(pair.counts);
      if (!checked || checked.pairs !== tasks || checked.beforePass !== runs[pair.from].qualified || checked.afterPass !== runs[pair.to].qualified) {
        return [`${runs[pair.from].label} → ${runs[pair.to].label}`, "Unavailable: inconsistent pairing", "—", "—", "—", "—", "Retest required"];
      }
      return [`${runs[pair.from].label} → ${runs[pair.to].label}`, `${checked.beforePass}/${checked.pairs} → ${checked.afterPass}/${checked.pairs}`, checked.bothPass, checked.improved, checked.newFailure, checked.bothFail, pair.decision];
    })}/>
    <ul>
      <li><strong>One repaired case:</strong> a long first draft was labeled fully on-topic by GPT-4o mini. Luna default matched the human label of partially on-topic. Both lower effort settings returned the original wrong label, with explanations still acknowledging a required element was missing.</li>
      <li><strong>Three common failures:</strong> the human label was partially on-topic; GPT-4o mini and Luna default labeled the documents off-topic. These failures remained shared in both lower-effort comparisons. Review the rubric's core-action boundary and the prompts before retesting. Keep the original result and version any revised labels.</li>
      <li><strong>Additional semantic diagnostic:</strong> none quoted a passage establishing a participant's presence, then concluded that participant was absent. Exact citation matching and semantic support require separate checks.</li>
    </ul>
    <ConfigurationTable label="Citation, structure and diagnostic counts" rows={[
      ["Verbatim quotations before filtering", run => `${run.rawCitations[0]}/${run.rawCitations[1]}`],
      ["Verbatim quotations after app filtering", run => `${run.filteredCitations[0]}/${run.filteredCitations[1]}`],
      ["Required delivery count (3 priorities, 5–12 line comments)", run => count(run.deliveryCount)],
      ["Partially on-topic label matches", run => count(run.partialTopicMatches, 4)],
      ["Raw score differs from application recomputation", run => count(run.scoreMismatches)],
    ]}/>
    <p>Citation denominators count quotes, while delivery and score denominators count documents. The delivery-count and semantic diagnostics were added separately and never change the original qualification counts. Across Luna settings, the six on-topic and two off-topic labels matched in all eight cases. Freeze scoring and filtering versions; assess shifts in scores and scoring severity independently of task ability. Overall semantic correctness remains unmeasured.</p>

    <h3>3. Request duration and estimated API cost</h3>
    <ConfigurationTable label="Observed duration and estimated API costs" rows={[
      ["P50 (nearest rank)", run => seconds(run.p50)],
      ["P95 (nearest rank)", run => seconds(run.p95)],
      ["Estimated API cost · all 12 recorded attempts", run => cost(run.estimatedCost, 7)],
      ["Estimated API cost / request", (_, index) => cost(costs[index].perRequest, 10)],
      ["Estimated API cost / 1,000 requests", (_, index) => cost(costs[index].perThousandRequests, 6)],
      ["Estimated API cost / 1,000 original attempted tasks", (_, index) => cost(costs[index].perThousandTasks, 6)],
      ["Estimated API cost / 1,000 preset-qualified tasks", (_, index) => <strong>{cost(costs[index].perThousandQualified, 6)}</strong>],
    ]}/>
    <p>Duration is the client-observed request time including the local proxy and network. With 12 observations, nearest-rank P50 is observation 6 and P95 is observation 12 (the maximum). Production tail latency and end-to-end user wait remain unknown with this non-randomized, single-run timing.</p>
    <p>Costs are USD estimates based on recorded usage and the OpenAI Standard short-context rates used in the original {report.date} validation. Actual invoices remain unavailable. All recorded attempts contribute to each completed batch subtotal, including failed attempts or retries if present; these batches had none. Per 1,000 requests and per 1,000 original tasks coincide here because there was one request per document. Per 1,000 preset-qualified tasks divides the same cost by 8 or 9. A zero qualification denominator leaves cost per qualified task unavailable.</p>
    <ConfigurationTable label="Token usage for the recorded configurations" rows={[
      ["Ordinary input tokens", run => tokens(run.usage?.ordinaryInput ?? null)],
      ["Cache writes · 30-minute retention", run => tokens(run.usage?.cacheWrite30m ?? null)],
      ["Cache reads", run => tokens(run.usage?.cacheRead ?? null)],
      ["Total input tokens", run => tokens(run.usage?.totalInput ?? null)],
      ["Billed output tokens", run => tokens(run.usage?.output ?? null)],
      ["Reasoning tokens (included in output)", run => tokens(run.usage?.reasoning ?? null)],
      ["Subtotal recomputed from listed token categories", run => cost(run.usage ? lunaReportSubtotal(run.usage) : null, 7)],
    ]}/>
    <p>The retained Luna rates were ${lunaReportRates.ordinaryInput.toFixed(2)} per million ordinary input tokens, ${lunaReportRates.cacheWrite30m.toFixed(3)} per million 30-minute cache writes and ${lunaReportRates.output.toFixed(2)} per million output tokens. <a href={report.pricingSource}>Model pricing and parameter documentation</a>. Cache reads were zero. Charge ordinary input and writes separately; reasoning is already included in billed output. The original GPT-4o mini total is retained, but its detailed token breakdown and rate assumptions were not provided.</p>
    <p><strong>Full delivery cost, net savings and payback: unavailable.</strong> Actual billing, engineering, human review, migration, fallback and other operating costs are unknown. Production ROI and cost per final accepted business deliverable require independent operational evidence.</p>
    <div className="report-note">
      <h4>Post-hoc routing hypothesis</h4>
      <p>Recombining already observed results by a document category known before the request ({report.postHoc.defaultTasks} with default and {report.postHoc.lowTasks} with low) yielded {count(report.postHoc.qualified)}, {report.postHoc.rawCitations.join("/")} verbatim quotes before filtering and {count(report.postHoc.deliveryCount)} meeting delivery count. The estimated subtotal was {cost(report.postHoc.cost, 7)}, with P50 {seconds(report.postHoc.p50)} and P95 {seconds(report.postHoc.p95)}. This was assembled after the results were seen. This hypothesis requires independent held-out testing before any rollout decision.</p>
    </div>

    <h3>4. What would change the decision</h3>
    <ol className="report-next">
      <li><strong>Calibrate before rerunning.</strong> Review the three common label failures and the long-draft regression. Freeze the original results, revised label version, scoring and filtering rules. Have reviewers check conclusions against evidence, including missing required content, with labels blinded where possible.</li>
      <li><strong>Confirm the identities and gate the run.</strong> Verify the actual current request route, resolved model, credentials, permissions and frozen configuration. Preflight one authorized case for authentication and response version/effort; stop on HTTP 401. Record unavailable and unexecuted cases apart from quality.</li>
      <li><strong>Use a new held-out set and shadow evaluation first.</strong> Cover long drafts, ambiguous partial-topic cases and complex multi-question reviews. Compare the same cases without allowing the candidate to affect user-facing output. Before testing, set acceptable critical-error, minimum qualified-result, latency and budget thresholds. Only a separate, authorized pilot can follow a passing review.</li>
      <li><strong>Prepare recovery before any pilot.</strong> Save the verified original route, exact configuration and restore procedure. Exercise a fallback or manual takeover, prevent duplicate actions or billing, and agree who can stop the pilot. At a critical regression, qualification shortfall, delay or budget breach, stop affected traffic and restore the tested original configuration if available. If no verified fallback is available, pause the affected workflow and reconcile incomplete, duplicate or billed work before resuming.</li>
    </ol>
    <p className="note">This sample is read-only. Personal data import, migration execution and billing actions require separate authorized workflows. Published prices and retained evidence can guide a test plan. Verify operational recovery and release authorization before a pilot.</p>
  </section>;
}
