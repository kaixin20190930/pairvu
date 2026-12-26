# PV-T05 · 2026-12-26

{
  "contract": "operations/contracts/PV-T05.md",
  "baseline": "5ef0b59c2987eee2f2bfd2ac80a4fcc00275ac28",
  "authorization": "User explicitly authorized isolated T0.5 development, QA and deployment only. T1–T3 design only.",
  "controller": {
    "model": "session inherited",
    "thinking": "inherited (follow-up roles fixed)",
    "reason": "Coordinate isolation and SHA-bound release",
    "upgradeCondition": "Reassess only if targeted rework leaves substantive unresolved cross-flow issues"
  },
  "development": {
    "model": "session inherited",
    "thinking": "inherited (follow-up roles fixed)",
    "reason": "Bounded UI, reuse existing decision model",
    "upgradeCondition": "Reassess only if targeted rework leaves substantive unresolved cross-flow issues"
  },
  "qa": {
    "model": "session inherited",
    "thinking": "inherited (follow-up roles fixed)",
    "reason": "Independent UI, privacy and cross-entry checks",
    "upgradeCondition": "Reassess only if targeted rework leaves substantive unresolved cross-flow issues"
  }
}

Developer owns scoped homepage, SiteHeader/navigation, compare page, relevant components/stylesheet, directly affected existing verification scripts only. Keep English site language and existing visual system. Controller owns coordination and evidence. Reviewer independently exercises the exact commit, no source changes. Isolated control .pairvu-control/t05, preserving legacy JRN slot. No pilot, catalog, schedule, data collection, DB, model calls, dependencies, new routes, T1–T3 implementation or changed decision/JSON semantics.

1. home and navigation — clear explore/compare/verify paths, direct local Switch Check link, existing nav links intact.
2. compare context and links — simplify path between picker, task, cost and results with current anchors and selected models intact. Unsupported tariffs clear. Static links, canonical, noindex behavior preserved.
3. report clarity and fictional boundaries — conclusion, known blockers and actionable next step before secondary information, distinguish missing evidence, flag fictional metrics at point of use, preserve per-case details and gates. Equal totals with candidate regression must still defer.
4. local import and anonymous export — use both existing fictional v1 files only. Exercise sample → own import → export, invalid or cleared input removes stale decision. No file contents or names transmitted, stored or added to sanitized report. Keep invited T0 instructions usable.
5. mobile keyboard and regression — 375px and desktop navigation, anchors, visible focus, no viewport overflow. Typecheck, affected existing verification, diff check. Reuse unchanged PV-FLOW static inventory evidence and OPS-INTAKE-20261226-B catalog evidence at 14c205d for untouched data only.

Developer returns exact SHA and steps. Reviewer records original CLI evidence in .pairvu-control/t05/local-review-original.json, retains failures, rechecks only affected scope. Synthetic browser profiles only, close test servers and clean temporary assets. Diagnostics checkpoints 15 min prep, 30 min review excluding build/network/approval. No new framework. Production only after local independent PASS, exact pushed origin/main and clean tree, migration check and guarded release. Independent HTTP smoke health, home, models, compare, known pair and pricing plus live sample check. Close after proof and cleanup.
