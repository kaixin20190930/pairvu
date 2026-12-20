import Link from "next/link";
import { ComparisonActions } from "./ComparisonActions";
import { IdentityFacts } from "./IdentityFacts";
import { channelText, type CatalogEntry } from "@/lib/models/identity";
import { modelMap, priceText } from "@/lib/models/catalog";
import { decisionChecked, decisionPair, decisionPairSeo, decisionSeo, decisionSources as s, geminiDecision, nemotronDecision } from "@/lib/models/decision-models";
import { SourceList } from "./SourceList";

const decisionModels = [modelMap.get(geminiDecision)!, modelMap.get(nemotronDecision)!];
const [google, nvidia] = decisionModels;
const googleRate = google.pricing[0].inputPerMillion!.toFixed(2);
const hostedRate = nvidia.pricing[0].inputPerMillion!;
const pairPath = `/compare/${decisionPair.slug}`;
const indexSource = "https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index";

function CostTable({ models }: { models: CatalogEntry[] }) {
  return <>
    <p>Illustrative USD costs for equal volumes of billable tokens. Providers can count tokens and reuse shared input differently. Compare the actual bill per correct decision before choosing a service.</p>
    <div className="table-wrap"><table className="model-table">
      <thead><tr><th>Monthly tokens</th>{models.map(m => <th key={m.slug}><a href={m.pricing[0].source.url}>{m.pricing[0].provider}</a> · {m.name}</th>)}</tr></thead>
      <tbody>{[1, 100, 1000].map(millions => <tr key={millions}><th scope="row">{millions === 1000 ? "1B" : millions + "M"}</th>
        {models.map(m => <td key={m.slug}>${(millions * m.pricing[0].inputPerMillion!).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 })}</td>)}
      </tr>)}</tbody>
    </table></div>
  </>;
}

function Benchmark({ models }: { models: CatalogEntry[] }) {
  return <section id="decision-index">
    <h2>Artificial Analysis Decision Index</h2>
    <p>The <a href={indexSource}>v2.1 index</a> evaluates structured judgments across tasks including document analysis and tool selection. These third-party index points describe the tested configurations. Pairvu has not rerun the evaluation.</p>
    <div className="table-wrap"><table className="model-table">
      <thead><tr><th>Model</th><th>Index points</th><th>Configuration</th></tr></thead>
      <tbody>
        {models.includes(google) && <tr><th scope="row">{google.name}</th><td><a href={s.geminiIndex.url}>79</a></td><td>Google hosted model. Hardware and precision unverified.</td></tr>}
        {models.includes(nvidia) && <tr><th scope="row">{nvidia.name}</th><td><a href={s.nemotronIndex.url}>66</a></td><td>DeepInfra pre-release endpoint · <a href={s.nvfp4.url}>NVFP4 throughput mode</a></td></tr>}
      </tbody>
    </table></div>
    <p>Checked {decisionChecked}. A score on the index cannot predict your error rate. Test the same labeled cases and track mistakes at your chosen confidence threshold.</p>
  </section>;
}

function Faq({ items }: { items: [string, string][] }) {
  return <section><h2>Frequently asked questions</h2>{items.map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}</section>;
}

function GeminiDetails() {
  return <>
    <h2>Specifications and API access</h2>
    <p>Use the <a href={s.specs.url}>Decisions API</a> for 1 to 1,000 questions about the same text, images, audio, video or PDF. Choose yes/no (<code>noul</code>), multiple choice (<code>choice</code>) or rubric scoring (<code>score</code>). Each returns calibrated probabilities with zero generated output tokens.</p>
    <p>Google Cloud lists this model in Preview. The US and EU endpoints carry no data residency commitment during Preview, including Priority PayGo. Check your data policy before sending sensitive files.</p>
    <h2>Pricing and cost examples</h2>
    <p><a href={s.pricing.url}>Google AI Studio</a> lists a free tier and standard paid input at ${googleRate} per million tokens. A request pays once for shared content, plus each question’s instructions, criteria and formatting. Output carries no charge. The Batch API is unsupported.</p>
    <CostTable models={[google]}/>
    <p>For example, 2,000 shared tokens plus ten questions of 50 tokens each, including formatting, total 2,500 billed tokens per request. One million such requests would cost ${2500 * Number(googleRate)} at the standard rate.</p>
    <Benchmark models={[google]}/>
    <h2>When should you use it?</h2>
    <p>Start here to flag missing fields in scanned invoices, classify large queues against fixed criteria or avoid operating your own inference servers. For a written explanation or original draft, consider a generative model such as <Link href="/models/gemini-4-carbon">Gemini 4 Carbon</Link>.</p>
    <Faq items={[
      ["What is Gemini Decision 2 used for?", "Use it to classify content, judge relevance or score a document against a rubric."],
      ["How much does Gemini Decision 2 cost?", `The standard paid tier charges $${googleRate} per million input tokens, including the questions.`],
      ["Does Gemini Decision 2 generate text?", "No. It scores defined outcomes and generates zero output tokens."],
      ["How many questions can one request include?", "Up to 1,000, provided all content and questions fit the 262,144-token limit."],
      ["Can Gemini Decision 2 run locally?", "Google lists hosted access. Downloadable weights have not been published in the cited materials."],
    ]}/>
  </>;
}

