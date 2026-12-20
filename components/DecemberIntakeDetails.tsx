import Link from "next/link";
import { intakeTaskGuidance, liveDurationRates, liveSources, museSources, intakeChecked } from "@/lib/models/december-intake";
import { tasks, type Task } from "@/lib/models/task-choices";

export function LiveSessionPricing() {
  const rows = [
    ["Active audio", liveDurationRates.activeAudio, "Active audio session"],
    ["Active audio + video", liveDurationRates.activeAudioVideo, "Combined rate includes $0.05 audio and $0.02 video increment"],
    ["Standby", liveDurationRates.standby, "Inference paused through the session configuration"],
  ] as const;
  return <section aria-labelledby="live-duration-pricing" id="live-session-pricing">
    <h2 id="live-duration-pricing">GPT-Live-1.2 session duration pricing (USD/min)</h2>
    <div className="table-wrap"><table className="model-table">
      <thead><tr><th>Session stage</th><th>USD/min</th><th>Billing condition</th></tr></thead>
      <tbody>{rows.map(([stage, rate, condition]) => <tr key={stage}><th scope="row">{stage}</th><td>${rate.toFixed(2)}</td><td>{condition}</td></tr>)}</tbody>
    </table></div>
    <p>Worked example: 5 minutes active audio, 3 minutes active audio and video, and 2 minutes standby cost 5 × $0.05 + 3 × $0.07 + 2 × $0.02 = <strong>$0.50</strong> in base session fees. Each interval uses its applicable rate once. Actual billing is by the second.</p>
    <p>Silence and time spent waiting for backend results may still be active. Standby requires inference to be paused through the session configuration. Billed initialization time counts toward the eventual session total. Backend model and paid tool charges are separate.</p>
    <p>Token input/output rates and context/output token limits are unconfirmed for this duration-billed model; token-price filters and text-token cost estimates do not cover it.</p>
    <p><a href={liveSources.price.url}>{liveSources.price.label}</a> · <a href={liveSources.guide.url}>{liveSources.guide.label}</a> · checked {intakeChecked}.</p>
  </section>;
}

function LiveDetails() {
  return <>
    <section><h2>API, modalities and deployment</h2>
      <p>Live Sessions endpoint <code>v1/live/sessions</code> uses model ID <code>gpt-live-1.2</code>. It supports text and audio inputs and outputs, plus video input only. Video output is not supported. Public downloadable weights are unconfirmed. Verify account eligibility and session configuration before integration. <a href={liveSources.model.url}>Model documentation</a>.</p>
      <p>Evaluate voice customer support, voice assistants, live audiovisual interaction and real-time guidance. Test interruption handling, noisy environments, latency and charged video duration with representative sessions. Tools can delegate to backend models. The <a href={liveSources.safety.url}>provider system card</a> describes safety and session/backend responsibilities; Pairvu has no independent evaluation of these sessions.</p>
      <h3>Migration</h3><p>GPT-Realtime and other live-session products are alternative integration paths. Revalidate protocol, charging, idle behavior and supported modalities before migration. Complex tool or reasoning tasks need a separate backend model and its own cost budget.</p>
    </section>
    <section><h2>Recent changes</h2><p>December 18, 2026 · initial release. <a href={liveSources.launch.url}>OpenAI API changelog</a>. Duration pricing and model documentation checked December 20, 2026.</p></section>
    <section><h2>Frequently asked questions</h2>
      <h3>Does video add another audio charge?</h3><p>The USD 0.07/min combined rate covers the active audio-and-video interval, including the USD 0.05/min audio base.</p>
      <h3>Does silence count as standby?</h3><p>Only configured inference pauses qualify for standby. Silence and backend waiting can still be active.</p>
      <h3>Are sessions billed by the minute?</h3><p>Rates are displayed per minute; actual billing is by the second. Backend inference and paid tools carry separate charges.</p>
    </section>
  </>;
}

