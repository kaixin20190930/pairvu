import Link from "next/link";
import { modelMap, priceText } from "@/lib/models/catalog";
import { comparisonChecked, comparisonExample, decemberComparisons, decemberComparisonSources as sources } from "@/lib/models/december-comparisons";
import { textBilling } from "@/lib/models/text-billing";

function MigrationChecks() {
  return <section><h2>Migration checklist before changing traffic</h2>
    <ul>
      <li>Verify Opus 5.6 eligibility: 30-day retention or an eligible ZDR arrangement. Some Legacy ZDR organizations require approval or terms acceptance; eligibility is not universal. <a href={sources.migration.url}>Retention migration requirements</a>.</li>
      <li>Preserve complete thinking and assistant history. Review edits to earlier turns, tools and sampling settings against the current guide; do not assume an old request is compatible. <a href={sources.migration.url}>Request and history changes</a>.</li>
      <li>Freeze representative inputs, tools, effort, output limits and judging. Record failed deliveries, retries, review time and accepted results separately before any rollout. Keep a tested fallback.</li>
    </ul>
  </section>;
}

function WorkedExample({ a, b, input, output }: { a: string; b: string; input: number; output: number }) {
  return <p>{input.toLocaleString("en-US")} uncached input + {output.toLocaleString("en-US")} billed output tokens: {modelMap.get(a)!.name} <strong>USD{comparisonExample(modelMap.get(a)!, input, output).toFixed(2)}</strong>; {modelMap.get(b)!.name} <strong>USD{comparisonExample(modelMap.get(b)!, input, output).toFixed(2)}</strong>. Standard text-token arithmetic only; cache writes, tools, retries and taxes are excluded. Equal quantities do not establish equal tokenization or task success.</p>;
}

export function ActiveLegacyOpus() {
  return <section><h2>Active Legacy: retain availability while validating migration</h2>
    <p>Opus 5.5 remains callable as <code>claude-opus-5-5</code> at USD4 input / 20 output per million Standard tokens. It is a previous generation, excluded from the directory’s Latest filter, not retired or automatically forwarded. The stated retirement boundary is not sooner than September 22, 2027; this is not a shutdown date. <a href={sources.legacy.url}>Current lifecycle evidence</a> · checked {comparisonChecked}.</p>
    <p>Keep 5.5 while retention, integration or validation constraints remain unresolved. Its historical benchmark records still describe 5.5; they do not become 5.6 results. <Link href="/compare/claude-opus-5-6-vs-claude-opus-5-5">Review same-price migration to Opus 5.6</Link>.</p>
    <MigrationChecks/>
  </section>;
}

