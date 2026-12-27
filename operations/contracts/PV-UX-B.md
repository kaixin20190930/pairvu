# PV-UX-B · 2026-12-27

{
  "contract": "operations/contracts/PV-UX-B.md",
  "baseline": "fec35e23d14b236de827abbfc9f4e4b4fe9810a1",
  "plan": "operations/ux-b-plan.json",
  "authorization": "Owner authorized UX B only, independent acceptance then push, deploy and verify. Keep URL, scheduled tasks and GSC unchanged.",
  "controller": {
    "model": "session inherited",
    "thinking": "inherited",
    "reason": "Isolate work and enforce exact SHA and guarded release",
    "upgradeCondition": "Reassess if repeated material identity, privacy or viewport failures remain unresolved"
  },
  "development": {
    "model": "session inherited",
    "thinking": "high",
    "reason": "Cross-page identity, history and responsive layout with fixed follow-up role",
    "upgradeCondition": "Reassess if repeated material identity, privacy or viewport failures remain unresolved"
  },
  "qa": {
    "model": "session inherited",
    "thinking": "high",
    "reason": "Independent viewport geometry and navigation counterexamples with fixed follow-up role",
    "upgradeCondition": "Reassess if repeated material identity, privacy or viewport failures remain unresolved"
  },
  "requiredEvidence": [
    "directory layout and mobile cards",
    "search and filter recovery",
    "persistent selection and detail handoff",
    "home and comparison entry points",
    "scope and release boundaries"
  ]
}

Isolated CLI .pairvu-control/uxb as in A. Controller owns PRD v1.12, Roadmap, records and release. One developer owns only directory, model detail selection, home and compare presentation, related CSS and affected existing checks. One separate reviewer owns acceptance on the exact candidate. No new URLs, model data or pricing changes, dependencies, storage of private fields, tracking, paid operations, Switch Check internals, database, T1, GSC or scheduled tasks. C and D deferred.

1. B01–02. Compact desktop and mobile result cards with status, context, price conditions, details and selection. Preserve exact identity, dated evidence and exceptions. Inspect desktop and 390 × 844 phone, first result visible, no page overflow or covered actions.
2. B03–04. Search public fields, suggestions, case and separator tolerance, gpt 6.3 and qwen 3.8 retain decimal boundaries. No arbitrary search persistence. Empty state, reset, advanced filters collapsed and usable.
3. B05–06. Sticky count, remove/clear, two to five selections across filters. Detail page addition joins public picks without losing directory state, selected order survives compare and return. Existing restricted/legacy and duplicate safeguards retained. No private inputs transferred.
4. B07–08. Home task action visible early on phone. Compare tools clearly separated. Preserve direct anchor destinations, selected parameters, noindex/canonical and published links.
5. Developer runs typecheck, existing verify-comparison-flow and diff check. Reuse PV-UX-A d653ca6 original review for unchanged tariff, matrix, baseline and SEO behavior and PV-T05 1486d7b for Switch Check internals, confirm untouched scope by diff. Independent rendered browser checks above in one bounded flow plus source review. No new test framework. 15 min prep, 30 min review checkpoints excluding build, network and approval. Temporary browser, public selections and read-only requests only. Controller can execute QA-authored browser checks for permission boundaries, reviewer evaluates originals. Close temporary browser/server. Preserve each QA JSON unchanged, failures return to developer, retest affected scope only.
6. Independent PASS before push, exact remote SHA and clean release worktree before guarded deploy, verify migrations. Reviewer checks live health, home, directory, Astra 6.3 profile, compare, parameter link and sitemap plus short mobile path. Record exact deployment and review, close unit.
