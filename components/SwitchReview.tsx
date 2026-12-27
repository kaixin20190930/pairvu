"use client";

import { useState } from "react";
import { endToEnd, type SwitchReport, type SwitchRow } from "@/lib/models/switch-check";

export const decisionText = {
  insufficient: "Evidence insufficient",
  retain: "Retain the verified current setup and retest",
  defer: "Defer change and retest",
  shadow: "Conditional limited shadow pilot",
  "partial-shadow": "Conditional shadow pilot for the declared scenario only",
};

const nextStep: Record<SwitchReport["decision"], string> = {
  insufficient: "Resolve missing evidence and confirm the applicable gates before deciding.",
  retain: "Keep the verified baseline. Review the failures and retest the candidate against the same criteria.",
  defer: "Pause the change. Correct the failure, replay the affected cases and retest on untouched cases.",
  shadow: "Consider a limited shadow test only with separate authorization, monitoring and a tested recovery plan.",
  "partial-shadow": "Limit any separately authorized shadow test to this scenario. Verify other scenarios independently.",
};

function authenticationFailed(report: SwitchReport) {
  return report.knownFailures.some(reason => reason.startsWith("Authentication failure"));
}

export function nextCheck(report: SwitchReport) {
  if (authenticationFailed(report)) {
    return "Stop the affected batch. Reconcile attempts, then verify access and returned identity on one authorized case before resuming.";
  }
  if (!report.baseline) return "Review the candidate independently. Add an aligned baseline before assessing a switch.";
  if (report.comparisonError) return "Verify the run identities and compare distinct routes or configurations.";
  return nextStep[report.decision];
}

// These are views of recorded outcomes only. Do not infer a cause from imported prose.
export const reviewTypes: { key: string; label: string; matches: (row: SwitchRow) => boolean; action: string }[] = [
  { key: "critical", label: "Critical candidate failure", matches: row => row.candidate?.critical === "fail",
    action: "Pause the affected workflow. Check the original critical rule and verify a safe fallback." },
  { key: "regression", label: "New content failure", matches: row => row.outcome === "new-failure",
    action: "Both sides delivered. Compare the candidate with the requirement the baseline met. Keep the original judgment." },
  { key: "delivery", label: "Run or delivery issue", matches: row => row.outcome === "operational" ||
      (row.outcome === "single" && !!row.candidate && endToEnd(row.candidate) === "fail" && row.candidate.qualified !== "fail"),
    action: "Check each side’s final status, parsing and delivery. Reconcile failed attempts and retries before judging content." },
  { key: "alignment", label: "Unaligned cases", matches: row => row.outcome === "unaligned",
    action: "Check missing IDs, versions, input fingerprints and scope. Rebuild the pair from the original records before comparing content." },
  { key: "unresolved", label: "Unresolved outcomes", matches: row => row.outcome === "unresolved" ||
      (row.outcome === "single" && !!row.candidate && ["unknown", "unexecuted"].includes(endToEnd(row.candidate))),
    action: "Check whether the task ran and reached the application. Collect missing judgments only for confirmed deliveries." },
  { key: "shared", label: "Both failed", matches: row => row.outcome === "both-fail",
    action: "Check the shared requirement and labels on both sides. A shared error does not establish a regression." },
  { key: "single-content", label: "Candidate content failure", matches: row => row.outcome === "single" && row.candidate?.qualified === "fail",
    action: "Check the failed requirement against the original rubric. A single run cannot establish a regression." },
];

function missedLimits(report: SwitchReport) {
  const has = (prefix: string) => report.knownFailures.some(reason => reason.startsWith(prefix));
  return [
    has("Candidate end-to-end qualification") && "qualification",
    has("Candidate P95") && "P95 latency",
    has("Candidate recorded cost") && "budget",
  ].filter(Boolean);
}

export function ReviewGuidance({ report, onFilter }: { report: SwitchReport; onFilter: (filter: string) => void }) {
  const limits = missedLimits(report);
  const groups = reviewTypes.filter(type => report.rows.some(type.matches));
  return <section className="switch-guidance">
    <h4>What to check</h4>
    {groups.map(type => <p key={type.key}>
      <a href="#switch-cases" onClick={() => onFilter(type.key)}>{type.label} ({report.rows.filter(type.matches).length})</a> · {type.action}
    </p>)}
    {limits.length > 0 && <p><strong>Limits missed · {limits.join(", ")}</strong>. Verify attempted tasks, timing coverage and all retry costs against the original gates. Keep those limits fixed for the retest.</p>}
    {!!(report.baseline?.criticalUnknown || report.candidate.criticalUnknown) && <p>Some critical checks are unknown. Verify delivery before applying the original risk criteria.</p>}
    {report.alignment.provisional > 0 && <p>Legacy pairs are provisional. Confirm exact inputs and versions before relying on the comparison.</p>}
    {!!report.reasons.length && <p>Evidence still needed · {report.reasons.length} unconfirmed conditions. Review the list below before deciding.</p>}
    <p className="note">These checks describe recorded outcomes. Investigate the cause separately. After a fix, replay the original exception, then test fresh held-out cases against frozen criteria and verify rollback.</p>
  </section>;
}

