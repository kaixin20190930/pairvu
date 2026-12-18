import type { ModelRecord, Source } from "./catalog";

const checked = "2026-12-03";
export const ergoSources = {
  aws: { label: "AWS Amazon Ergo-1.0 model card and API pricing", url: "https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html", accessed: checked },
  launch: { label: "Amazon Ergo December 1 launch and evaluation table", url: "https://www.aboutamazon.com/amazon-ergo", accessed: checked },
  license: { label: "Amazon Ergo Open-Weights License", url: "https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html", accessed: checked },
  weights: { label: "Amazon FMR Ergo weights and model card", url: "https://huggingface.co/Amazon-FMR/Ergo", accessed: checked },
  opus: { label: "Anthropic Claude Opus 5.5 exact model overview", url: "https://platform.claude.com/docs/en/models/opus-5-5/overview", accessed: checked },
  opusPricing: { label: "Anthropic API pricing", url: "https://platform.claude.com/docs/en/about-claude/pricing", accessed: checked },
} satisfies Record<string, Source>;

export const ergoModel: ModelRecord = {
  slug: "amazon-ergo", lifecycle: "Current", lifecycleSource: ergoSources.aws, name: "Amazon Ergo 1.0", modelId: "amazon.ergo-1.0",
  artifacts: ["MXFP4", "MXFP8", "BF16"].map(format => ({ format, source: ergoSources.weights })),
  provider: "Amazon", releaseDate: "2026-12-01", openWeights: true,
  parameters: "1.1T total / 55B active", contextTokens: 1048576,
  availabilityStatus: "Active on Amazon Bedrock Global and US cross-Region inference; no In-Region inference",
  summary: "Amazon's text-only open-weights model for coding and agentic work. Global cross-Region Standard rates are USD $1 input / $3 output per million tokens; fixed reasoning and a custom license affect the deployment choice.",
  sources: [ergoSources.aws, ergoSources.launch, ergoSources.license, ergoSources.weights],
  pricing: [
    { provider: "Amazon Bedrock", region: "Global cross-Region inference (global.amazon.ergo-1.0)", currency: "USD", mode: "Standard on-demand; Flex and Batch have the same listed rates", accessedAt: checked, inputPerMillion: 1, outputPerMillion: 3, note: "Cache read $0.03/M; cache write $1.25/M with 30-minute TTL. Turbo is limited preview with price unannounced.", source: ergoSources.aws },
    { provider: "Amazon Bedrock", region: "US cross-Region inference (us.amazon.ergo-1.0)", currency: "USD", mode: "Standard on-demand; Flex and Batch have the same listed rates", accessedAt: checked, inputPerMillion: 1.1, outputPerMillion: 3.3, note: "Cache read $0.033/M; cache write $1.375/M with 30-minute TTL.", source: ergoSources.aws },
  ],
  modality: "Text input and output",
  licenseAndWeights: "Amazon Ergo Open-Weights License; custom license with a separate-agreement condition for qualifying Model-as-a-Service operators. Downloadable weights.",
  accessAndDeployment: "Amazon Bedrock Global/US cross-Region profiles; downloadable MXFP4, MXFP8 and BF16 weights with documented SGLang/vLLM support",
};

export const ergoComparison = {
  slug: "ergo-vs-opus", a: "amazon-ergo", b: "claude-opus-5-5",
  verdict: "Evaluate Ergo Global for text-only coding when lower listed token rates and downloadable weights fit the task. Evaluate Opus 5.5 for image inputs and difficult long-horizon work: Amazon's owner-reported comparison shows stronger Opus results on its internal long-horizon and science tasks. These reports do not establish an independently controlled quality or speed ranking.",
};
export const ergoBenchmarks = [
  { test: "DeepSWE", metric: "pass@1", ergo: 74.2, opus: 71.3 },
  { test: "FMR-Bench AI SWE (internal)", metric: "pass@1", ergo: 65.4, opus: 85.3 },
  { test: "FMR-Bench Ultra Long Horizon (internal)", metric: "pass@1", ergo: 20.5, opus: 60.1 },
  { test: "Terminal-Bench Science 0.1", metric: "pass@1", ergo: 21.3, opus: 61.2 },
];
