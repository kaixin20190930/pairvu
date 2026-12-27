# PV-E02 · 2026-12-27

{
  "contract": "operations/contracts/PV-E02.md",
  "baseline": "0b96719a9d487480e2b7e85d788e72f9ae6e3ac8",
  "plan": "operations/e02-plan.json",
  "authorization": "Owner approved exact 30 hosted channel review backfills, independent acceptance then push, publish and verify. Keep weights, T1, O6, GSC and schedules unchanged.",
  "controller": {
    "model": "session inherited",
    "thinking": "inherited",
    "reason": "Bind prior verification, release authorization and evidence",
    "upgradeCondition": "Pause if scope or release identity diverges"
  },
  "development": {
    "model": "session inherited",
    "thinking": "inherited (reused high)",
    "reason": "Bounded data update using existing role for consistent lifecycle and date scoping",
    "upgradeCondition": "Reassess only if a real data or eligibility conflict survives correction"
  },
  "qa": {
    "model": "session inherited",
    "thinking": "inherited (reused high)",
    "reason": "Independent effective channel, source and unchanged weight checks using original reviewer",
    "upgradeCondition": "Reassess on a material unexplained channel mismatch"
  },
  "requiredEvidence": [
    "30 hosted targets with dated sources",
    "8 pending and 2 historical limits preserved",
    "untouched weights and all other channels",
    "bounded data-only change and clean handoff"
  ]
}

Use isolated CLI .pairvu-control/e02 and the existing developer and independent reviewer. Preserve the active main controller slot. Controller owns PRD v1.15, Roadmap, control records, Git and release. Developer edits only lib/models/supplier-reviews.ts. The approved E02 table in docs/PAIRVU_MODEL_CONTENT_ROADMAP.md freezes 30 explicit hosted keys with prior due 2026-12-21. Use prior source checks, no new model calls or blanket refresh.

1. For the named keys only, set the review check to 2026-12-27. Retain all 20 verified channels with next review 2027-01-03. Retain all 8 pending for the next 2026-12-28 weekly check, the 2 historical IDs for routing review on 2026-12-31. These are review targets only. Preserve official links, channel boundaries, policy dates, expiry and actual rates. Keep pending restrictions and historical routing. No price, availability or task eligibility change.
2. Keep the 11 older weight entries and all other download records unchanged, along with the other 11 hosted records, Gemini cache notice, old field dates and original listed sources. No shared legacy date mutation. Reuse 2026-12-27 vendor verification, PV-UX-D 7ea3f7e operations/evidence/PV-UX-D/local-review-1.json for untouched flows after diff confirmation. Exclude new URLs, migrations, UI, task logic, weights, source registry changes, T1, schedules, GSC, customer data and payments.
3. Developer uses existing review-model-sources listing for 2026-12-27 and git diff check. Independent QA checks actual candidate SHA against baseline, the 30 named service keys, dates, source links, state counts, effective weights, remaining services and policy equality, changed paths and minimal type check. Use in-memory local comparisons only, no new framework or repeated broad runs. No accounts or fixtures. Remove own temporary assets. 15 minute preparation and 30 minute diagnosis checkpoints excluding external waits. Keep original CLI QA evidence, do not edit production code during review.
4. PASS on exact candidate required before push. Confirm remote main and clean isolated release, check migrations, guarded deploy. Same reviewer checks public health SHA/version, /compare review data including named pending and historical counterexamples and sitemap 83. At most four normal public GETs, no customer actions. Preserve smoke and review originals, report time and verification scope. Close only after proof and cleanup. No automatic expansion.
