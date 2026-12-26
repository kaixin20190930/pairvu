import type { CatalogEntry } from "./identity";
import { durationPriceText, intakeTaskGuidance } from "./december-intake";
import { priorityTaskGuidance } from "./december-priority-intake";
import { flashTaskGuidance, searchSources } from "./december-flash-intake";
import { claudeTaskGuidance, opusMigration, opusRetention } from "./claude-ada";
const pendingTaskGuidance = { ...claudeTaskGuidance, ...flashTaskGuidance, ...intakeTaskGuidance, ...priorityTaskGuidance };

// Serialize only the facts used by the local selector. The catalog stays on the server.
export function taskRecord(m: CatalogEntry) {
  const quote = m.pricing[0];
  return {
    id: m.id, name: m.name, kind: m.task, context: m.contextTokens, open: m.openWeights,
    ...(m.restrictedAccess ? { restrictedAccess: true as const } : {}),
    ...(m.nominalContext ? { nominalContext: m.nominalContext } : {}),
    status: m.status, historical: m.historical, access: m.availabilityStatus,
    family: m.family.id, snapshot: m.version.snapshot, release: m.releaseDate,
    channel: quote.channel, forwarding: m.forwarding, output: quote.outputPerMillion, priceNote: "cacheWrite5mPerMillion" in quote ? `USD ${quote.cachedInputPerMillion?.toFixed(2)} cache read, ${quote.cacheWrite5mPerMillion} five-minute write, ${quote.cacheWrite1hPerMillion} one-hour write per 1M tokens. ${quote.note}` : quote.note,
    route: m.route ? m.routeChannel + "/" + m.route : null,
    sources: m.developer.id === "deepseek" ? [...m.sources, ...Object.values(searchSources)] : m.sources, policy: m.statusSource, reviews: m.reviews,
    startsOn: quote.startsOn, endsBefore: quote.endsBefore,
    price: m.inputQuote, currency: quote.currency, mode: quote.mode, region: quote.region,
    durationPrice: quote.durationRates ? durationPriceText(quote.durationRates) : undefined,
    service: quote.provider, priceSource: quote.source, tariff: quote.detailsHref,
  };
}
export type TaskRecord = ReturnType<typeof taskRecord>;

