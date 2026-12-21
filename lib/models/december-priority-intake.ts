import type { ModelRecord, PriceQuote, Source } from "./catalog";
import type { Task } from "./task-choices";

export const priorityChecked = "2026-12-21";
const source = (label: string, url: string): Source => ({ label, url, accessed: priorityChecked });
const mistralLaunch = source("Mistral 5 official announcement", "https://mistral.ai/news/mistral-5/");
const mistralPreview = source("Mistral 5 Nano and Flash public preview release notes", "https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview");
const mistralPrice = source("Mistral API inference pricing · Standard base rates", "https://docs.mistral.ai/inference/pricing");
const nanoWeightId = "mistralai/NemoChonk-Nano-95B-A7B-Preview";
const flashWeightId = "mistralai/NemoChonk-Flash-422B-A24B-Preview";
const weightCard = (id: string) => source(`${id} official weights and model card`, `https://huggingface.co/${id}`);
const license = (id: string) => source("Mistral 5 Ecosystem Open-Weight License", `https://huggingface.co/${id}/blob/main/LICENSE.md`);
export const mistralSources = {
  nano: { model: source("Mistral 5 Nano API model documentation", "https://docs.mistral.ai/models/mistral-5-nano"),
    launch: mistralLaunch, preview: mistralPreview, price: mistralPrice, weights: weightCard(nanoWeightId), license: license(nanoWeightId) },
  flash: { model: source("Mistral 5 Flash API model card", "https://docs.mistral.ai/models/model-cards/mistral-5-flash"),
    launch: mistralLaunch, preview: mistralPreview, price: mistralPrice, weights: weightCard(flashWeightId), license: license(flashWeightId) },
};
export const mistralSpecifications = {
  nano: { slug: "mistral-5-nano", name: "Mistral 5 Nano", alias: "mistral-5-0-nano", parameters: "95.2B total / 6.7B active · MoE", weightId: nanoWeightId,
    input: 0.105, cached: 0.0125, output: 0.30 },
  flash: { slug: "mistral-5-flash", name: "Mistral 5 Flash", alias: "mistral-5-0-flash", parameters: "422.1B total / 24.1B active · MoE", weightId: flashWeightId,
    input: 0.21, cached: 0.025, output: 0.60 },
} as const;
const unknownInfrastructure = (weight: Source, mode: string): PriceQuote => ({
  provider: "Self-hosted", region: "User-selected", currency: "USD", mode, accessedAt: priorityChecked,
  note: "Infrastructure-dependent; no single official token price. Validate runtime, hardware and applicable license terms.", source: weight,
});
function mistralModel(kind: keyof typeof mistralSpecifications): ModelRecord {
  const spec = mistralSpecifications[kind];
  const sources = mistralSources[kind];
  return {
    slug: spec.slug, name: spec.name, provider: "Mistral AI", familyName: "Mistral 5", releaseDate: "2026-12-17",
    modelId: spec.slug, aliases: [spec.alias], nativeWeightId: spec.weightId,
    lifecycle: "Preview", lifecycleSource: sources.preview, openWeights: true, parameters: spec.parameters,
    contextTokens: 1_000_000, nominalContext: "1M tokens (vendor nominal; exact shared capacity unconfirmed)",
    reportedOutputLimit: "256K tokens (vendor-stated maximum; combined input/output budget unconfirmed)",
    summary: `${spec.name} is a separate Mistral 5 scale variant, released as a public preview. Mistral AI collaborated with NVIDIA on pretraining and performed its own post-training. Evaluate its published coding and agent workflow capabilities under your own access and workload settings.`,
    sources: Object.values(sources), pricing: [
      { provider: "Mistral AI", region: "Global Mistral API", currency: "USD", mode: "Standard public-preview base rates", accessedAt: priorityChecked,
        inputPerMillion: spec.input, cachedInputPerMillion: spec.cached, outputPerMillion: spec.output, source: sources.price,
        note: "Standard base rates for the listed API model. Check regional, batch, priority and other processing-mode billing separately; actual account access is unverified." },
      unknownInfrastructure(sources.weights, "Custom-licensed open weights / infrastructure"),
    ],
    modality: "Text and image inputs; text output",
    artifacts: [{ format: spec.weightId, source: sources.weights }],
    licenseAndWeights: "Downloadable weights · Mistral 5 Ecosystem Open-Weight License",
    availabilityStatus: "Public preview; published specification and Standard price. Account access and actual calls unverified.",
    accessAndDeployment: `Mistral API ${spec.slug} / ${spec.alias}; tool/function calling, structured outputs and batch. Local weights are separately licensed; verify hardware, runtime and terms.`,
  };
}

