import Link from 'next/link';
import {geminiCacheChange as cache} from '@/lib/models/supplier-reviews';
import {argonStatus, geminiSchedules, gemini4Sources as sources} from '@/lib/models/catalog';

export function Gemini4Pricing() {
  return <section>
    <h2>Gemini Developer API billing after the Argon change</h2>
    <p>{argonStatus} Forwarded requests appear under Carbon SKUs on invoices. <a href={sources.routing.url}>Google routing notice</a> · <a href={sources.migration.url}>Migration guide</a> · checked {sources.routing.accessed}.</p>
    <p>Standard USD rates per million tokens for <Link href="/models/gemini-4-carbon">Gemini 4 Carbon</Link> and the <Link href="/models/gemini-4-argon">historical Argon profile</Link>.</p>
    <div className="table-wrap"><table className="model-table">
      <thead><tr><th>Model and billing dates</th><th>Input</th><th>Implicit cached input</th><th>Output including thinking</th></tr></thead>
      <tbody>
        {([geminiSchedules.carbon, geminiSchedules.argon, geminiSchedules.introduction]).map(rate =>
          <tr key={rate.mode}><th>{rate.mode}{rate === geminiSchedules.carbon ? ", including forwarded requests since December 15" : rate === geminiSchedules.introduction ? " · both models" : ""}</th><td>${rate.inputPerMillion}</td><td>${rate.cachedInputPerMillion.toFixed(2)}</td><td>${rate.outputPerMillion}</td></tr>
        )}
      </tbody>
    </table></div>
    <p><a href={sources.carbonPricing.url}>Carbon rates</a> · checked {sources.carbonPricing.accessed}. <a href={sources.pricing.url}>Historical pricing source</a> · checked November 24 and December 1, 2026. Google did not state a timezone for the introductory price boundary.</p>
    <p><strong>From {cache.effective}</strong> · {cache.scope} <a href={cache.source.url}>{cache.source.label}</a> · checked {cache.source.accessed}.</p>
    <p>These Developer API rates have no Free tier or explicit caching. Thinking tokens, internal tool instructions and function declarations when grounding are billed. Search, Maps and other tools can add charges. Check Cloud, consumer and other processing plans separately.</p>
  </section>;
}

export function QwenScheduledNotice() {
  return <section><h2>Qwen 4 Max Preview: Retired preview historical record</h2><p>Content updated November 26, 2026: Alibaba’s current policy confirms that the preview is retired. Requests using the old qwen4-max-preview ID route to qwen4-max and incur standard qwen4-max pricing; preview discounts have ended. This is vendor policy, not an independently tested endpoint or routing result.</p><p>The historical preview period ended November 25, 2026 at 10:00 UTC+8. The preview documentation checked November 25, 2026 described Token Plan-only access with no pay-as-you-go token quote. Those historical terms are not current call pricing. Original preview specifications and dates remain historical. Consider the existing <Link href="/models/qwen3-8-2-4t-a95b">Qwen3.8-2.4T-A95B</Link> and <Link href="/models/qwen3-5-397b-a17b">Qwen3.5-397B-A17B</Link> profiles for alternatives with their own capabilities and terms.</p><p><a href="https://help.aliyun.com/en/model-studio/qwen4-max">Alibaba current retirement, routing and billing policy</a> · current policy source checked November 26, 2026. <a href="https://help.aliyun.com/en/model-studio/qwen4-max-preview">Historical preview source</a> · checked November 25, 2026.</p></section>;
}