function NemotronDetails() {
  return <>
    <h2>Model specifications</h2>
    <p>The <a href={s.bf16.url}>dense Ministral 3 transformer</a> uses bidirectional attention. Its 131,072-token limit per read includes state, instructions, candidate options and template tokens. Each question has its own read by default. A server can impose a smaller limit.</p>
    <h2>BF16 vs NVFP4</h2>
    <div className="table-wrap"><table className="model-table">
      <thead><tr><th>Checkpoint</th><th>Weights alone</th><th>Hardware and intended use</th></tr></thead>
      <tbody>
        <tr><th scope="row"><a href={s.bf16.url}>BF16 weights</a></th><td>About 17 GB</td><td>NVIDIA Ampere or newer. Start here to evaluate adaptation or deployment without FP4 compression.</td></tr>
        <tr><th scope="row"><a href={s.nvfp4.url}>NVFP4 weights</a></th><td>About 7.09 GB</td><td>NVIDIA Blackwell for native FP4. Evaluate compressed weights for high-throughput inference.</td></tr>
      </tbody>
    </table></div>
    <p>Allow extra GPU memory for the serving framework, sequence length and concurrent requests. Weight size alone cannot establish minimum VRAM.</p>
    <h2>License and commercial deployment</h2>
    <p>Both released checkpoints use OpenMDW License Agreement 1.1. For commercial deployment, review the <a href={s.nvfp4.url + "/blob/main/LICENSE"}>LICENSE</a> and retain the copyright and model-origin attributions in the <a href={s.nvfp4.url + "/blob/main/NOTICE"}>NOTICE</a>. The <a href={s.bf16.url}>model card</a> separately identifies the NVIDIA Nemotron Open Model License for the Diffusion ancestor and Apache 2.0 for the underlying Ministral model.</p>
    <h2>Hosted pricing vs self-hosting</h2>
    <p><a href={s.hosted.url}>DeepInfra</a> quotes ${hostedRate} per million tokens for third-party NVFP4 hosting. NVIDIA has no universal self-hosting rate. Budget for GPU time, utilization and operations. For short pilots, benchmark the hosted endpoint before committing hardware.</p>
    <Benchmark models={[nvidia]}/>
    <h3>Separate evaluation · Decision Index 0.4.1</h3>
    <p>The <a href={s.nvfp4.url}>NVIDIA model card</a> reports a full score of 56.53 in NVFP4 throughput mode on one RTX PRO 6000. This evaluation uses its own scoring method. Keep the two results separate.</p>
    <Faq items={[
      ["Is Nemotron 3.5 Decision open weight?", "Yes. NVIDIA publishes both checkpoints under OpenMDW 1.1."],
      ["Can Nemotron 3.5 Decision run locally?", "Yes. Download a compatible checkpoint and reserve memory for your target workload."],
      ["How much GPU memory does it require?", "Allow more than the roughly 17 GB for BF16 or 7.09 GB for NVFP4 weights. Measure peak use at your intended concurrency."],
      ["What is the difference between BF16 and NVFP4?", "NVFP4 reduces weight storage and uses native FP4 on Blackwell. BF16 supports a broader range of NVIDIA GPUs."],
      ["Is a hosted API available?", "Yes. DeepInfra serves the NVFP4 checkpoint under its own pricing and access terms."],
    ]}/>
  </>;
}