export const intellectSources = {
  launch: source("Prime Intellect INTELLECT-4 release", "https://www.primeintellect.ai/blog/intellect-4"),
  weights: source("PrimeIntellect/INTELLECT-4 official weights and evaluation card", "https://huggingface.co/PrimeIntellect/INTELLECT-4"),
  report: source("Prime Intellect INTELLECT-4 technical report", "https://www.primeintellect.ai/papers/intellect-4.pdf"),
  hosted: source("OpenRouter INTELLECT-4 exact paid model route and rates", "https://openrouter.ai/prime-intellect/intellect-4"),
};
export const intellectDirectListing = "https://app.primeintellect.ai/dashboard/inference/serverless/PrimeIntellect/INTELLECT-4";
export const intellectHostedLimits = { contextTokens: 1_048_576, maxOutputTokens: 131_072 } as const;
const hostedLimitNote = `OpenRouter lists ${intellectHostedLimits.contextTokens.toLocaleString("en-US")} context tokens and ${intellectHostedLimits.maxOutputTokens.toLocaleString("en-US")} maximum completion tokens on this route. Provider/account conditions and request acceptance remain unverified.`;
const intellect: ModelRecord = {
  slug: "intellect-4", name: "INTELLECT-4", provider: "Prime Intellect", familyName: "INTELLECT", releaseDate: "2026-12-18",
  modelId: "prime-intellect/intellect-4", nativeWeightId: "PrimeIntellect/INTELLECT-4", lifecycle: "Current", lifecycleSource: intellectSources.launch,
  parameters: "284B total / 13B active · MoE", openWeights: true, contextTokens: 1_000_000,
  nominalContext: "1M tokens (native vendor nominal; host limits are separate)",
  summary: "Prime Intellect post-trained INTELLECT-4 from DeepSeek-V4-Flash-Base for independent coding and agent workflows. This is a separate Prime Intellect release, with its own weight identity and hosted routes.",
  sources: Object.values(intellectSources), pricing: [
    { provider: "OpenRouter", region: "Third-party hosted API", currency: "USD", mode: "Paid model route · prime-intellect/intellect-4", accessedAt: priorityChecked,
      inputPerMillion: 0.10, cachedInputPerMillion: 0.01, outputPerMillion: 0.40, hostedLimits: intellectHostedLimits,
      note: hostedLimitNote, source: intellectSources.hosted },
    { provider: "OpenRouter", region: "Third-party hosted API", currency: "USD", mode: "Separate free route", accessedAt: priorityChecked,
      note: "A separate free route is listed. Its usage limits, provider and privacy conditions require verification; the paid quote remains the ordinary price snapshot.", source: intellectSources.hosted },
    { provider: "Prime Inference", region: "Publisher's direct service", currency: "USD", mode: "Direct listing; exact price unconfirmed", accessedAt: priorityChecked,
      note: "Prime Intellect links its direct inference listing in the release. Exact direct pricing and eligibility are unconfirmed.", source: intellectSources.launch },
    unknownInfrastructure(intellectSources.weights, "MIT weights / infrastructure"),
  ],
  modality: "Text input; text output",
  artifacts: [{ format: "MXFP8", source: intellectSources.weights }, { format: "BF16 related artifact", source: intellectSources.weights }],
  licenseAndWeights: "Downloadable weights · MIT",
  availabilityStatus: "Publisher release December 18; OpenRouter paid route listed December 19. Actual API access and calls unverified.",
  accessAndDeployment: "OpenRouter paid route prime-intellect/intellect-4; Prime Inference direct listing and downloadable MIT weights. Prime Agent/RLM uses a custom renderer; verify harness, effort and runtime requirements.",
};
export const priorityIntakeModels = [mistralModel("nano"), mistralModel("flash"), intellect];
export const priorityIntakeSeo = {
  "mistral-5-nano": { title: "Mistral 5 Nano: Preview Pricing, Context and Weight License", description: "Mistral 5 Nano public preview, exact API IDs, Standard token tariff, nominal 1M context, weight license and original sources." },
  "mistral-5-flash": { title: "Mistral 5 Flash: Preview API Pricing and Weight License", description: "Mistral 5 Flash public preview with documented API IDs, nominal context/output, Standard rates and original weight license." },
  "intellect-4": { title: "INTELLECT-4: Prime Intellect Weights, OpenRouter Pricing and Specs", description: "Prime Intellect INTELLECT-4 identity, MIT weights, upstream relationship, exact OpenRouter prices and source-scoped agent evaluations." },
};