export function DecemberComparisonDetails({ slug }: { slug: string }) {
  const pair = decemberComparisons.find(pair => pair.slug === slug);
  if (!pair) return null;
  const legacy = pair.b === "claude-opus-5-5", sonnet = pair.b === "claude-sonnet-5-6";
  return <>
    <section><h2>{legacy ? "Same Standard price, different migration decision" : sonnet ? "Task fit: test the premium against accepted work" : "Choose by workflow, input formats and data constraints"}</h2>
      {legacy ? <>
        <p>For a new integration, evaluate 5.6 when retention and compatibility checks pass. For an established 5.5 workflow, retain the old ID until a controlled replay supports switching. Both remain active; Legacy identifies generation rather than unavailability. Changing the ID is explicit, with no documented automatic upgrade from 5.5.</p>
        <p>The API IDs are <code>claude-opus-5-6</code> and <code>claude-opus-5-5</code>. Each documents a nominal 1M context and 128K Standard output cap; input and output must fit the shared request budget. Larger Batch output features are separate and are not assumed here.</p>
      </> : sonnet ? <>
        <p>For frequent local edits, extraction or short tool steps, test Sonnet’s field accuracy and retry rate first. For a long engineering or review workflow, test whether Opus reduces failures, tool loops or human correction enough to justify its price. These are Pairvu evaluation suggestions, not measured quality findings.</p>
        <p>Use exact IDs <code>claude-opus-5-6</code> and <code>claude-sonnet-5-6</code>. Both list a nominal 1M context and 128K output ceiling with text/image input and text output. Account limits and actual combined request acceptance still need verification; a nominal context is not an extra independent output allowance.</p>
      </> : <>
        <p>An existing Messages integration should budget for a separate Responses integration before switching to Astra. Inspect input formats, tool schemas and error handling instead of mapping fields by name. Astra accepts text, images and audio; video understanding is a tool capability, not a claim of native video input. Both return text; consumer subscriptions are outside these API quotes.</p>
        <p>Opus lists nominal 1M shared context and 128K output. Astra lists 1,050,000 context, maximum input 922,000 and output 128,000. These are separate constraints: passing one does not guarantee acceptance by the others. No calls were made for this article.</p>
      </>}
    </section>
    <section><h2>Standard prices and worked arithmetic</h2>
      <ul>{[pair.a, pair.b].map(id => <li key={id}><Link href={`/models/${id}`}>{modelMap.get(id)!.name}</Link> · {priceText(modelMap.get(id)!.pricing[0])}</li>)}</ul>
      {legacy && <p>Both Opus versions: USD4 uncached input / 0.20 cached read / 20 output, with five-minute writes 5 and one-hour writes 8 per million tokens. Batch base input/output are half Standard; Fast, regional and cloud conditions are separate. Equal rates do not make migration free.</p>}
      {sonnet && <p>Opus cache reads / five-minute writes / one-hour writes cost USD0.20 / 5 / 8 per million. Sonnet costs USD0.10 / 2.50 / 4. Batch base input/output are half Standard; inspect cache and mode conditions separately. Twice the token price is not twice the cost per successful task: reasoning, returned length, tool usage, retries and human review can differ.</p>}
      <WorkedExample a={pair.a} b={pair.b} input={100_000} output={10_000}/>
      {!legacy && !sonnet && <>
        <WorkedExample a={pair.a} b={pair.b} input={300_000} output={100_000}/>
        <p>Astra’s threshold uses total billed input categories. Exactly 272,000 stays in the short tier; 272,001 makes the entire request long-context. The long example is 0.3 × USD16 + 0.1 × USD60 = USD10.80, not a premium just on the excess. Opus is 0.3 × USD4 + 0.1 × USD20 = USD3.20.</p>
        <p>Astra Standard short/long input, cached read and output per million are {textBilling.astra.short[0]}/{textBilling.astra.long[0]}, {textBilling.astra.short[1]}/{textBilling.astra.long[1]} and {textBilling.astra.short[4]}/{textBilling.astra.long[4]} USD. Its 30-minute writes cost {textBilling.astra.short[2]}/{textBilling.astra.long[2]}, and 12-hour writes {textBilling.astra.short[3]}/{textBilling.astra.long[3]}. Opus uses five-minute / one-hour retention at USD5/8, with USD0.20 reads. These retention tiers cannot be interchanged. <a href={sources.astra.url}>Astra billing details</a>.</p>
      </>}
    </section>
    {sonnet ? <section><h2>Access and an evaluation plan, not results</h2>
      <p>Check each model’s account access and request settings. Opus requires 30-day retention or eligible ZDR; do not infer that Opus-specific admission requirement for Sonnet. Both use adaptive thinking. Verify the current model-specific guidance before reusing tools, history or sampling parameters.</p>
      <p>Freeze input, tool permissions, output budget, effort and rubric. Compare accepted tasks / attempted tasks, newly introduced failures, latency, all-attempt cost and review effort. Include reasoning and retries once in the bill. This article supplies no outcome cells because Pairvu has not run this pair.</p>
    </section> : <MigrationChecks/>}
    {!legacy && !sonnet && <section><h2>Cross-provider migration limits</h2><p>Review Responses reasoning parameters separately from Claude thinking history, convert tool schemas deliberately and test image/audio formats and error recovery. Verify each provider’s retention terms for your account; a cache TTL is not a general data-retention guarantee. No account eligibility, production compatibility or quality result is established by this price illustration.</p></section>}
    <section><h2>Frequently asked questions</h2>
      {legacy ? <>
        <h3>Has Opus 5.5 shut down?</h3><p>No. It remains active Legacy, selectable by its own ID.</p>
        <h3>Is this a free upgrade because the rates match?</h3><p>No. Output length, reasoning, retries, integration and validation costs can change.</p>
        <h3>Can every ZDR organization switch directly?</h3><p>No. Check model eligibility; some Legacy ZDR arrangements need approval or terms acceptance.</p>
        <h3>Will keeping the old ID upgrade it automatically?</h3><p>No such forwarding is established. An explicit migration and validation are required.</p>
      </> : sonnet ? <>
        <h3>Can I swap IDs in the same API?</h3><p>The IDs belong to the Claude API, but that does not guarantee all existing request settings or histories remain accepted.</p>
        <h3>Why not always choose the cheaper model?</h3><p>Failures, retries and review effort can outweigh a lower token price; measure accepted work.</p>
        <h3>Which outcomes remain unknown?</h3><p>Pairvu has no paired success, latency or real task-cost results for these exact versions.</p>
      </> : <>
        <h3>Is the long-context premium marginal?</h3><p>No. Above 272,000 input tokens, Astra applies the long rates to the whole request.</p>
        <h3>Does the lower listed token price prove a winner?</h3><p>No. Actual token counts, caching, tools and qualification can differ.</p>
        <h3>Can a consumer subscription cover these calls?</h3><p>These are API tariffs; verify API billing separately from app subscriptions.</p>
      </>}
    </section>
    <p className="note">Official specifications and price arithmetic checked {comparisonChecked}. Pairvu recommendations above are evaluation conditions. No matched-harness quality, latency, reliability or cost-per-success winner has been established for this pair.</p>
    <section><h2>Article sources · checked {comparisonChecked}</h2><ul>{[sources.opus, sources.pricing, ...(legacy ? [sources.legacy, sources.migration] : sonnet ? [sources.sonnet, sources.migration] : [sources.astra, sources.migration])].map(source => <li key={source.url}><a href={source.url}>{source.label}</a> · checked {source.accessed}</li>)}</ul></section>
  </>;
}
