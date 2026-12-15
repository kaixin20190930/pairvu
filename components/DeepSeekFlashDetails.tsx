import Link from "next/link";
import {
  deepseekFlashChecked,
  deepseekFlashMaxOutput,
  deepseekFlashPairSlug,
  deepseekFlashPeakHours,
  deepseekFlashSlug,
  deepseekFlashSources,
  deepseekFlashTariffs,
  deepseekFlashUpdate,
} from "@/lib/models/deepseek-flash";

const modelHref = `/models/${deepseekFlashSlug}`;
const pairHref = `/compare/${deepseekFlashPairSlug}`;

export function DeepSeekFlashPricing() {
  return <section id="api-pricing">
    <h2>DeepSeek V4.1 Flash-1214 API pricing</h2>
    <p>USD per million tokens on the DeepSeek API.</p>
    <ul>{deepseekFlashTariffs.map(rate => <li key={rate.mode}>
      <strong>{rate.mode}</strong> · ${rate.inputPerMillion.toFixed(2)} uncached input (cache miss), ${rate.cachedInputPerMillion.toFixed(3)} cached input (cache hit), ${rate.outputPerMillion.toFixed(2)} output
    </li>)}</ul>
    <p>{deepseekFlashPeakHours}</p>
    <p><a href={deepseekFlashSources.pricing.url}>{deepseekFlashSources.pricing.label}</a> · checked <time dateTime={deepseekFlashChecked}>{deepseekFlashChecked}</time></p>
  </section>;
}

export function DeepSeekFlashDetails() {
  return <>
    <section>
      <h2>Version, limits and API access</h2>
      <p>The <a href={deepseekFlashSources.release.url}>V4.1 Flash family first launched September 10, 2026</a>. DeepSeek’s <a href={deepseekFlashSources.updates.url}>December 14, 2026 update</a> introduced the DeepSeek-V4.1-Flash-1214 checkpoint. Pairvu checked these sources on <time dateTime={deepseekFlashChecked}>{deepseekFlashChecked}</time>.</p>
      <p>DeepSeek publishes a 1M context window and {deepseekFlashMaxOutput} maximum output. The API table gives no separate maximum input limit. The model accepts text and images and returns text. DeepSeek’s <a href={deepseekFlashSources.updates.url}>November 13 update</a> documents server-side file parsing within Chat Completions, Responses and Anthropic Messages. Standalone OCR, speech recognition and speech synthesis use separate APIs.</p>
      <p>Use <code>deepseek-flash</code> with Chat Completions, Responses or Anthropic Messages. The API supports vision, tool calls, JSON output, and thinking and non-thinking modes. DeepSeek retired the old versions behind <code>deepseek-v4-flash</code> and <code>deepseek-v4-flash-vision-exp</code>. Those two aliases still serve Flash-1214 at Flash rates.</p>
    </section>
    <section>
      <h2>Open weights and agent workflows</h2>
      <p>The <a href={deepseekFlashSources.weights.url}>official DeepSeek model card</a> labels the downloadable weights MIT. Self-hosting cost depends on your infrastructure and workload.</p>
      <p>DeepSeek presents Flash-1214 as suited to long-running agent tasks, parallel tool calls and computer use. Results depend on the task, harness, tools and permissions. Pairvu has no comparable V3.2 score for those workflows.</p>
      <div className="pill-links">
        <Link href="/models/deepseek-v3-2">DeepSeek-V3.2 specs and access</Link>
        <Link href="/compare/deepseek-vs-chatgpt">DeepSeek-V3.2 vs GPT-5.2</Link>
        <Link href="/compare/kimi-k2-5-vs-deepseek-v3-2">Kimi K2.5 vs DeepSeek-V3.2</Link>
        <Link href="/llm-pricing#api-pricing">LLM pricing comparison</Link>
      </div>
    </section>
  </>;
}

export function DeepSeekV32VersionNotice() {
  return <section className="note">
    <h2>Newer DeepSeek version</h2>
    <p>DeepSeek’s <a href={deepseekFlashSources.updates.url}><time dateTime={deepseekFlashUpdate}>December 14, 2026</time> update</a> introduced <Link href={modelHref}>DeepSeek V4.1 Flash-1214</Link> on the <code>deepseek-flash</code> endpoint. As of <time dateTime={deepseekFlashChecked}>{deepseekFlashChecked}</time>, current hosted access and pricing for DeepSeek-V3.2 remain unconfirmed. <Link href={pairHref}>Compare Flash-1214 with DeepSeek-V3.2</Link>.</p>
  </section>;
}

export function DeepSeekLegacyPairNotice() {
  return <p className="note">This page covers DeepSeek-V3.2. See the newer <Link href={modelHref}>DeepSeek V4.1 Flash-1214 profile</Link> or <Link href={pairHref}>compare Flash-1214 with DeepSeek-V3.2</Link>.</p>;
}
