import {textBilling} from "./text-billing";
import {upgradeSources} from "./astra-upgrades";
import type { ModelRecord, Source } from './catalog';

export const decemberChecked = '2026-12-12';
const source = (label: string, url: string): Source => ({ label, url, accessed: decemberChecked });
export const decemberSources = {
  astra: source('OpenAI GPT-6.3 Astra API specifications and pricing', 'https://developers.openai.com/api/docs/models/gpt-6.3-astra'),
  launch: source('OpenAI GPT-6.3 Astra announcement and reported evaluations', 'https://openai.com/index/introducing-gpt-6-3-astra/'),
  fable: source('Anthropic Claude Fable 5.2 API overview and pricing', 'https://platform.claude.com/docs/en/models/fable-5-2/overview'),
  fableProduct: source('Anthropic Claude Fable product and channel pricing', 'https://www.anthropic.com/claude/fable'),
};
export const astra63Model: ModelRecord = {
  slug: 'gpt-6-3-astra', name: 'GPT-6.3 Astra', provider: 'OpenAI', modelId: 'gpt-6.3-astra',
  releaseDate: '2026-12-11 (API availability)', openWeights: false, contextTokens: 1050000,
  availabilityStatus: 'Listed in OpenAI API documentation; verify account access',
  summary: 'GPT-6.3 Astra supports text, image and audio input and text output. Standard API rates are $8 input / $40 output per million at up to 272K input tokens; longer requests have a different full-request tariff.',
  sources: [decemberSources.astra, decemberSources.launch, upgradeSources.changelog, upgradeSources.migration],
  pricing: [{ provider: 'OpenAI', region: 'OpenAI API', currency: 'USD', mode: 'Standard API, input ≤272,000 tokens', accessedAt: decemberChecked, inputPerMillion: textBilling.astra.short[0], outputPerMillion: textBilling.astra.short[4], note: 'Cached input $0.40/M; 30-minute writes $10/M; 12-hour writes $20/M. Above 272,000 input tokens, the entire request costs $16/M input, $0.80/M cached input, $60/M output; writes $20/$40 per million for 30 minutes/12 hours.', source: decemberSources.astra }],
  modality: 'Text, image and audio input; text output', licenseAndWeights: 'Closed weights',
  accessAndDeployment: 'OpenAI API: Chat Completions, Responses and Batch',
};
export const fableStandardTextRates = { input: 8, cacheRead: 0.20, output: 40 } as const;
export const refreshedFable: ModelRecord = {
  slug: 'fable-5-2', lifecycle: 'Current', name: 'Claude Fable 5.2', provider: 'Anthropic', modelId: 'claude-fable-5-2',
  releaseDate: '2026-11-09', openWeights: false, contextTokens: 1000000,
  availabilityStatus: 'Active (latest) in the checked Claude API overview',
  summary: 'Claude Fable 5.2 uses adaptive thinking, always on, with high effort by default. Standard API input/output is $8/$40 per million, with default 1M context, 128K output and $0.20/M cache reads.',
  sources: [decemberSources.fable, decemberSources.fableProduct, decemberSources.launch],
  pricing: [{ provider: 'Anthropic', region: 'Claude API', currency: 'USD', mode: 'Standard API', accessedAt: decemberChecked, inputPerMillion: fableStandardTextRates.input, outputPerMillion: fableStandardTextRates.output, note: `Cache reads $${fableStandardTextRates.cacheRead.toFixed(2)}/M; 5-minute writes $10/M; 1-hour writes $16/M. Fast input/output $16/$80 per million; US-only processing multiplier 1.1×. Channel and mode conditions apply.`, source: decemberSources.fable }],
  modality: 'Text and image input; text output', licenseAndWeights: 'Closed weights',
  accessAndDeployment: 'Claude API and documented cloud channels; subscription access is separate from API rates',
};
export const astraFableComparison = {
  slug: 'fable-5-2-vs-gpt-6-3-astra', a: 'fable-5-2', b: 'gpt-6-3-astra',
  verdict: 'At up to 272K Astra input tokens, both list Standard $8/$40 input/output rates per million. Fable lists lower cached-read pricing; Astra supports audio input. Above 272K Astra input tokens its entire-request tariff rises. Choose using your integration, retention requirements and measured workload success; the published evaluation rows do not establish a controlled quality winner.',
} as const;
export const decemberModelSeo = {
  'gpt-6-3-astra': {
    title: 'GPT-6.3 Astra: API Pricing, Specs & Benchmarks',
    h1: 'GPT-6.3 Astra: API pricing, specifications and benchmarks',
    description: 'GPT-6.3 Astra API pricing, context limits, supported inputs and published benchmarks. Check its specs, evidence and comparison with Claude Fable 5.2.',
  },
};
export const astraFableSeo = {
  title: 'Claude Fable 5.2 vs GPT-6.3 Astra: Price & Benchmarks', h1: 'Claude Fable 5.2 vs GPT-6.3 Astra',
  description: 'Compare Claude Fable 5.2 and GPT-6.3 Astra on API pricing, context and published benchmark results. See what is directly comparable and what remains unverified.',
  subtitle: 'Exact models, native API conditions and OpenAI-published evaluation rows, checked December 12, 2026.',
};
export const astraFableResults = [
  { test: 'Terminal-Bench 4.1', astra: '67.3%', fable: '65.8%' },
  { test: 'AA Intelligence Index v5.0.2', astra: '64.0 index points', fable: '64.8 index points' },
] as const;