function MuseDetails() {
  return <>
    <section><h2>Specifications, hosting and local deployment</h2>
      <p>30B dense parameters, 1,048,576-token context, text/image/video input and text output. Audio input is unsupported. An independent maximum output-token limit is unconfirmed; verify the selected service and local runtime limits. <a href={museSources.model.url}>Meta developer documentation</a>.</p>
      <p>DeepInfra lists <code>meta-models/Muse-Glimmer-1.5-30B</code> at USD $0.30 uncached input, $1.20 output and $0.04 cached input per million tokens. This is a third-party hosted tariff. Direct Meta API pricing and actual endpoint eligibility remain unconfirmed. <a href={museSources.hosted.url}>DeepInfra model and price</a>.</p>
      <p>Meta publishes Apache-2.0 weights, including BF16, NVFP4, GGUF / packed INT4 artifacts and a DFlash2 draft head. Estimate self-hosting from actual hardware, utilization, context length, runtime and safety constraints. <a href={museSources.weights.url}>Official weight model card</a>.</p>
      <h3>Family and migration</h3><p>Glimmer 1.5 was distilled from <Link href="/models/muse-wonder">Muse Wonder</Link>. Glimmer 1.0 remains a distinct version. Recheck quantization, context limits, tool protocol, local output quality and throughput before migrating.</p>
    </section>
    <section><h2>Meta-reported evaluations</h2>
      <p>Meta publishes these scores for Muse Glimmer 1.5 at xhigh effort. Each named test and harness is specific to the provider's report. Pairvu has no independent reproduction or shared-harness comparison.</p>
      <div className="table-wrap"><table className="model-table"><thead><tr><th>Evaluation / harness</th><th>Reported score</th><th>Effort</th></tr></thead><tbody>
        {[["DeepSWE 1.1", "74.1"], ["Terminal-Bench 4.1-AA", "34.9"], ["AutomationBench-AA", "65.0"], ["VideoMME v2", "66.0"]].map(([name, score]) => <tr key={name}><th scope="row">{name}</th><td>{score}</td><td>xhigh</td></tr>)}
      </tbody></table></div><p><a href={museSources.evaluations.url}>{museSources.evaluations.label}</a> · checked {intakeChecked}.</p>
    </section>
    <section><h2>Recent changes</h2><p>December 18, 2026 · Glimmer 1.5 weight release. <a href={museSources.launch.url}>Meta release announcement</a>. DeepInfra's published rates checked December 20, 2026.</p></section>
    <section><h2>Frequently asked questions</h2>
      <h3>Does Apache-2.0 mean inference is free?</h3><p>Local inference has hardware, hosting and operations costs. DeepInfra separately publishes token-based hosted rates.</p>
      <h3>Which weight variant should I use?</h3><p>Check BF16, NVFP4 and GGUF / INT4 against your hardware and runtime; verify quantization quality and compatibility. Use DFlash2 only with a compatible inference setup.</p>
      <h3>Do the DeepInfra rates also apply to Meta?</h3><p>The cited prices apply to DeepInfra's exact hosted model. Direct Meta API pricing remains unconfirmed.</p>
    </section>
  </>;
}

export function DecemberIntakeDetails({ slug }: { slug: string }) {
  const guidance = intakeTaskGuidance[slug];
  if (!guidance) return null;
  const live = slug === "gpt-live-1-2";
  return <>
    {live ? <LiveDetails/> : <MuseDetails/>}
    <section><h2>Task fit and validation priorities</h2>
      <p>These are evaluation priorities based on the documented model scope. Pairvu has no independent task measurements for this model.</p>
      <div className="table-wrap"><table className="model-table"><thead><tr><th>Task</th><th>Evidence and validation</th></tr></thead><tbody>
        {(Object.keys(tasks) as Task[]).map(task => <tr key={task}><th scope="row">{tasks[task].title}</th><td>{guidance[task]}</td></tr>)}
      </tbody></table></div>
      <p><Link href={`/compare?models=${slug},${live ? "gpt-6-2-sol" : "muse-wonder"}`}>Compare documented model facts</Link> · <Link href={`/compare?replacement=${slug}#tasks`}>Review your task constraints</Link>.</p>
    </section>
  </>;
}