export const tasks = {
  coding: {
    gap: "Verify repository editing and test execution with your tools.",
    title: "Coding",
    check: "Replay a representative bug fix in the same repository. Check the patch, failing tests and tool permissions.",
    options: {
      "claude-opus-5-5": "For longer coding jobs with text and screenshots, check its agent workflow against your repository.",
      "gemini-4-carbon": "Google positions Carbon for multi-step debugging. Track thinking tokens during repeated tool calls.",
      "amazon-ergo": "For text-only patches, check the Bedrock region or the requirements for running the weights.",
      "gpt-6-2-astra": "Check the OpenAI tool interface and long-input tariff before using large repository prompts.",
      "gpt-6-3-astra": "For code changes involving screenshots, test its text and image inputs against a fixed patch budget.",
      "claude-sonnet-5-5": "For routine code edits, check the Claude API tool loop on a small pull request.",
      "glm-5": "For agentic coding with text prompts, compare Z.ai API runs against your test suite.",
      "gemini-4-neon": "Try visual debugging with screenshots on the paid tier. Include thinking tokens in the cost.",
      "gpt-6-astra": "For a prior Astra coding workflow, replay code and image prompts at the original reasoning setting.",
      "fable-5-2": "For code review, check whether adaptive thinking justifies the extra billed tokens on your patches.",
      "deepseek-v4-1-flash": "For tool-assisted fixes, pass test output back to the agent and track retries at peak rates.",
      "mai-code-2-flash": "For short code edits, separate Copilot credit billing from a Foundry integration.",
      "muse-wonder": "For software engineering, check whether the task needs the separate Wonder Full model.",
    },
  },
  context: {
    gap: "Confirm the usable document input limit with room for output.",
    title: "Long documents",
    check: "Place evidence near the beginning, middle and end. Check citations and reserve space for reasoning and output.",
    options: {
      "gemini-4-carbon": "Native PDF and audio input can reduce conversion work. Input, thinking and output share the window.",
      "fable-5-2": "For text and images, test whether the output allowance covers your report.",
      "gpt-6-2-sol": "For text or image extraction, check the request-wide premium for long inputs.",
      "gpt-6-2-astra": "Check the separate input ceiling before loading a large document into an OpenAI workflow.",
      "gpt-6-3-astra": "For mixed audio, images and text, allow room for the separate output limit and longer-input pricing.",
      "gemini-4-neon": "For PDF or video source material, check citations and the paid tier’s thinking charges.",
      "claude-opus-5-5": "Try multi-file review with text and images. Measure citation accuracy across the window.",
      "claude-sonnet-5-5": "For extended text reports with figures, measure omissions from the middle of the source.",
      "claude-haiku-5-5": "For document classification, compare costs on both sides of the prompt-length threshold.",
      "gpt-5-2": "Use Standard for documents that fit this smaller GPT window. Leave room for the generated report.",
      "gpt-6-astra": "For historical Astra document pipelines, measure the full-request billing increase on long inputs.",
      "gpt-6-1-terra": "For screen captures mixed with long text, test whether evidence stays associated with the right image.",
      "gpt-6-luna": "For repeated text and image reviews, account for long-input costs on each request.",
      "deepseek-v4-1-flash": "For documents with figures, test visual references and allow for peak-hour billing.",
      "amazon-ergo": "For text-only documents, account for fixed reasoning and cross-region processing.",
      "glm-5": "For text reports, budget for the answer inside the published Z.ai window.",
      "qwen3-8-27b": "For video and text, verify the hosted input allowance separately from native context.",
      "qwen3-8-2-4t-a95b": "For long text with reasoning, check the Beijing tier and leave room for thinking.",
      "qwen3-5-397b-a17b": "For text with figures, distinguish the native window from Beijing’s highest input billing tier.",
      "gemini-3-1-pro-preview": "For PDF or audio sources, check the prompt-length price tier and leave space for thinking.",
    },
  },
  extraction: {
    gap: "Verify the required input format and strict field extraction.",
    title: "Data extraction",
    check: "Compare extracted values with labeled records, including missing fields and ambiguous units. Inspect the quoted evidence.",
    options: {
      "deepseek-v4-1-flash": "For images and JSON output, verify the extracted fields and check the peak rate for your schedule. Standalone DeepSeek Search supports text-to-image and image-to-image retrieval at USD 0.75 per 1,000 successful requests, separate from inference.",
      "gemini-4-carbon": "Use native PDF input to check whether table values remain tied to the correct rows.",
      "claude-haiku-5-5": "Check the input-length tier for high-volume extraction and classification.",
      "gpt-6-luna": "For repeated text and image extraction, check the interface restrictions on function calls.",
      "gpt-6-1-terra": "For screenshots, check that extracted values stay attached to their visual labels.",
      "gemini-4-neon": "For PDF tables or video frames, verify each figure against its source page or timestamp.",
      "gpt-6-2-sol": "For recurring text and image fields, compare errors before and after the long-input threshold.",
      "gpt-6-3-astra": "For fields spread across audio and images, check each extracted value against both inputs.",
      "qwen3-8-27b": "Try visual extraction with the Beijing hosted tier. Check units and row boundaries.",
      "qwen3-5-397b-a17b": "For document images, record thinking usage alongside extraction accuracy at each input tier.",
    },
  },
  agents: {
    gap: "Confirm tool-call support and retry behavior on the intended endpoint.",
    title: "Agent workflows",
    check: "Replay a multi-step task with the same permissions and tool budget. Count failed actions, retries and billed tokens.",
    options: {
      "deepseek-v4-1-flash": "Tool calls and image input support a trial with visual feedback. Check the API version behind old IDs. Standalone DeepSeek Search costs USD 0.75 per 1,000 successful text or image search requests, separate from inference and built-in tools.",
      "claude-opus-5-5": "Evaluate long-running coding tasks that need several tool calls and review steps.",
      "amazon-ergo": "Consider text-only agents where fixed reasoning and cross-region inference are acceptable.",
      "gemini-4-carbon": "For multi-step debugging, monitor the shared budget for input, thinking and output.",
      "fable-5-2": "For text and image workflows, check how always-on adaptive thinking affects latency and billed usage.",
      "gpt-6-1-terra": "For screen-driven agents, test tool calls through Responses with reversible actions.",
      "gpt-6-2-sol": "For frequent tool calls, check tool charges and validate each intermediate result.",
      "claude-sonnet-5-5": "For everyday coding agents, review changes at each step and limit retries.",
      "glm-5": "For long-running text agents, compare completion and recovery from failed tool calls.",
      "gpt-6-luna": "For focused agent steps, check the reasoning setting required for Chat Completions functions.",
      "gpt-6-2-astra": "For repository agents, test the tool loop with a supported reasoning setting.",
      "gpt-5-2": "For existing agent prompts, use Standard and verify EU tier restrictions separately.",
      "muse-wonder": "For long-horizon work, check the tools available in Standard mode.",
    },
  },
  decisions: {
    gap: "Verify the decision schema and score interpretation.",
    title: "Structured decisions",
    check: "Replay labeled decisions at a fixed threshold. Check false approvals, missed cases and cost per correct decision.",
    options: {
      "nemotron-3-5-decision": "For text or JSON routing, check the DeepInfra NVFP4 endpoint or verify your own GPU capacity.",
      "gemini-decision-2": "For images, video or PDFs, verify Preview eligibility and the endpoint’s residency terms.",
    },
  },
  private: {
    gap: "Verify the exact weight release and supported local runtime.",
    title: "Private deployment",
    check: "For local text generation, review license terms and data isolation, then measure peak memory and cost at target concurrency.",
    options: {
      "deepseek-v4-1-flash": "Check the Flash-1214 weights and verify that the local runtime supports your image and tool workflow.",
      "amazon-ergo": "Review the custom license and choose a supported weight format for text-only work.",
      "qwen3-8b": "Review the smaller downloadable checkpoint and test memory use at your target context length.",
      "glm-5": "Check the full mixture-of-experts footprint when sizing hardware for coding workloads.",
      "qwen3-8-27b": "For local visual prompts, verify memory consumption with images and video.",
      "qwen3-8-2-4t-a95b": "Review Qwen3.8-Max license terms and budget for the full checkpoint across devices.",
      "qwen3-5-397b-a17b": "Check the full expert footprint and local vision support before choosing a serving runtime.",
      "deepseek-v3-2": "For a V3.2 tool workflow, validate the local chat template and checkpoint configuration.",
      "kimi-k2-5": "Check the Modified MIT conditions and size hardware for multimodal serving independently of K2 API access.",
      "minimax-m2-1": "For a local coding agent, test tool formatting and memory against the M2.1 weight configuration.",
    },
  },
} as const;
export type Task = keyof typeof tasks;
export const goals = {
  fit: "Find a model for the task", cost: "Reduce cost", quality: "Improve quality",
  latency: "Reduce latency", upgrade: "Upgrade or replace a retiring model",
  channel: "Change hosted provider", private: "Move to private deployment",
} as const;
export type Goal = keyof typeof goals;
export type Scope = "any" | "family" | "exact";
export const manualBaseline = "manual";
export type Constraints = { current: string; minimum: number; ceiling: number | null; weights: boolean;
  goal?: Goal; scope?: Scope; outage?: boolean };

