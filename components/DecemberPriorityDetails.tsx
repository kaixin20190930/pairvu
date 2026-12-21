import Link from "next/link";
import { intellectDirectListing, intellectHostedLimits, intellectSources, mistralSources, mistralSpecifications,
  priorityChecked, priorityTaskGuidance } from "@/lib/models/december-priority-intake";
import { tasks, type Task } from "@/lib/models/task-choices";

function MistralDetails({ kind }: { kind: keyof typeof mistralSpecifications }) {
  const spec = mistralSpecifications[kind];
  const sources = mistralSources[kind];
  const related = mistralSpecifications[kind === "nano" ? "flash" : "nano"];
  return <>
    <section><h2>Public preview, API and capabilities</h2>
      <p>{spec.name} is a December 17, 2026 public preview from Mistral AI, with NVIDIA collaboration on pretraining and Mistral's own post-training. API IDs <code>{spec.slug}</code> and <code>{spec.alias}</code> identify this scale variant. {spec.parameters}; text and image inputs, text output.</p>
      <p>The provider lists a nominal 1M-token context and 256K-token maximum output. Exact numeric shared capacity and combined input/output allowance remain unconfirmed. The documented API supports tool/function calling, structured outputs and batch. Confirm preview account eligibility and request limits. <a href={sources.model.url}>Model documentation</a> · <a href={sources.preview.url}>Public-preview release notes</a>.</p>
    </section>
    <section><h2>Standard price and weight license</h2>
      <p>Global Mistral API Standard base tariff per 1M tokens: USD {spec.input} uncached input, USD {spec.cached} cached input and USD {spec.output.toFixed(2)} output. Region and other processing modes have separate billing conditions; account access and actual requests remain unverified. <a href={sources.price.url}>Official pricing</a> · checked {priorityChecked}.</p>
      <p>Downloadable preview weights <code>{spec.weightId}</code> use the <a href={sources.license.url}>Mistral 5 Ecosystem Open-Weight License</a>. Consult the original custom license for commercial use, hosting and revenue conditions and exceptions. Self-hosting costs depend on actual infrastructure and usage. <a href={sources.weights.url}>Official weights and model card</a>.</p>
      <h3>Family and migration</h3><p><Link href={`/models/${related.slug}`}>{related.name}</Link> shares the Mistral 5 family but has an independent API ID, parameter scale and tariff. Test the selected preview with your own tool protocol, quantization/runtime, quality, latency and resource budget. Avoid assuming a cost or performance winner across sizes.</p>
    </section>
    <section><h2>Recent changes</h2><p>December 17, 2026 · initial public preview. <a href={sources.launch.url}>Mistral 5 announcement</a> · <a href={sources.preview.url}>API preview release notes</a>. Specifications, tariff and weights/license checked December 21, 2026.</p></section>
    <section><h2>Frequently asked questions</h2>
      <h3>Can you use the full nominal context and maximum output together?</h3><p>Verify the precise shared request budget and effective limits on the selected preview channel. The published 1M and 256K labels do not establish independently available input and output maxima.</p>
      <h3>Can you estimate the local cost from API token prices?</h3><p>A local deployment has separate hardware, runtime and utilization costs, and the custom weight license may affect permitted deployment. Published Mistral API tariffs apply only to the scoped hosted service.</p>
      <h3>Does this release guarantee production API access?</h3><p>The public preview and price listing are documented. Confirm your account, region, processing mode and preview continuity before routing production traffic.</p>
    </section>
  </>;
}

