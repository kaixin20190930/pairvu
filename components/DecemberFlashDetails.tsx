import Link from "next/link";
import { modelMap, priceText } from "@/lib/models/catalog";
import { flashTaskGuidance, hySources, kimiAnnouncement, kimiSources, searchSources } from "@/lib/models/december-flash-intake";
import { tasks, type Task } from "@/lib/models/task-choices";

export function DeepSeekSearch() {
  return <section id="deepseek-search">
    <h2>DeepSeek standalone Search API</h2>
    <p>On December 25, 2026, DeepSeek extended text web search with text-to-image search (<code>text_to_image</code>) and image-to-image search (<code>image_to_image</code>). Results can include images and text. Use the separate <code>/v1/tools/search</code> endpoint.</p>
    <p>Text and image search each cost <strong>USD 0.75 per 1,000 successful requests</strong>. This charge is separate from model inference and excluded from token estimates. Check built-in tool billing separately. The update leaves model versions and inference rates unchanged.</p>
    <p><a href={searchSources.update.url}>Announcement</a> · <a href={searchSources.guide.url}>Search guide</a> · <a href={searchSources.pricing.url}>Pricing</a> · checked {searchSources.pricing.accessed}.</p>
  </section>;
}

export function KimiAnnouncement() {
  const quote = modelMap.get("kimi-k3-2-flash")!.pricing.find(quote => quote.provider === "Kimi API")!;
  return <section id="kimi-k3-2-flash">
    <h2>Current direct Kimi API rates and unverified cache-write fees</h2>
    <p><code>kimi-k3.2-flash</code> is listed in the direct API documentation: {priceText(quote)}. Account balance and tier-based rate limits apply; actual account access and calls are untested. <a href={kimiSources.direct.url}>Direct API guide</a> · checked {kimiSources.direct.accessed}.</p>
    <p>Cache writes are a separate billing category. Default five-minute and optional one-hour TTL are documented, but this review did not confirm Flash write prices. The original announcement listed CNY{kimiAnnouncement.write5m}/{kimiAnnouncement.write1h}; these historical amounts are not current verified rates and are excluded from calculations. Unknown is not zero; no complete total or price winner is reported. <a href={kimiSources.cache.url}>Cache documentation</a> · <a href={kimiSources.pricing.url}>Billing rules</a>.</p>
    <h3>Can these prices establish the cheapest channel?</h3><p>No. OpenRouter retains its separate USD0.30 / 0.006 / 1.20 input / cache-hit / output quote. Currency, request conditions and unverified writes prevent a complete channel comparison.</p>
  </section>;
}

export function HyRoutePricing() {
  const discounts = modelMap.get("hy4-1-flash")!.pricing.filter(quote => quote.provider === "OpenRouter" && !quote.hostedLimits);
  const direct = modelMap.get("hy4-1-flash")!.pricing.find(quote => quote.provider === "Tencent TokenHub")!;
  return <section id="hy4-1-flash">
    <h2>Hy4.1 flash · TokenHub Guangzhou and OpenRouter</h2>
    <p>Tencent TokenHub / Guangzhou call ID <code>hy4-flash</code>: {priceText(direct)}. Cache-write columns show a dash, not a verified zero charge. No Singapore price or native maximum output is inferred. <a href={hySources.tokenhub.url}>Tencent price table</a> · checked {hySources.tokenhub.accessed}.</p>
    <h3>OpenRouter provider discounts</h3>
    <p>USD per million tokens, observed December 26, 2026. Expiry is undisclosed. These rates apply only to the named routes.</p>
    <ul>{discounts.map(quote => <li key={quote.mode}>{priceText(quote)}</li>)}</ul>
    <p><a href={hySources.hosted.url}>OpenRouter rates</a> · <Link href="/models/hy4-1-flash">Model and weight details</Link></p>
  </section>;
}

export function DecemberFlashDetails({ slug }: { slug: string }) {
  const guidance = flashTaskGuidance[slug];
  if (!guidance) return null;
  const kimi = slug === "kimi-k3-2-flash";
  return <>
    {kimi ? <>
      <KimiAnnouncement/>
      <section><h2>Access and capabilities</h2>
        <p>Moonshot AI released Kimi K3.2 Flash on December 25, 2026. Kimi Work, Kimi Code, Kimi.com and the app have staged access. The model accepts text, images and video and returns text. The listed context is 1,048,576 tokens. Parameter count remains unconfirmed. The direct API max_completion_tokens parameter defaults to 131072 and accepts up to 1048576, within the shared context; that is not guaranteed independently available output. <a href={kimiSources.launch.url}>Release announcement</a>.</p>
        <p>On OpenRouter, <code>moonshotai/kimi-k3.2-flash</code> costs USD 0.30 input, 0.006 cached input and 1.20 output per million tokens. Encode video as base64. Reasoning is enabled by default. The one-hour cache tier is unavailable on this route. Account access and actual calls remain untested. <a href={kimiSources.hosted.url}>OpenRouter listing</a>.</p>
        <h3>Can you download the weights?</h3><p>Moonshot AI plans a weight release. Timing, license and deployment conditions remain unconfirmed. Recheck the direct API and weights before switching channels.</p>
        <h3>Direct API compatibility</h3><p>Thinking stays enabled. Select low / medium / high / xhigh / max reasoning_effort (default max), preserve complete assistant messages across turns, and check fixed sampling parameters. Visual content must be an object array using base64 or ms:// file IDs; public image URLs are unsupported. These are documentation checks, not tested requests. <a href={kimiSources.direct.url}>Current request guide</a>.</p>
      </section>
    </> : <section><h2>Weights and hosted access</h2>
      <p>Tencent released Hy4.1 flash on December 24, 2026. The model has approximately 220B total and 12B active parameters, a 1,048,576-token context, text and image inputs and text output. <a href={hySources.launch.url}>Release log</a> · <a href={hySources.weights.url}>Official model card</a>.</p>
      <p>OpenRouter lists <code>tencent/hy4.1-flash</code> with a 1,048,576-token context and 65,536 maximum output tokens on that channel. The list price and the two provider discounts above are USD per million tokens. Each discount applies only to its named OpenRouter route. Expiry is undisclosed. Tencent TokenHub Guangzhou separately documents hy4-flash and CNY rates; that quote does not establish identical request limits or other-region rates. <a href={hySources.hosted.url}>OpenRouter routes</a>.</p>
      <h3>What does local deployment require?</h3><p>The downloadable <code>tencent/Hy4.1-flash</code> weights list the Tencent Hy License. The license text could not be verified. Check the original terms, deployment restrictions and infrastructure costs before use.</p>
      <h3>Which ID should I send?</h3><p>Use hy4-flash only for the documented TokenHub Guangzhou API, tencent/hy4.1-flash on OpenRouter, and tencent/Hy4.1-flash for weights. The Hy4 year-end promotion is not evidence of a Hy4.1 Flash or OpenRouter discount expiry. Actual accounts and license terms remain unverified.</p>
    </section>}
    <section><h2>Task fit and validation priorities</h2>
      <ul>{(Object.keys(tasks) as Task[]).map(task => <li key={task}><strong>{tasks[task].title}</strong> · {guidance[task]}</li>)}</ul>
      <p><Link href="/compare?models=kimi-k3-2-flash,hy4-1-flash">Compare listed facts and channel prices</Link></p>
    </section>
  </>;
}