type Outcome = "Evaluate first" | "Alternative" | "Keep as baseline" | "Baseline under investigation" | "Verify first" | "Excluded";
type Result = { model: TaskRecord; outcome: Outcome; reason: string };

// A review reminder is not an expiry. Only explicit validity boundaries block on date.
type Review = TaskRecord["reviews"]["service"];
function blocked(review: Review, on: string) {
  return !review || review.state !== "verified" || !review.source?.url || !review.source.accessed
    || review.source.accessed > on || (review.endsBefore && review.endsBefore <= on);
}

// A first-tier comparison is conditional. The caller must still check the actual request tariff.
function priceReady(m: TaskRecord, on: string) {
  return !m.historical && !m.nominalContext && !flashTaskGuidance[m.id] && m.status === "Current" && !blocked(m.reviews.service, on)
    && m.price !== undefined && (m.kind === "Decision" || m.output !== undefined)
    && (!m.startsOn || m.startsOn <= on) && (!m.endsBefore || m.endsBefore > on);
}

const qualityEvidence: Partial<Record<Task, Record<string, string>>> = {
  coding: { "claude-opus-5-5": "Anthropic's complex coding tier", "gemini-4-carbon": "Google's multi-step debugging and verification positioning", "gpt-6-3-astra": "OpenAI's documented multimodal reasoning model", "fable-5-2": "adaptive thinking for difficult code review" },
  context: { "gemini-4-carbon": "native PDF, video and audio support", "gpt-6-3-astra": "documented audio and image inputs", "claude-opus-5-5": "long-context knowledge-work positioning", "fable-5-2": "adaptive thinking and separate output allowance" },
  extraction: { "gpt-6-1-terra": "OpenAI's visual reasoning positioning", "gemini-4-carbon": "native PDF input", "gemini-4-neon": "native PDF and video input", "gpt-6-3-astra": "native audio and visual input" },
  agents: { "claude-opus-5-5": "Anthropic's long-running coding-agent positioning", "gemini-4-carbon": "multi-step debugging and verification", "gpt-6-1-terra": "OpenAI's computer-use positioning", "fable-5-2": "always-on adaptive thinking" },
  decisions: { "nemotron-3-5-decision": "published Decision Index result for NVFP4 throughput mode", "gemini-decision-2": "published Decision Index result for Google's hosted model" },
  private: { "qwen3-8-27b": "documented multimodal weights", "glm-5": "coding and agent workflow positioning", "deepseek-v4-1-flash": "published visual-input support" },
};
const latencyEvidence: Record<string, string> = {
  "claude-sonnet-5-5": "Anthropic positions Sonnet for faster everyday coding and agent work.",
  "claude-haiku-5-5": "Documented high-volume classification, routing and subagent use offers a throughput trial.",
  "gpt-6-luna": "OpenAI positions Luna for focused, high-volume tasks.",
  "nemotron-3-5-decision": "The published NVFP4 evaluation used throughput mode.",
  "qwen3-8b": "The smaller 8B checkpoint offers a local serving trial.",
};
const explicitUpgrade: Record<string, string> = {
  "gpt-6-astra": "gpt-6-2-astra",
  "gpt-6-2-astra": "gpt-6-3-astra", "deepseek-v3-2": "deepseek-v4-1-flash",
};
function isLaterRelease(a: TaskRecord, b: TaskRecord) {
  // Partial or unconfirmed dates cannot establish an upgrade order.
  const date = /^\d{4}-\d{2}-\d{2}/;
  return date.test(a.release) && date.test(b.release) && a.release.slice(0, 10) > b.release.slice(0, 10);
}