// The monitoring inventory uses each public source's actual review scope. The linked
// technical PDF and direct inference shell remain reading references, outside the HTML watcher.
export const prioritySourceScopes: Record<string, { source: Source; scope: string }[]> = {
  ...Object.fromEntries((Object.keys(mistralSpecifications) as (keyof typeof mistralSpecifications)[]).map(kind => [mistralSpecifications[kind].slug, [
    { source: mistralSources[kind].model, scope: "Mistral API" },
    { source: mistralLaunch, scope: "Mistral AI release" },
    { source: mistralPreview, scope: "Mistral API" },
    { source: mistralSources[kind].license, scope: "Weights" },
  ]])),
  "intellect-4": [{ source: intellectSources.launch, scope: "Prime Intellect release" }],
};
export const priorityTaskGuidance: Record<string, Record<Task, string>> = {
  "mistral-5-nano": {
    coding: "Evaluate the cost-sensitive preview on representative repository and test tasks. Published positioning needs independent validation.",
    context: "The vendor lists a nominal 1M context; verify shared input/output capacity and source-grounded accuracy on long documents.",
    extraction: "Text/image input and structured outputs are documented. Validate required fields, accuracy and access in the preview.",
    agents: "Tool/function calls and batch support are documented. Validate multi-step execution, tool permissions and total billed workload.",
    decisions: "Dedicated decision tasks and representative quality are unverified.",
    private: "Downloadable weights use a custom Mistral license. Review hosting and revenue conditions, hardware and isolation before considering private deployment.",
  },
  "mistral-5-flash": {
    coding: "Evaluate its larger preview scale for repository work and code repair, with matched tools and test cases.",
    context: "The vendor lists a nominal 1M context; verify combined budgets, effective limits and long-document accuracy.",
    extraction: "Text/image inputs and structured output support are documented. Validate field extraction on representative samples.",
    agents: "Evaluate documented function calls and multi-step agent workflows. Compare actual retries, tool execution, access and costs.",
    decisions: "Dedicated decision tasks and independent decision quality need separate validation.",
    private: "Downloadable weights use a custom Mistral license. Review hosting/revenue conditions and compatible hardware, runtime and isolation.",
  },
  "intellect-4": {
    coding: "Prime Intellect reports coding benchmarks in its own harness. Verify repository setup, test execution and renderer compatibility independently.",
    context: "Native nominal 1M and OpenRouter hosted limits describe distinct scopes. Verify document coverage, cited sources and shared budget.",
    extraction: "Text-only model. Validate extraction accuracy and the selected output protocol with representative samples.",
    agents: "Prime Agent provides persistent code execution and subtask delegation. Validate the renderer, tools, effort, permissions and costs in your environment.",
    decisions: "Dedicated decision workloads and independent decision quality remain unverified.",
    private: "MIT weights allow a local deployment evaluation. Validate runtime/renderer compatibility, hardware, isolation and actual operating cost.",
  },
};
