import Link from "next/link";
import { ergoBenchmarks, ergoSources as sources } from "@/lib/models/ergo";

export function ErgoDetails({ comparison = false }: { comparison?: boolean }) {
  return <>
    <section>
      <h2>{comparison ? "Task choices and their limits" : "Tasks, capabilities and constraints"}</h2>
      <p>Ergo accepts and produces text. It always reasons at a fixed effort, so a simple task may consume more output tokens than expected. Its exact context window is 1,048,576 tokens and maximum output is 131,072 tokens. {comparison && " Opus 5.5 accepts text and images, produces text, and documents a 1M context and 128K maximum output."}</p>
      {comparison ? <p>For repetitive text coding or a workflow requiring downloadable weights, start evaluating Ergo against your own correctness checks. For screenshots, image-based requirements or difficult long-horizon changes, evaluate Opus. Amazon's reported rows below inform the latter choice, with the limitations shown alongside them. Compare successful completed tasks and integration requirements before switching.</p> : <p>Evaluate Ergo for coding agents that can run tests and verify their changes. Fixed reasoning consumes output tokens even on simple tasks. Screenshots, images and diagrams need a different input-capable model. Downloadable weights allow a deployment assessment under the stated license, with responsibility for operating and safeguarding the runtime.</p>}
      <p><a href={sources.aws.url}>AWS exact-model specifications</a> · checked {sources.aws.accessed}. <a href={sources.weights.url}>Amazon FMR fixed reasoning and limitations</a> · checked {sources.weights.accessed}.{comparison && <> <a href={sources.opus.url}>Opus 5.5 specifications and supported inputs</a> · checked {sources.opus.accessed}.</>}</p>
    </section>
    {comparison && <><section>
      <h2>Standard API cost for the same token counts</h2>
      <p>100,000 uncached input tokens and 10,000 billed output tokens cost Ergo Global USD $0.13 (0.1 × $1 + 0.01 × $3), Ergo US USD $0.143 (0.1 × $1.10 + 0.01 × $3.30), or Opus Standard USD $0.60 (0.1 × $4 + 0.01 × $20). The Global difference is $0.47, about 78.3% lower for these fixed token counts. Reasoning length, tokenization, retries, tool charges, caching and taxes can change the total. This example does not measure cost per successful task.</p>
      <p>Use Bedrock profile <code>global.amazon.ergo-1.0</code> for the Global rate or <code>us.amazon.ergo-1.0</code> for the US rate; the model ID is <code>amazon.ergo-1.0</code>. In-Region inference is unavailable. Ergo Standard, Flex and Batch list the same token rates. Global cache read/write rates are $0.03/$1.25 per million, with a 30-minute cache TTL; US cache read/write rates are $0.033/$1.375.</p>
      <p>Opus Standard costs $4/$20 per million input/output tokens, cache reads $0.20, five-minute writes $5 and one-hour writes $8. Opus Batch is $2/$10 and Fast is $8/$40. These separate modes do not change Ergo's own listed Batch rate. AWS reports over 400 output tokens per second for Ergo and up to 2,200 in Turbo limited preview, whose pricing is unannounced. These are owner-reported figures without a matched Opus speed measurement.</p>
      <p><a href={sources.aws.url}>Bedrock channels, tiers and cache pricing</a> · checked {sources.aws.accessed}. <a href={sources.opusPricing.url}>Claude channel and cache pricing</a> · checked {sources.opusPricing.accessed}. <Link href="/llm-pricing">All dated price snapshots</Link>.</p>
    </section>
    <section>
      <h2 id="amazon-reported-results">Amazon-reported Ergo and Opus results</h2>
      <p>Published December 1, 2026 by Amazon, checked December 3. These four exact-model rows use unmarked cells in Amazon's table, meaning Amazon's runs. Pairvu has not independently reproduced them. Full matching of harness/agent revision, effort, token budgets and task traces is not established by the checked page, so the numbers cannot establish an equal-compute ranking.</p>
      <div className="table-wrap"><table className="model-table"><thead><tr><th>Test</th><th>Metric</th><th>Ergo 1.0</th><th>Opus 5.5</th></tr></thead><tbody>{ergoBenchmarks.map(row => <tr key={row.test}><th>{row.test}</th><td>{row.metric}</td><td>{row.ergo}%</td><td>{row.opus}%</td></tr>)}</tbody></table></div>
      <p>DeepSWE and the internal FMR-Bench tasks cover different workloads. Terminal-Bench Science 0.1 is separate from Terminal-Bench 4.0. No scores are added together, and no CursorBench 4.0/4.1 score is substituted here. <a href={sources.launch.url}>Original Amazon evaluation table and attribution</a> · checked {sources.launch.accessed}.</p>
    </section>
    </>}
    {!comparison && <section>
      <h2>Weights, license and self-hosting</h2>
      <p>The mixture-of-experts model has 1.1T total and 55B active parameters. Published downloads are MXFP4 626 GB, MXFP8 1.17 TB and BF16 2.22 TB. These are download sizes, not sufficient GPU-memory or runtime requirements. SGLang and vLLM are documented; the card directs Transformers inference or fine-tuning to BF16. Runtime memory, serving capacity and infrastructure cost require a deployment-specific assessment.</p>
      <p>The Amazon Ergo Open-Weights License permits use subject to its terms and acceptable-use policy. Section 3 requires a separate agreement for Model-as-a-Service businesses when the licensee and affiliates exceed USD 20 million aggregate gross revenue during any consecutive 12 months. Its stated exceptions include internal use, research and non-MaaS commercial activity, including product features outside a MaaS business. This is a custom weight license, with conditions distinct from MIT or Apache-2.0.</p>
      <p>The knowledge-cutoff sources disagree. AWS lists May 2026, while the Amazon FMR model card lists June 2026. Pairvu retains both attributed values pending clarification. Neither date is used to infer a capability advantage.</p>
      <p><a href={sources.weights.url}>Download sizes, runtime support and model-card cutoff</a> · checked {sources.weights.accessed}. <a href={sources.license.url}>License and Section 3 exceptions</a> · checked {sources.license.accessed}. <a href={sources.aws.url}>AWS cutoff and channel specifications</a> · checked {sources.aws.accessed}.</p>
    </section>}
    {!comparison && <section><h2>Reported evaluations</h2><p>Amazon published coding, science and internal long-horizon results on December 1, checked December 3. Pairvu has not reproduced these runs. See the <Link href="/compare/ergo-vs-opus#amazon-reported-results">four exact Ergo and Opus rows with metric definitions and evidence limits</Link>; the checked report does not establish a fully matched harness and compute budget.</p><p><a href={sources.launch.url}>Original Amazon launch table</a> · checked {sources.launch.accessed}.</p></section>}
    <section>
      <h2>{comparison ? "Ergo vs Opus questions" : "Amazon Ergo questions"}</h2>
      {comparison ? <>
        <h3>Does Ergo's lower token price make every task cheaper?</h3><p>No. The example fixes token counts. Fixed reasoning, retries and different completion quality can change cost per successful task.</p>
        <h3>Which model should read a screenshot?</h3><p>Opus supports image input. Ergo 1.0 is text-only; it cannot directly inspect the screenshot.</p>
        <h3>Do these results prove an overall winner?</h3><p>No. Amazon's reported outcomes differ across tasks and the checked report does not establish a fully matched compute and agent configuration.</p>
      </> : <>
        <h3>Can I download Ergo and use it commercially?</h3><p>Weights are downloadable under Amazon's custom license. Review its acceptable-use terms and MaaS threshold and exceptions before deployment.</p>
        <h3>Can I turn reasoning off or use images?</h3><p>This release is text-only and always reasons at fixed effort. An output-token budget is not a switch to disable reasoning.</p>
        <h3>Does the 626 GB download define my hardware budget?</h3><p>No. Precision, runtime, context length, concurrency and serving configuration affect required memory and cost.</p>
      </>}
      <p><Link href="/models/amazon-ergo">Amazon Ergo 1.0 profile</Link> · <Link href="/models/claude-opus-5-5">Claude Opus 5.5 profile</Link> · <Link href="/compare/ergo-vs-opus">Ergo vs Opus comparison</Link></p>
    </section>
  </>;
}