export function Gemini4Details({slug}: {slug:string}) {
  const argon=slug==='gemini-4-argon', carbon=slug==='gemini-4-carbon';
  const family=slug==='gemini-4-argon-vs-gemini-4-carbon';
  const astra=slug==='gpt-6-2-astra-vs-gemini-4-carbon';
  if(!argon&&!carbon&&!family&&!astra)return null;
  return <>
    {(argon||carbon)&&<section><h2>Exact-model availability and channel</h2>{argon?<p>The separate <a href={sources.cloud.url}>Google Cloud version table</a> lists general availability on October 13, 2026 and retirement on October 13, 2027 or later, checked {sources.cloud.accessed}. The Developer API change does not establish routing for Vertex AI or consumer apps. <a href={sources.argon.url}>Historical API specifications</a> · checked November 24, 2026.</p>:<p>Google’s November 10, 2026 announcement opened Carbon to paying API developers and enterprises, with a separate rollout to Google AI Ultra subscribers in Antigravity, the Gemini app and AI Mode in Search. The October 28 restricted cybersecurity announcement is historical, not Carbon’s current ordinary-model access status. Fairwind cybersecurity variants and their access controls are separate from the ordinary API model. <a href={sources.launch.url}>Public availability announcement</a> · <a href={sources.carbon.url}>API specifications</a>, checked November 24, 2026.</p>}</section>}
    {carbon&&<section><h2>Google’s dated CursorBench claim</h2><p>In its November 10, 2026 announcement, <a href={sources.launch.url}>Google reported Carbon as #1 on CursorBench 4.0</a>. This is a vendor claim, checked November 24, 2026, which Pairvu has not independently reproduced. It is separate from Pairvu’s four retained historical records and does not establish a current rank, a universal quality winner or a score for GPT-6.2 Astra.</p></section>}
    <section><h2>Unified context and output limits</h2><p>The original Argon and Carbon specifications each document 1,048,576 tokens shared across input, thinking and output. Default synchronous output is 65,536 tokens; long decode can reach up to 1,048,576 within the same shared budget. This is not an independent one-million-input plus one-million-output allowance. Both accept text, image, video, audio and PDF inputs and produce text. <a href={sources.argon.url}>Argon specifications</a> · <a href={sources.carbon.url}>Carbon specifications</a>, checked November 24, 2026.</p></section>
    <Gemini4Pricing/>
    {(argon||carbon||family)&&<section><h2>How to check a migration from Argon</h2><p>If you do not know the project’s eligibility, verify it before sending requests. Check the returned model ID and usage against your logs. Two IDs that resolve to Carbon cannot give an independent A/B result. Compare with saved Argon runs when the prompts, tools and scoring rules match.</p><p>Carbon may spend more thinking tokens on complex tasks. Measure total billed usage per completed task, even if unit prices match. Pairvu has not tested your account or independently run this migration. <a href={sources.migration.url}>Google’s migration guidance</a> · checked {sources.migration.accessed}.</p><p><Link href="/models/gemini-4-argon">Argon profile</Link> · <Link href="/models/gemini-4-carbon">Carbon profile</Link> · <Link href="/compare/gemini-4-argon-vs-gemini-4-carbon">Argon vs Carbon</Link></p></section>}
    {(carbon||astra)&&<section><h2>Carbon or GPT-6.2 Astra?</h2><p>Carbon has native video, audio and PDF inputs in addition to text and images. Astra documents text and image inputs, a 1,050,000-token context, 922,000 maximum input and 128,000 maximum output. Carbon’s default synchronous output is smaller; its long-decode workflow shares its context budget. Astra Standard short-context input/output/cache rates are $8/$40/$0.40 per million; more than 272,000 input tokens doubles input and cache rates and multiplies output by 1.5 for the full request. Exactly 272,000 does not trigger the premium.</p><p>Carbon’s listed Standard token prices are lower in both dated periods. Actual task cost depends on thinking, tokenization, tools and cache eligibility. Test representative tasks and integration effort before switching an existing OpenAI workflow; no common-harness quality or speed winner is established. Astra’s source dates and full billing conditions remain in its profile. <Link href="/models/gpt-6-2-astra">Astra profile and official sources</Link> · <Link href="/models/gemini-4-carbon">Carbon profile</Link> · <Link href="/compare/gpt-6-2-astra-vs-gemini-4-carbon">Astra vs Carbon</Link>.</p></section>}
    <p><Link href="/llm-pricing">Pricing directory</Link> · <Link href="/models">All model profiles</Link></p>
  </>;
}
