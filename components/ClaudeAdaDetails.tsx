import Link from "next/link";
import { adaSources, claude56, claudeSources, opusMigration, opusRetention } from "@/lib/models/claude-ada";
import { modelMap, priceText } from "@/lib/models/catalog";

export function OpusMigration() {
  return <section id="opus-migration">
    <h2>Claude API migration from Opus 4.5</h2>
    <p>{opusMigration} {opusRetention}</p>
    <p>Opus 4.5 and its alias were deprecated on November 23, 2026. The tentative retirement date is January 22, 2027. Verify cloud-specific schedules separately.</p>
    <p>Check request features, tool behavior, thinking settings and output acceptance before changing the model ID. <Link href="/models/claude-opus-5-6">Opus 5.6</Link> · <Link href="/models/claude-opus-5-5">Opus 5.5 fallback</Link> · <a href={claudeSources.migration.url}>Migration guide</a> · <a href={claudeSources.status.url}>Lifecycle guidance</a> · <a href={claudeSources.retention.url}>Data retention</a> · checked {claudeSources.status.accessed}.</p>
  </section>;
}

export function ClaudeStandardRates() {
  return <section>
    <h2>Claude 5.6 · Claude API Standard</h2>
    <ul>{Object.values(claude56).map(spec => <li key={spec.slug}><Link href={"/models/" + spec.slug}>{spec.name}</Link> · {priceText(modelMap.get(spec.slug)!.pricing[0])}</li>)}</ul>
    <p>Batch base input and output cost 50% of Standard. Check cache billing, other modes and cloud prices separately. {opusRetention} <a href={claudeSources.pricing.url}>Pricing</a> · <a href={claudeSources.retention.url}>Retention</a> · checked {claudeSources.pricing.accessed}.</p>
  </section>;
}

export function ClaudeAdaDetails({ slug }: { slug: string }) {
  if (slug === "claude-opus-4-5") return <OpusMigration/>;
  if (slug === "gpt-ada") return <section>
    <h2>Voyager partner access</h2>
    <p>OpenAI lists Codex, the OpenAI API and partner platforms for vetted enterprise partners. Access is invitation-only, subject to eligibility, regional review and approval for a specific use case. General availability and ordinary account access remain unconfirmed. <a href={adaSources.launch.url}>Voyager announcement</a>.</p>
    <p>GPT-Ada accepts text, images and audio and returns text. The <a href={adaSources.safety.url}>system card addendum</a> describes its relationship to GPT-6.3 Astra. GPT-Ada has its own name and access conditions. The addendum does not establish a general benchmark ranking.</p>
    <p>Public API ID, context, maximum output, prices, billing currency, weight license and general release date are unconfirmed. Pairvu excludes this restricted preview from ordinary recommendations, migration candidates and cost estimates. <a href={adaSources.models.url}>Public catalog</a> · <a href={adaSources.pricing.url}>Public pricing</a> · checked {adaSources.models.accessed}.</p>
  </section>;
  const spec = Object.values(claude56).find(item => item.slug === slug);
  if (!spec) return null;
  const opus = slug === claude56.opus.slug;
  return <section>
    <h2>Claude API capabilities and access</h2>
    <p>Released December 21, 2026. Text and image inputs, text output. Anthropic lists a 1M context and 128K maximum output. Verify the shared budget before sizing a request. Parameter count and public weights are unconfirmed. Adaptive thinking is always enabled; effort controls depth. <a href={claudeSources.launch.url}>Release announcement</a> · <a href={claudeSources[opus ? "opus" : "sonnet"].url}>Model overview</a>.</p>
    {opus && <p>{opusRetention} Microsoft Foundry requires Anthropic hosting. <a href={claudeSources.retention.url}>Retention requirements</a> · <a href={claudeSources.migration.url}>Migration guide</a>.</p>}
    <p>Anthropic describes selective redirection to earlier models for some high-risk requests. This does not establish a universal route change or retirement. Other cloud access and rates require separate verification. The earliest stated retirement is not sooner than December 21, 2027, with no shutdown date established. <a href={claudeSources.status.url}>Model status</a>.</p>
    <p><Link href={"/compare?models=" + slug + "," + claude56[opus ? "sonnet" : "opus"].slug}>Compare Claude 5.6 specifications</Link>{opus && <> · <Link href="/models/claude-opus-4-5#opus-migration">Migration from Opus 4.5</Link></>}</p>
  </section>;
}
