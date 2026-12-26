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
  const rates = kimiAnnouncement;
  return <section>
    <h2>Future Kimi API rates · launch pending</h2>
    <p>Moonshot AI announced <code>kimi-k3.2-flash</code> at CNY per million tokens: {rates.input} input, {rates.cachedInput} cache hit, {rates.output} output, {rates.write5m} for five-minute cache writes and {rates.write1h} for one-hour cache writes. These future prices are excluded from current cost calculations and USD comparisons. <a href={rates.source.url}>Kimi API pricing and availability</a> · checked {rates.source.accessed}.</p>
  </section>;
}

export function HyRoutePricing() {
  const discounts = modelMap.get("hy4-1-flash")!.pricing.filter(quote => quote.provider === "OpenRouter" && !quote.hostedLimits);
  return <section>
    <h2>Hy4.1 flash · OpenRouter provider discounts</h2>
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
        <p>Moonshot AI released Kimi K3.2 Flash on December 25, 2026. Kimi Work, Kimi Code, Kimi.com and the app have staged access. The model accepts text, images and video and returns text. The listed context is 1,048,576 tokens. Parameter count and maximum output remain unconfirmed. <a href={kimiSources.launch.url}>Release announcement</a>.</p>
        <p>On OpenRouter, <code>moonshotai/kimi-k3.2-flash</code> costs USD 0.30 input, 0.006 cached input and 1.20 output per million tokens. Encode video as base64. Reasoning is enabled by default. The one-hour cache tier is unavailable on this route. Account access and actual calls remain untested. <a href={kimiSources.hosted.url}>OpenRouter listing</a>.</p>
        <h3>Can you download the weights?</h3><p>Moonshot AI plans a weight release. Timing, license and deployment conditions remain unconfirmed. Recheck the direct API and weights before switching channels.</p>
      </section>
    </> : <section><h2>Weights and hosted access</h2>
      <p>Tencent released Hy4.1 flash on December 24, 2026. The model has approximately 220B total and 12B active parameters, a 1,048,576-token context, text and image inputs and text output. <a href={hySources.launch.url}>Release log</a> · <a href={hySources.weights.url}>Official model card</a>.</p>
      <p>OpenRouter lists <code>tencent/hy4.1-flash</code> with a 1,048,576-token context and 65,536 maximum output tokens on that channel. The list price and the two provider discounts above are USD per million tokens. Each discount applies only to its named OpenRouter route. Expiry is undisclosed. Direct Tencent API ID and native-currency rates remain unconfirmed. <a href={hySources.hosted.url}>OpenRouter routes</a>.</p>
      <h3>What does local deployment require?</h3><p>The downloadable <code>tencent/Hy4.1-flash</code> weights list the Tencent Hy License. The license text could not be verified. Check the original terms, deployment restrictions and infrastructure costs before use.</p>
    </section>}
    <section><h2>Task fit and validation priorities</h2>
      <ul>{(Object.keys(tasks) as Task[]).map(task => <li key={task}><strong>{tasks[task].title}</strong> · {guidance[task]}</li>)}</ul>
      <p><Link href="/compare?models=kimi-k3-2-flash,hy4-1-flash">Compare listed facts and channel prices</Link></p>
    </section>
  </>;
}
