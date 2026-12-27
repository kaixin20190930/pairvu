# OPS-O6-FIX · 2026-12-27

{
  "contract": "operations/contracts/OPS-O6-FIX.md",
  "baseline": "e8cb82200fe01fdd06c6cd5e57a8a7da8096d923",
  "plan": "operations/o6-fix-plan.json",
  "authorization": "O6 bounded reliability fix, local independent acceptance and push. Preserve live pilot, its metrics, schedules and GSC. No deployment, rollout or new jobs.",
  "controller": {
    "model": "session inherited",
    "thinking": "inherited",
    "reason": "Preserve active trial and isolate publication",
    "upgradeCondition": "Escalate only if safe isolation or provenance cannot be established"
  },
  "development": {
    "model": "session inherited",
    "thinking": "reused high",
    "reason": "One developer for concurrent scheduling and scoped redirect boundaries",
    "upgradeCondition": "Reassess unresolved state integrity defect"
  },
  "qa": {
    "model": "session inherited",
    "thinking": "reused high",
    "reason": "Independent timing and cross-source counterexamples",
    "upgradeCondition": "Escalate reproducible unresolved policy or concurrency failure"
  },
  "requiredEvidence": [
    "tick gap diagnosis and original counts",
    "legal cadence retry and bounds",
    "two source-specific redirect outcomes",
    "frozen pilot isolation and cleanup"
  ]
}

One controller, existing developer and independent QA. Isolated local_only release branch on the historical product base 60d5534 with the exact existing scripts from the operational branch. Private historical evidence and state are excluded. The initial pilot remains pinned to e070080 and runtime 3efe970 in its original environment. Never change its immutable manifest, candidate validation, records, wake settings or credential boundaries. The replacement code applies to a separately approved future run only. No production service or data changes. Existing collector is the only permitted live writer.

Developer scope: existing scripts/model-operations.ts and scripts/model-operations/{pilot,pilot-metrics,discovery-read}.ts as needed, and affected existing offline fixture only. Controller owns documentation and registry, commits and pushes. No dependencies, separate scheduler, long-held write locks, live writes, actual network by developer or QA, customer data or new framework.

1. Surface missed wake coverage from actual elapsed windows and future legal retry time on the same reports. Count a missing execution window separately from a blocked attempt, minimum gap deferral and a later recovery. Original schedule, denominator 182, success semantics, polling guard and stop remain intact. No false success or reset.
2. Prevent discarding a whole six-hour opportunity when an early trigger is close to the legal interval. Bound any pre-wait to 30 minutes per invocation, outside locks and only if no immediately eligible work, within the same still-open window and before the next report/end. Never wait through an impossible slot. Preserve 24h/168h minimum, Retry-After, budget and retry spacing. Recheck under the original lock after waiting. No duplicate tick. If no permissible wait, give actionable next time or reason. Do not change the frozen runner or automatically restart the trial.
3. For the exact Google Decision document only, on a same-origin same-path query redirect, never visit or log the query. A bounded retry of the original registered anonymous resource within existing limits may recover. Other redirects stay rejected. For the exact Qwen Preview permanent transfer to the already separately registered Qwen4-Max official document, identify a moved page and link to that separate observation, stop pointless retries on this occurrence. Never follow, credit the alias, or duplicate the destination read. No general redirect relaxation. Keep historical failures unchanged.
4. Only incremental offline checks, synthetic clocks/transport in current fixtures or memory. Preserve unchanged O6 evidence from e070080 for original daily metrics, locking and stop after diff confirmation. No application builds or repeated integration runs. No new sample records. 15 minute setup and 30 minute diagnosis checkpoints excluding approvals. Remove temporary fixtures. Developer returns changed files and observations. Controller pins exact SHA, independent QA checks actual difference and counterexamples, stores original evidence. Close by CLI only on PASS, push and fetch-verify. No automatic next phase.

Independent QA on 5068c06 found one timing failure. A simulated five-second response with Retry-After 7200 could retry five seconds early. The bounded rework allows only the calculation of retryNotBefore in the existing fact failure handler (scripts/model-operations/fact-state.ts) to take the failure receipt time as its origin. Preserve original observation timestamps and all existing coverage. Reuse the three passing checks and unaffected timing cases. Recheck only this counterexample through the same independent reviewer, one local type check and diff review. Preserve both original records.
