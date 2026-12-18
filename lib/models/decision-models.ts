import type { ModelRecord, Source } from "./catalog";

export const decisionChecked = "2026-12-17";
const source = (label: string, url: string): Source => ({ label, url, accessed: decisionChecked });
export const decisionSources = {
  google: source("Google launch and availability", "https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/"),
  specs: source("Google Cloud Decisions API specification", "https://docs.cloud.google.com/gemini/platform/models/gemini/decision"),
  pricing: source("Google AI Studio standard pricing", "https://aistudio.google.com/docs/pricing#gemini-decision-2"),
  geminiIndex: source("Artificial Analysis · Gemini Decision 2", "https://artificialanalysis.ai/decision-models/gemini-decision-2"),
  nvidia: source("NVIDIA launch and training options", "https://developer.nvidia.com/blog/nvidia-nemotron-3-5-decision-brings-fast-accurate-decisions-to-ai-agents/"),
  bf16: source("NVIDIA BF16 model card and weights", "https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-BF16"),
  nvfp4: source("NVIDIA NVFP4 model card and evaluation configurations", "https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4"),
  hosted: source("DeepInfra · third-party NVFP4 hosting", "https://deepinfra.com/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4"),
  nemotronIndex: source("Artificial Analysis · Nemotron 3.5 Decision", "https://artificialanalysis.ai/articles/nvidia-nemotron-3-5-decision/"),
};
const s = decisionSources;
export const geminiDecision = "gemini-decision-2";
export const nemotronDecision = "nemotron-3-5-decision";
export const decisionPair = {
  slug: geminiDecision + "-vs-" + nemotronDecision, a: geminiDecision, b: nemotronDecision,
  verdict: "Start with Gemini for multimedia or inputs above 131,072 tokens within Google's limit. Evaluate Nemotron for local control or post-training. For text routing, measure cost per correct decision on your own requests.",
};
export const decisionSeo = {
  [geminiDecision]: {
    title: "Gemini Decision 2 Model: Pricing, API & Benchmarks",
    h1: "Gemini Decision 2 model",
    description: "Explore Gemini Decision 2 pricing, 262K input limits, multimodal support and Decision Index scores. Compare Google's Decisions API with Nemotron 3.5.",
  },
  [nemotronDecision]: {
    title: "NVIDIA Nemotron 3.5 Decision: 8B Specs & Pricing",
    h1: "NVIDIA Nemotron 3.5 Decision",
    description: "Compare Nemotron 3.5 Decision 8B weights, BF16 and NVFP4 hardware requirements, hosted API pricing, license terms and published benchmark results.",
  },
};
export const decisionPairSeo = {
  title: "Gemini Decision 2 vs Nemotron 3.5 Decision",
  h1: "Gemini Decision 2 vs Nemotron 3.5 Decision",
  subtitle: decisionPair.verdict,
  description: "Compare Gemini Decision 2 and NVIDIA Nemotron 3.5 Decision on pricing, benchmarks, multimodal inputs, hosted APIs and self-hosting requirements.",
};

export const decisionModels: ModelRecord[] = [
  {
    slug: geminiDecision, familyName: "Gemini Decision", name: "Gemini Decision 2", provider: "Google", modelId: geminiDecision,
    lifecycle: "Preview", lifecycleSource: s.specs, releaseDate: "2026-12-15", openWeights: false,
    contextTokens: 262144, modality: "Text, images, audio, video and PDFs → choices, probabilities or scores",
    availabilityStatus: "Decision model · Google Decisions API",
    summary: "Google’s Decisions API can check a document against many criteria in one request. Gemini Decision 2 accepts up to 262,144 input tokens at $0.10 per million on the standard paid tier and returns structured judgments without generating text.",
    sources: [s.google, s.specs, s.pricing, s.geminiIndex],
    pricing: [{provider: "Google", region: "Google AI Studio", mode: "Standard paid tier", currency: "USD", inputPerMillion: 0.10, decisionOnly: true, accessedAt: decisionChecked, source: s.pricing}],
  },
  {
    slug: nemotronDecision, checkpointFamily: true, name: "NVIDIA Nemotron 3.5 Decision", provider: "NVIDIA", modelId: "NVIDIA-Nemotron-3.5-Decision-8B",
    artifacts: [{ format: "BF16", source: s.bf16 }, { format: "NVFP4", source: s.nvfp4 }],
    lifecycle: "Current", lifecycleSource: s.nvidia, releaseDate: "2026-12-15", openWeights: true,
    contextTokens: 131072, parameters: "8.49B", modality: "Text or JSON → JSON decisions, probabilities and scores",
    availabilityStatus: "Decision model · BF16 and NVFP4 weights available",
    summary: "NVIDIA’s 8.49B decision model scores predefined options in a single forward pass per read. Download the weights to run text classification or agent routing in your own environment, adapt the model through post-training, or try a hosted NVFP4 endpoint.",
    sources: [s.nvidia, s.bf16, s.nvfp4, s.hosted, s.nemotronIndex],
    pricing: [{provider: "DeepInfra", region: "DeepInfra", mode: "Third-party NVFP4 hosting · self-hosting costs vary", currency: "USD", inputPerMillion: 0.042, decisionOnly: true, accessedAt: decisionChecked, source: s.hosted}],
  },
];