function goalCheck(m: TaskRecord, baseline: TaskRecord | undefined, task: Task, goal: Goal, local: boolean, on: string): {reason: string; outcome?: Outcome} {
  if (goal === "cost") {
    if (local) return {outcome: "Verify first", reason: "Local operating cost needs hardware, utilization and workload evidence. API prices cannot establish it."};
    if (!baseline) {
      if (!priceReady(m, on) || m.currency !== "USD" || /off-peak|promotion|custom deployment/i.test(m.mode)) return {outcome: "Verify first", reason: "Check the original billing conditions. This goal's initial quote shortlist uses current USD rates without off-peak or promotional pricing."};
      return {reason: "Use the published input and output rates for your forecast. Measure cost per accepted task against your current process; there is no prior model tariff."};
    }
    if (!priceReady(baseline, on) || baseline.kind !== m.kind || baseline.currency !== m.currency || !priceReady(m, on)
      || /off-peak|promotion|custom deployment/i.test(m.mode + " " + baseline.mode)) {
      return {outcome: "Verify first", reason: "No directly comparable current first-tier quotes for these billing conditions. Check the original tariff and usage."};
    }
    const outputOK = m.kind === "Decision" || m.output! <= baseline.output!;
    if (m.price! > baseline.price! || !outputOK || (m.price === baseline.price && m.output === baseline.output)) {
      return {outcome: "Excluded", reason: "The first listed input and output rates do not show a reduction without a rate increase elsewhere."};
    }
    return {reason: `Listed ${m.currency} input rates per million: ${baseline.price} → ${m.price}${m.kind === "Generation" ? `; output: ${baseline.output} → ${m.output}` : " (decision input only)"}. Compare equal billable volume within each quoted tier, then measure accepted-task cost.`};
  }
  if (goal === "quality") {
    const evidence = qualityEvidence[task]?.[m.id];
    return evidence ? {reason: `Evaluation basis: ${evidence}. Measure the same labeled cases, critical failures and retries; a quality gain remains unverified.`}
      : {outcome: "Verify first", reason: "No distinct task-specific quality evaluation basis is listed for this goal."};
  }
  if (goal === "latency") {
    const evidence = latencyEvidence[m.id];
    return evidence ? {reason: `${evidence} Compare P50 and P95 under the same load, settings and output acceptance rules. Faster completion is unverified.`}
      : {outcome: "Verify first", reason: "No documented throughput trial basis for this goal. Measure the endpoint under your own load."};
  }
  if (goal === "upgrade") {
    if (!baseline) return {outcome: "Verify first", reason: "Choose a named current model to assess possible upgrade routes."};
    if (explicitUpgrade[baseline.id] === m.id) return {reason: "Related version documented in the catalog. Check the request ID, lifecycle, tool support and accepted output before changing traffic."};
    if (m.family === baseline.family && isLaterRelease(m, baseline)) return {reason: "A later documented release within this family. Confirm that it supports the workload and revalidate the integration."};
    if (baseline.historical || baseline.status === "Deprecated" || baseline.status === "Retired") return {reason: "Current catalog alternative for a historical or retiring baseline. Confirm the request route and migration compatibility."};
    return {outcome: "Verify first", reason: "There is no documented upgrade relationship or later release within this family."};
  }
  if (goal === "channel") {
    if (local) return {outcome: "Verify first", reason: "Changing hosted providers requires an API workflow; private deployment uses local weights and infrastructure."};
    if (!baseline) return {reason: "Review this separately hosted service and confirm account, region and request access before selecting a channel."};
    if (baseline.channel === m.channel) return {outcome: "Excluded", reason: "The first documented hosted channel is the same. No independent alternate route is established."};
    return {reason: `Different listed hosted channel: ${baseline.channel} → ${m.channel}. This does not establish version equivalence, regional access or account eligibility.`};
  }
  if (goal === "private") return {reason: "An owner-published weight release supports a local trial. Confirm exact artifact, license, runtime, privacy boundary and hardware cost."};
  return {reason: ""};
}

