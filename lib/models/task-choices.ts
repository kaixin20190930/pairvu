import type { CatalogEntry } from "./identity";

// Serialize only the facts used by the local selector. The catalog stays on the server.
export function taskRecord(m: CatalogEntry) {
  const quote = m.pricing[0];
  const weights = m.artifacts?.[0]?.source ?? m.sources.find(s => s.url.startsWith("https://huggingface.co/"));
  return {
    id: m.id, name: m.name, kind: m.task, context: m.contextTokens, open: m.openWeights,
    status: m.status, historical: m.historical, access: m.availabilityStatus,
    route: m.route ? m.routeChannel + "/" + m.route : null,
    spec: m.sources[0], policy: m.statusSource, weights,
    price: m.inputQuote, currency: quote.currency, mode: quote.mode, region: quote.region,
    service: quote.provider, priceSource: quote.source, tariff: quote.detailsHref,
  };
}
export type TaskRecord = ReturnType<typeof taskRecord>;

export const tasks = {
  coding: {
    title: "Coding",
    check: "Replay a representative bug fix in the same repository. Check the patch, failing tests and tool permissions.",
    options: {
      "claude-opus-5-5": "For longer coding jobs with text and screenshots, check its agent workflow against your repository.",
      "gemini-4-carbon": "Google positions Carbon for multi-step debugging. Track thinking tokens during repeated tool calls.",
      "amazon-ergo": "For text-only patches, check the Bedrock region or the requirements for running the weights.",
      "gpt-6-2-astra": "Check the OpenAI tool interface and long-input tariff before using large repository prompts.",
    },
  },
  context: {
    title: "Long documents",
    check: "Place evidence near the beginning, middle and end. Check citations and reserve space for reasoning and output.",
    options: {
      "gemini-4-carbon": "Native PDF and audio input can reduce conversion work. Input, thinking and output share the window.",
      "fable-5-2": "For text and images, test whether the output allowance covers your report.",
      "gpt-6-2-sol": "For text or image extraction, check the request-wide premium for long inputs.",
      "gpt-6-2-astra": "Check the separate input ceiling before loading a large document into an OpenAI workflow.",
    },
  },
  extraction: {
    title: "Data extraction",
    check: "Compare extracted values with labeled records, including missing fields and ambiguous units. Inspect the quoted evidence.",
    options: {
      "deepseek-v4-1-flash": "For images and JSON output, verify the extracted fields and check the peak rate for your schedule.",
      "gemini-4-carbon": "Use native PDF input to check whether table values remain tied to the correct rows.",
      "claude-haiku-5-5": "Check the input-length tier for high-volume extraction and classification.",
      "gpt-6-luna": "For repeated text and image extraction, check the interface restrictions on function calls.",
    },
  },
  agents: {
    title: "Agent workflows",
    check: "Replay a multi-step task with the same permissions and tool budget. Count failed actions, retries and billed tokens.",
    options: {
      "deepseek-v4-1-flash": "Tool calls and image input support a trial with visual feedback. Check the API version behind old IDs.",
      "claude-opus-5-5": "Evaluate long-running coding tasks that need several tool calls and review steps.",
      "amazon-ergo": "Consider text-only agents where fixed reasoning and cross-region inference are acceptable.",
      "gemini-4-carbon": "For multi-step debugging, monitor the shared budget for input, thinking and output.",
      "fable-5-2": "For text and image workflows, check how always-on adaptive thinking affects latency and billed usage.",
    },
  },
  decisions: {
    title: "Structured decisions",
    check: "Replay labeled decisions at a fixed threshold. Check false approvals, missed cases and cost per correct decision.",
    options: {
      "nemotron-3-5-decision": "For text or JSON routing, check the DeepInfra NVFP4 endpoint or verify your own GPU capacity.",
      "gemini-decision-2": "For images, video or PDFs, verify Preview eligibility and the endpoint’s residency terms.",
    },
  },
  private: {
    title: "Private deployment",
    check: "For local text generation, review license terms and data isolation, then measure peak memory and cost at target concurrency.",
    options: {
      "deepseek-v4-1-flash": "Check the Flash-1214 weights and verify that the local runtime supports your image and tool workflow.",
      "amazon-ergo": "Review the custom license and choose a supported weight format for text-only work.",
      "qwen3-8b": "Review the smaller downloadable checkpoint and test memory use at your target context length.",
      "glm-5": "Check the full mixture-of-experts footprint when sizing hardware for coding workloads.",
    },
  },
} as const;
export type Task = keyof typeof tasks;
export type Constraints = { current: string; minimum: number; ceiling: number | null; weights: boolean };
type Outcome = "Evaluate first" | "Alternative" | "Keep as baseline" | "Verify first" | "Excluded";
type Result = { model: TaskRecord; outcome: Outcome; reason: string };

export function assessTask(records: TaskRecord[], task: Task, limits: Constraints, selected: string[]) {
  const options: Record<string, string> = tasks[task].options;
  const ids = new Set([limits.current, ...Object.keys(options), ...selected].filter(Boolean));
  const routes = new Set<string>();
  const eligible: string[] = [];
  const cap = task === "private" ? null : limits.ceiling;
  const kind = task === "decisions" ? "Decision" : "Generation";
  let first = true;
  const results: Result[] = [];
  for (const id of ids) {
    const m = records.find(record => record.id === id);
    if (!m) continue;
    const add = (outcome: Outcome, reason: string) => results.push({ model: m, outcome, reason });
    if (m.historical || m.status === "Deprecated") {
      add("Excluded", m.access ?? "A historical or deprecated model cannot serve as a new live baseline.");
    } else if (m.kind !== kind) {
      add("Excluded", kind === "Decision" ? "This workflow requires a dedicated decision model." : "This workflow requires generated output. Decision models return structured judgments.");
    } else if ((limits.weights || task === "private") && !m.open) {
      add("Excluded", "Downloadable weights are required and none are listed.");
    } else if (m.context < limits.minimum) {
      add("Excluded", "The listed window falls below your minimum.");
    } else if (task !== "private" && m.price === undefined) {
      add("Verify first", "The exact hosted rate is unknown. Confirm the price and account eligibility.");
    } else if (cap !== null && m.currency !== "USD") {
      add("Verify first", "No direct USD rate for this quote. Check the original currency and exchange rate.");
    } else if (cap !== null && m.price !== undefined && m.price > cap) {
      add("Excluded", "The listed first input tier exceeds your cap.");
    } else if (!options[id]) {
      add("Verify first", "This model is outside the reviewed set for this task. Confirm task fit before treating it as a candidate.");
    } else if (m.status !== "Current" || (task === "private" && !m.weights)) {
      add("Verify first", options[id] + " Confirm availability and deployment terms before a trial.");
    } else if (m.route && routes.has(m.route)) {
      add("Excluded", "This service route is already represented. Two request names would not make independent candidates.");
    } else {
      if (m.route) routes.add(m.route);
      eligible.push(id);
      if (id === limits.current) {
        add("Keep as baseline", options[id] + " Keep your current setup as the reference if it still meets your acceptance criteria.");
      } else {
        add(first ? "Evaluate first" : "Alternative", options[id]);
        first = false;
      }
    }
  }
  return { results, eligible };
}
