import type { DurationRates, ModelRecord, PriceQuote, Source } from "./catalog";
import type { Task } from "./task-choices";

export const intakeChecked = "2026-12-20";
const source = (label: string, url: string): Source => ({ label, url, accessed: intakeChecked });
export const liveSources = {
  model: source("OpenAI GPT-Live-1.2 model documentation", "https://developers.openai.com/api/docs/models/gpt-live-1.2"),
  launch: source("OpenAI API changelog · December 18, 2026", "https://developers.openai.com/api/docs/changelog"),
  price: source("OpenAI Live Sessions duration pricing", "https://developers.openai.com/api/docs/pricing#live-session-duration"),
  guide: source("OpenAI voice latency and cost guide", "https://developers.openai.com/api/docs/guides/voice-latency-cost"),
  safety: source("OpenAI GPT-Live-1.2 system card", "https://deploymentsafety.openai.com/gpt-live-1-2"),
};
export const museSources = {
  model: source("Meta Muse Glimmer documentation", "https://dev.meta.ai/docs/muse-glimmer"),
  launch: source("Meta Research Muse Glimmer 1.5 release", "https://research.meta.ai/blog/muse-glimmer-1-5"),
  weights: source("Meta Muse Glimmer 1.5 30B official model card", "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B"),
  evaluations: source("Meta Muse Glimmer evaluations", "https://dev.meta.ai/models/muse-glimmer"),
  hosted: source("DeepInfra Muse Glimmer 1.5 30B hosted pricing", "https://deepinfra.com/meta-models/Muse-Glimmer-1.5-30B"),
};
export const liveDurationRates = { activeAudio: 0.05, activeAudioVideo: 0.07, standby: 0.02 } as const;
export function durationPriceText(rates: DurationRates) {
  return `USD ${rates.activeAudio.toFixed(2)}/min active audio · USD ${rates.activeAudioVideo.toFixed(2)}/min active audio + video (combined) · USD ${rates.standby.toFixed(2)}/min standby · billed per second`;
}
export const liveDurationPrice: PriceQuote = {
  provider: "OpenAI", region: "OpenAI Live Sessions", currency: "USD", mode: "Session duration · billed per second", accessedAt: intakeChecked,
  durationRates: liveDurationRates, source: liveSources.price,
  note: "Audio and video use the combined rate during that interval. Standby requires inference to be paused through the session configuration; silence and waiting for backend results can still be active. Backend models and paid tools are billed separately.",
};
const live: ModelRecord = {
  slug: "gpt-live-1-2", name: "GPT-Live-1.2", provider: "OpenAI", modelId: "gpt-live-1.2", releaseDate: "2026-12-18",
  lifecycle: "Current", lifecycleSource: liveSources.model, openWeights: null, contextTokens: null,
  summary: "OpenAI's full-duplex real-time voice model for interactive audio and video sessions. Delegate tool work to a backend model when needed; the voice session and backend can incur separate charges.",
  sources: Object.values(liveSources), pricing: [liveDurationPrice],
  modality: "Text and audio input and output; video input only",
  licenseAndWeights: "Public downloadable weights unconfirmed",
  availabilityStatus: "Listed in public Live Sessions API documentation; account eligibility and actual calls unverified",
  accessAndDeployment: "OpenAI Live Sessions · v1/live/sessions · gpt-live-1.2. Verify account and session parameters before integration.",
};
const muse: ModelRecord = {
  slug: "muse-glimmer-1-5", name: "Muse Glimmer 1.5", provider: "Meta", modelId: "meta-models/Muse-Glimmer-1.5-30B", releaseDate: "2026-12-18",
  lifecycle: "Current", lifecycleSource: museSources.launch, openWeights: true, parameters: "30B dense", contextTokens: 1_048_576,
  summary: "Meta's 30B dense open-weight model for local agents and coding, distilled from Muse Wonder. This profile covers Glimmer 1.5, a distinct release from Glimmer 1.0 and Muse Wonder.",
  sources: Object.values(museSources), pricing: [
    { provider: "DeepInfra", region: "Third-party hosted API", currency: "USD", mode: "Published hosted token rates", accessedAt: intakeChecked,
      inputPerMillion: 0.30, outputPerMillion: 1.20, cachedInputPerMillion: 0.04, source: museSources.hosted,
      note: "Model ID meta-models/Muse-Glimmer-1.5-30B. Confirm channel access and service limits. This is DeepInfra's quote; direct Meta API pricing remains unconfirmed." },
    { provider: "Self-hosted", region: "User-selected", currency: "USD", mode: "Apache-2.0 weights / infrastructure", accessedAt: intakeChecked,
      source: museSources.weights, note: "Infrastructure-dependent; no single official token price. Direct Meta API pricing remains unconfirmed." },
  ],
  modality: "Text, image and video input; text output; no audio input",
  artifacts: ["BF16", "NVFP4", "GGUF / packed INT4", "DFlash2 draft head"].map(format => ({ format, source: museSources.weights })),
  licenseAndWeights: "Open weights · Apache-2.0",
  availabilityStatus: "Official weight release and third-party DeepInfra listing documented; account access and API calls unverified",
  accessAndDeployment: "Self-host the released weights or evaluate the DeepInfra endpoint. Independent output cap unconfirmed; validate runtime, hardware, quantization and service limits.",
};
export const intakeModels = [live, muse];
export const intakeModelSeo = {
  [live.slug]: { title: "GPT-Live-1.2: Live Sessions Pricing and API Specs", description: "OpenAI GPT-Live-1.2 session duration rates, API identity, text/audio/video support and cost conditions, with official sources." },
  [muse.slug]: { title: "Muse Glimmer 1.5: 30B Open Weights, Context and Hosting", description: "Meta Muse Glimmer 1.5 model specs, Apache-2.0 weights, DeepInfra hosted prices and published evaluations, with original sources." },
};
export const intakeTaskGuidance: Record<string, Record<Task, string>> = {
  [live.slug]: {
    coding: "Delegate code tasks to a backend model. Direct repository editing and test execution by the voice model are unverified.",
    context: "Context and document-processing limits are unconfirmed. Verify a representative document session and the backend's budget where used.",
    extraction: "Validate backend extraction on real samples. Direct schema accuracy of the voice model is unverified.",
    agents: "Evaluate conversational workflows and backend delegation, including latency, interruption handling, tool permissions and both charges.",
    decisions: "Direct decision-workload capability is unverified. Evaluate the backend and appropriate decision model independently.",
    private: "Public weights are unconfirmed; the documented access route is the Live Sessions API.",
  },
  [muse.slug]: {
    coding: "Meta reports coding evaluations. Evaluate locally on a representative repository, tests and tool permissions.",
    context: "The 1,048,576-token window is documented; validate long-document accuracy, output budget and runtime conditions.",
    extraction: "Evaluate text, image and video input on representative extraction samples; field accuracy is unverified.",
    agents: "Meta reports agent evaluations and publishes weights. Verify tool protocol, local execution, reliability and throughput.",
    decisions: "Dedicated decision tasks and representative decision quality need separate validation.",
    private: "Candidate for local deployment with Apache-2.0 weights; verify hardware capacity, quantization, isolation and runtime support.",
  },
};