export function assessTask(records: TaskRecord[], task: Task, limits: Constraints, selected: string[], on = new Date().toISOString().slice(0, 10)) {
  const options: Record<string, string> = tasks[task].options;
  const baseline = records.find(m => m.id === limits.current);
  const goal = limits.goal ?? "fit";
  const scope = limits.scope ?? "any";
  const local = task === "private" || goal === "private";
  const order = Object.keys(options);
  if (goal === "upgrade" && baseline && explicitUpgrade[baseline.id]) order.unshift(explicitUpgrade[baseline.id]);
  const ids = new Set([limits.current, ...order, ...selected, ...records.map(m => m.id)].filter(Boolean));
  const routes = new Set<string>();
  const eligible: string[] = [];
  const cap = local ? null : limits.ceiling;
  const kind = task === "decisions" ? "Decision" : "Generation";

  const results: Result[] = [];
  for (const id of ids) {
    const m = records.find(record => record.id === id);
    if (!m) continue;
    const add = (outcome: Outcome, reason: string) => results.push({ model: m, outcome, reason });
    const { service, weights } = m.reviews;
    const isBaseline = id === limits.current;
    const opusMigrationTarget = baseline?.id === "claude-opus-4-5" && (id === "claude-opus-5-6" || id === "claude-opus-5-5");
    const exactWeight = local || limits.weights;
    const exactKnown = !exactWeight && !!m.snapshot; // The catalog has no pinned weight revision hashes.
    if (m.restrictedAccess) {
      add("Excluded", m.access ?? "Invitation-only preview; approved use required.");
    } else if (m.historical || m.status === "Deprecated" || m.status === "Retired" || service?.state === "historical") {
      add("Excluded", m.access ?? "A historical or deprecated model cannot serve as a new live baseline.");
    } else if (m.kind !== kind) {
      add("Excluded", pendingTaskGuidance[id]?.[task] ?? (kind === "Decision" ? "This workflow requires a dedicated decision model." : "This workflow requires generated output. Decision models return structured judgments."));
    } else if (!isBaseline && baseline?.route && m.route === baseline.route) {
      add("Excluded", "This is the same documented service route as the baseline, not an independent alternative.");
    } else if (scope !== "any" && !baseline) {
      add("Verify first", "Select a named baseline to apply a family or exact-identity constraint.");
    } else if (scope === "family" && m.family !== baseline?.family) {
      add("Excluded", "The listed developer family differs from the baseline.");
    } else if (scope === "exact" && !isBaseline) {
      add("Excluded", "No equivalence to the exact baseline version or weight release is documented for another catalog model.");
    } else if (scope === "exact" && !exactKnown) {
      add("Verify first", "The required fixed snapshot or owner weight release is unconfirmed.");
    } else if ((limits.weights || local) && !m.open) {
      add("Excluded", pendingTaskGuidance[id]?.private ?? "Downloadable weights are required and none are listed.");
    } else if (m.context === null && limits.minimum > 0) {
      add("Verify first", "The model has no published token context limit. " + (pendingTaskGuidance[id]?.[task] ?? "Verify the actual request allowance."));
    } else if (!opusMigrationTarget && m.nominalContext && limits.minimum > 0) {
      add("Verify first", "The listed window is nominal; verify actual shared capacity. " + (pendingTaskGuidance[id]?.[task] ?? tasks[task].gap));
    } else if (m.context !== null && m.context < limits.minimum) {
      add("Excluded", "The listed window falls below your minimum.");
    } else if (cap !== null && m.currency === "USD" && m.price !== undefined && m.price > cap) {
      add("Excluded", "The listed first input tier exceeds your cap.");
    } else if (opusMigrationTarget) {
      add("Verify first", opusMigration + " " + opusRetention + " Verify the target ID, request features and accepted output.");
    } else if (pendingTaskGuidance[id]) {
      add("Verify first", pendingTaskGuidance[id][task] + (m.durationPrice ? " The published tariff is session-duration billing; token-price comparisons do not apply." : ""));
    } else if ((limits.weights || local) && blocked(weights, on)) {
      add("Verify first", "Confirm a current download from the model owner for this exact version.");
    } else if (local && limits.minimum && ["deepseek-v3-2", "minimax-m2-1", "glm-5"].includes(id)) {
      add("Verify first", "The catalog window does not establish a local runtime limit. Check the checkpoint configuration.");
    } else if (!local && (blocked(service, on) || m.status !== "Current" || m.price === undefined
      || (m.startsOn && m.startsOn > on) || (m.endsBefore && m.endsBefore <= on))) {
      const gap = service?.state === "pending" && (!service.endsBefore || service.endsBefore > on)
        ? service.scope : "Recheck channel status and the effective hosted quote for this version.";
      add("Verify first", options[id] ? options[id] + " " + gap : gap);
    } else if (cap !== null && m.currency !== "USD") {
      add("Verify first", "No direct USD rate for this quote. Check the original currency and exchange rate.");
    } else if (!local && limits.minimum && id.startsWith("qwen3-")) {
      add("Verify first", "The card gives native context. Confirm the requested window on the Beijing endpoint.");
    } else if (local && kind === "Generation" && task !== "private" && !Object.hasOwn(tasks.private.options, id)) {
      add("Verify first", "Confirm a local generation workflow for this task and exact weight release.");
    } else if (!options[id]) {
      add("Verify first", m.name + " · " + tasks[task].gap);
    } else if (m.route && routes.has(m.route)) {
      add("Excluded", "This service route is already represented. Two request names would not make independent candidates.");
    } else {
      if (isBaseline) {
        if (m.route) routes.add(m.route);
        eligible.push(id);
        add(limits.outage ? "Baseline under investigation" : "Keep as baseline", options[id] + (limits.outage ? " Preserve the failing reference; investigate before resuming the affected step." : " Keep your current setup as the reference if it still meets your acceptance criteria."));
      } else {
        const check = goalCheck(m, baseline, task, goal, local, on);
        if (check.outcome) add(check.outcome, check.reason);
        else {
          if (m.route) routes.add(m.route);
          eligible.push(id);
          add("Alternative", [check.reason, options[id]].filter(Boolean).join(" "));
        }
      }
    }
  }
  // For a monetary objective, prioritize lower equal-currency input then output rates.
  // Without a baseline only current USD quotes enter this ordering.
  if (goal === "cost" && eligible.length > 1) {
    const byId = new Map(records.map(m => [m.id, m]));
    const alternatives = eligible.filter(id => id !== baseline?.id).sort((a, b) => {
      const x = byId.get(a)!, y = byId.get(b)!;
      return x.price! - y.price! || (x.output ?? 0) - (y.output ?? 0);
    });
    eligible.splice(0, eligible.length, ...(baseline && eligible.includes(baseline.id) ? [baseline.id] : []), ...alternatives);
  }
  const first = eligible.find(id => id !== limits.current);
  for (const result of results) if (result.model.id === first) result.outcome = "Evaluate first";
  return { results, eligible };
}