export function DecisionProfile({ model }: { model: CatalogEntry }) {
  const gemini = model.slug === geminiDecision;
  const alternative = gemini ? nvidia : google;
  return <main className="model-shell" style={{ overflowWrap: "anywhere" }}>
    <Link href="/models">← All models</Link>
    <p className="eyebrow">Decision model · checked {decisionChecked}</p>
    <h1>{decisionSeo[gemini ? geminiDecision : nemotronDecision].h1}</h1>
    <p className="lede">{model.summary}</p>
    <p><Link className="primary-link-button" href={`/compare?replacement=${model.id}#tasks`}>Find a replacement for {model.name}</Link></p>
    <dl className="stat-grid">
      <IdentityFacts model={model}/>
      <div><dt>Release</dt><dd><a href={model.sources[0].url}>{model.releaseDate}</a></dd></div>
      <div><dt>Access</dt><dd>{model.lifecycle} · {model.availabilityStatus}</dd></div>
      <div><dt>{gemini ? "API model ID" : "Checkpoint family"}</dt><dd>{model.modelId}</dd></div>
      <div><dt>Maximum input</dt><dd>{model.contextTokens?.toLocaleString("en-US") ?? "Not disclosed"} tokens</dd></div>
      <div><dt>Parameters</dt><dd>{model.parameters ?? "Undisclosed"}</dd></div>
      <div><dt>Inputs and outputs</dt><dd>{model.modality}</dd></div>
    </dl>
    {gemini ? <GeminiDetails/> : <NemotronDetails/>}
    <h2>Related comparisons and pricing</h2>
    <div className="pill-links">
      <Link href={pairPath}>{decisionPairSeo.title}</Link>
      <Link href={`/models/${alternative.slug}`}>{alternative.name}</Link>
      <Link href="/llm-pricing">API pricing</Link>
      <Link href="/benchmarks">Benchmarks</Link>
    </div>
    <SourceList sources={model.sources}/>
  </main>;
}

export function DecisionComparison() {
  const rows: [string, (model: CatalogEntry) => string | undefined][] = [
    ["Developer · family", m => m.developer.name + " · " + m.family.name],
    ["Channels", channelText],
    ["Released", m => m.releaseDate],
    ["Model or family", m => m.modelId],
    ["Parameters", m => m.parameters ?? "Undisclosed"],
    ["Maximum input", m => m.contextTokens?.toLocaleString("en-US") ?? "Not disclosed" + " tokens"],
    ["Inputs and outputs", m => m.modality],
    ["Access", m => m.lifecycle + " · " + m.availabilityStatus],
    ["Hosted pricing", m => priceText(m.pricing[0])],
    ["Local weights", m => m.openWeights ? "OpenMDW 1.1 · BF16 and NVFP4" : "No published weights"],
  ];
  return <main className="model-shell">
    <Link href="/compare">← All comparisons</Link>
    <p className="eyebrow">Decision models · checked {decisionChecked}</p>
    <h1>{decisionPairSeo.h1}</h1>
    <h2>Which decision model should you choose?</h2>
    <p className="lede">{decisionPair.verdict}</p>
    <p>Google offers an official hosted API for a quick rollout. For text tasks, an existing GPU fleet may make local inference practical. Check memory at peak load and include operator time in your budget.</p>
    <ComparisonActions entries={decisionModels}/>
    <h2>Side-by-side specifications</h2>
    <div className="table-wrap"><table className="model-table">
      <thead><tr><th>Fact</th>{decisionModels.map(m => <th key={m.slug}><Link href={`/models/${m.slug}`}>{m.name}</Link></th>)}</tr></thead>
      <tbody>{rows.map(([label, render]) => <tr key={label}><th scope="row">{label}</th>{decisionModels.map(m => <td key={m.slug}>{render(m)}</td>)}</tr>)}</tbody>
    </table></div>
    <Benchmark models={decisionModels}/>
    <h2>API pricing and deployment costs</h2>
    <CostTable models={decisionModels}/>
    <p>For <Link href={`/models/${nemotronDecision}`}>self-hosted Nemotron</Link>, divide monthly infrastructure and operations costs by monthly processed tokens and multiply by one million. Low utilization raises the unit cost. Check <Link href="/llm-pricing">hosted quotes and conditions</Link> before reserving GPUs.</p>
    <h2>Three workload scenarios</h2>
    <h3>Multimodal invoice review</h3>
    <p>Try Gemini directly on scans and PDFs. Check how often it misses a required field on difficult layouts before adding a separate vision pipeline.</p>
    <h3>Internal ticket classification</h3>
    <p>When text must stay on company infrastructure, evaluate local Nemotron. Verify that logging and monitoring also keep ticket contents inside the boundary.</p>
    <h3>High-volume agent routing</h3>
    <p>Replay the same labeled requests against both options. Measure correct routes, tail latency, retries and cost per correct route. Count the cost of unnecessary escalations to larger models.</p>
    <Faq items={[
      ["Which model is cheaper?", "DeepInfra quotes a lower token rate for Nemotron. Effective cost depends on token counting, retries, accuracy and hosting overhead."],
      ["Which model supports images and video?", "Gemini accepts both directly. The published Nemotron inputs are text or JSON."],
      ["Can I run either model on my own GPU?", "NVIDIA publishes local weights. Google documents hosted access only."],
      ["Which model has the higher Decision Index score?", "Gemini scored higher in the cited Artificial Analysis snapshot. Validate the difference on your own tasks."],
      ["Can these models replace a general-purpose chatbot?", "Both score defined options. Choose a generative model for open-ended conversation or written explanations."],
    ]}/>
    <SourceList sources={decisionModels.flatMap(m => m.sources)}/>
  </main>;
}