function IntellectDetails() {
  return <>
    <section><h2>Native identity, lineage and hosted limits</h2>
      <p>Prime Intellect published INTELLECT-4 on December 18, 2026. Its own post-training starts from DeepSeek-V4-Flash-Base. INTELLECT-4 is a separate model from the DeepSeek Flash-1214 service; their identities and request routes are distinct.</p>
      <p>284B total and 13B active MoE parameters, text input and text output. The native model card lists a nominal 1M context. OpenRouter separately lists {intellectHostedLimits.contextTokens.toLocaleString("en-US")} context tokens and {intellectHostedLimits.maxOutputTokens.toLocaleString("en-US")} maximum completion tokens for its hosted route. These exact limits apply to that channel only. <a href={intellectSources.weights.url}>Official model card</a> · <a href={intellectSources.hosted.url}>OpenRouter model documentation</a>.</p>
    </section>
    <section><h2>Paid API, free route and direct service</h2>
      <p>OpenRouter's paid route <code>prime-intellect/intellect-4</code>, listed December 19, publishes USD 0.10 uncached input, USD 0.01 cached input and USD 0.40 output per million tokens. A separate free route has access, limits and provider/privacy conditions that still need verification. <a href={intellectSources.hosted.url}>OpenRouter paid tariff</a> · checked {priorityChecked}.</p>
      <p>Prime Intellect's release links the <a href={intellectDirectListing}>Prime Inference direct listing</a>. Exact direct price and account eligibility remain unconfirmed; its price cannot be taken from OpenRouter. Self-hosting has infrastructure-dependent costs. <a href={intellectSources.launch.url}>Publisher release and inference reference</a>.</p>
    </section>
    <section><h2>Weights, deployment and agent harness</h2>
      <p>Official weights <code>PrimeIntellect/INTELLECT-4</code> are released under MIT, with MXFP8 and a related BF16 artifact. Prime Agent/RLM uses a custom renderer, persistent code execution and subtask delegation, with low, high and max reasoning effort settings. Verify the supported renderer, harness, tool permissions and hardware before using the weights. <a href={intellectSources.weights.url}>Official weights and license</a> · <a href={intellectSources.report.url}>Technical report</a>.</p>
      <h3>Prime Intellect-reported evaluations</h3><p>The provider reports these results at max effort under its Prime Agent environment. Scores describe the named versions and harness; no Pairvu reproduction or directly matched cross-harness comparison is available.</p>
      <div className="table-wrap"><table className="model-table"><thead><tr><th>Evaluation</th><th>Reported score</th><th>Harness / effort</th></tr></thead><tbody>
        {[["DeepSWE 1.1", "58.0"], ["Terminal-Bench 2.1", "81.0"], ["AutomationBench v1.0.6", "74.5"]].map(([name, score]) => <tr key={name}><th scope="row">{name}</th><td>{score}</td><td>Prime Agent · max</td></tr>)}
      </tbody></table></div><p><a href={intellectSources.weights.url}>Publisher evaluation card</a> · <a href={intellectSources.report.url}>Technical report</a> · checked {priorityChecked}.</p>
    </section>
    <section><h2>Recent changes</h2><p>December 18, 2026 · Prime Intellect release. December 19, 2026 · OpenRouter listing. Both source dates and the paid tariff checked December 21, 2026.</p></section>
    <section><h2>Frequently asked questions</h2>
      <h3>Does the DeepSeek upstream make these API models interchangeable?</h3><p>INTELLECT-4 has its own post-training, owner weight release, renderer and hosted request ID. Validate the integration against its exact route rather than treating it as the DeepSeek Flash-1214 service.</p>
      <h3>Is the direct or free route equivalent to the paid route?</h3><p>Check each service's account access, rate, provider selection and privacy conditions. The paid OpenRouter prices apply to that specific route; direct inference pricing is unconfirmed.</p>
      <h3>Does an MIT license establish local deployment cost?</h3><p>Weight license and operating cost are separate. Check quantization, memory, throughput, renderer support and hardware utilization before forecasting local cost.</p>
    </section>
  </>;
}

export function DecemberPriorityDetails({ slug }: { slug: string }) {
  const guidance = priorityTaskGuidance[slug];
  if (!guidance) return null;
  const kind = slug === "mistral-5-nano" ? "nano" : slug === "mistral-5-flash" ? "flash" : null;
  const compareWith = kind ? mistralSpecifications[kind === "nano" ? "flash" : "nano"].slug : "mistral-5-flash";
  return <>
    {kind ? <MistralDetails kind={kind}/> : <IntellectDetails/>}
    <section><h2>Task fit and validation priorities</h2>
      <p>Each assessment is pending workload-specific validation; it does not place these models in an automatic recommendation or quality ranking.</p>
      <div className="table-wrap"><table className="model-table"><thead><tr><th>Task</th><th>Evidence and validation</th></tr></thead><tbody>
        {(Object.keys(tasks) as Task[]).map(task => <tr key={task}><th scope="row">{tasks[task].title}</th><td>{guidance[task]}</td></tr>)}
      </tbody></table></div>
      <p><Link href={`/compare?models=${slug},${compareWith}`}>Compare documented model facts</Link> · <Link href={`/compare?replacement=${slug}#tasks`}>Review your task constraints</Link>.</p>
    </section>
  </>;
}