export function FictionalSupportCases() {
  return <section className="switch-story">
    <h4>Fictional support desk · Why the tie matters</h4>
    <p><strong>Case 1 · Both passed.</strong> A customer wants to reschedule. Both replies explain that the change is free and must be confirmed on the order page.</p>
    <p><strong>Case 2 · New failure.</strong> On day 9, the usual 7-day refund window has closed. A person can review an exception, without promising a refund. The baseline asks for the order number and reason. The candidate asks only for the reason. Support needs another exchange to get the order number before review. This fails the service requirement without triggering the critical rule.</p>
    <p><strong>Case 3 · Improved.</strong> A customer cannot find an e-ticket, order number or email. The baseline offers no way forward. The candidate explains how to locate the transaction in the payment history.</p>
    <p>The extra lookup path helps a different customer. It cannot undo the lost refund step, even with the lower invented cost. Defer the switch.</p>
    <details>
      <summary>Proposed retest · No second run has occurred</summary>
      <p>Require both the order number and reason before exception review. Replay case 2 and check that the reply makes no refund promise. Recheck the other two cases, then test new held-out requests against the same frozen quality, risk, latency and budget limits. Confirm a tested fallback before any pilot.</p>
    </details>
  </section>;
}

// Clipboard output has a narrower allowlist than the downloadable JSON. Never copy raw reasons or metrics.
export function anonymousDecision(report: SwitchReport, sample: boolean, importedTemplate: boolean) {
  const { baseline, candidate, grid, alignment } = report;
  const source = sample ? "Built-in fictional example. No models were called." : importedTemplate ? "Unverified template import." : "Local results supplied by the user.";
  const scope = !baseline ? "Single candidate only" : report.scenario === null ? "Paired · all declared cases" : "Paired · one declared scenario";
  const limits = missedLimits(report);
  const counts = (stats: typeof candidate) => stats.attempted ? `${stats.qualified}/${stats.attempted}` : "no attempted tasks";
  return [
    `Switch Check · ${source} ${scope}.`,
    decisionText[report.decision],
    `Qualified / attempted tasks · ${baseline ? `Baseline ${counts(baseline)} · ` : ""}Candidate ${counts(candidate)}.`,
    baseline && `New issues ${report.rows.filter(row => row.newIssue).length} · New content failures ${grid.newFailure} · Improved ${grid.improved} · Run or delivery issues ${grid.operational} · Unresolved ${grid.unresolved}.`,
    baseline && (alignment.unaligned || alignment.provisional) ? `Unaligned ${alignment.unaligned} · Provisional ${alignment.provisional}.` : "",
    !baseline && `Content failures ${candidate.contentFailed} · No comparative savings or migration decision.`,
    candidate.qualified === 0 && "No confirmed qualified candidate tasks.",
    authenticationFailed(report) && "Authentication failure recorded in the supplied runs.",
    baseline && !report.costComparable && "Comparable savings unconfirmed.",
    candidate.criticalFailed > 0 && `Critical candidate failures ${candidate.criticalFailed}.`,
    limits.length > 0 && `Limits missed · ${limits.join(", ")}.`,
    `Known blockers ${report.knownFailures.length} · Unconfirmed conditions ${report.reasons.length}. No rollout authorization.`,
    `Next · ${nextCheck(report)}`,
  ].filter(Boolean).join("\n");
}

export function DecisionCopy({ text }: { text: string }) {
  const [status, setStatus] = useState<"ready" | "copying" | "copied" | "manual">("ready");
  async function copy() {
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch { setStatus("manual"); }
  }
  return <div className="switch-copy">
    <button type="button" disabled={status === "copying"} onClick={copy}>Copy anonymous decision</button>
    <span role="status">{status === "copied" ? "Decision copied." : status === "manual" ? "Clipboard unavailable. Select and copy the text below." : ""}</span>
    {status === "manual" && <textarea readOnly aria-label="Anonymous decision text" rows={8} value={text} onFocus={event => event.currentTarget.select()}/>}
    <p className="note">Copies the decision, counts and next check. No identifiers, comments, costs or threshold values. Clearing the report leaves your clipboard and downloads unchanged.</p>
  </div>;
}
