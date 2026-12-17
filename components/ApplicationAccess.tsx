import Link from "next/link";
import { decisionChecked } from "@/lib/models/decision-models";

const duetHelp = "https://support.claude.com/en/articles/17631495-get-started-with-claude-duet";

export function ApplicationAccess({ slug }: { slug: string }) {
  if (slug === "claude-opus-5-5") return <section id="claude-duet">
    <h2>Claude Duet: default model, eligibility and usage limits</h2>
    <p>Claude Duet is a separate app for coordinating projects, connected tools and background tasks. It defaults to Claude Opus 5.5. Pro and Team Standard users stay on Opus with automatic effort selection. Max, Ultra and most Team Premium users can also choose <Link href="/models/fable-5-2#claude-duet">Claude Fable 5.2</Link>.</p>
    <p>On December 10, 2026, Anthropic lifted the waitlist. Pro, Max, Ultra and Team include Duet at no extra charge in 153 supported billing countries. The EEA, UK and Switzerland remain excluded. Enterprise customers can request private beta access.</p>
    <p>Duet shares your plan’s weekly and applicable five-hour limits. Proactive morning briefs and check-ins count toward the weekly limit only. Allow for these background tasks when budgeting usage for the rest of the week.</p>
    <p><a href="https://claude.com/resources/articles/claude-duet-waitlist-lifted">Anthropic rollout</a> · <a href={duetHelp}>Duet plans and usage limits</a> · checked {decisionChecked}</p>
  </section>;
  if (slug === "fable-5-2") return <section id="claude-duet">
    <h2>Can you use Claude Fable 5.2 in Claude Duet?</h2>
    <p>In supported billing countries, Max, Ultra and most Team Premium seats can select Fable 5.2 in Duet settings. Fable and higher effort levels can use your shared allowance faster. Pro and Team Standard use <Link href="/models/claude-opus-5-5#claude-duet">Claude Opus 5.5 by default under Duet’s plan and region rules</Link>.</p>
    <p><a href={duetHelp}>Anthropic model selection and limits</a> · checked {decisionChecked}</p>
  </section>;
  if (slug === "gpt-6-3-astra") return <section id="codex-persistent-mode">
    <h2>Codex Persistent Mode: access, usage limits and long-running tasks</h2>
    <h3>What is Codex Persistent Mode?</h3>
    <p>This Codex setting lets Astra iterate toward a goal across multiple stages without a new prompt after every step. Give it a completion criterion, such as finishing a migration and passing specified checks. OpenAI announced Astra for Plus, Pro, Business, Edu and Enterprise. Mode availability can vary by account, workspace and rollout.</p>
    <h3>How do you enable Persistent Mode in Codex?</h3>
    <p>In the ChatGPT desktop app, enable Persistent mode in Settings → General. Choose GPT-6.3 Astra and select the infinity button (∞) beside the reasoning slider. Effort stays fixed while the mode is active.</p>
    <h3>Does Persistent Mode use more credits?</h3>
    <p>Longer runs can use substantially more tokens and reach your plan limits sooner. A fixed number of runs per plan is unverified. The API token prices above apply to separate API usage.</p>
    <p><a href="https://openai.com/index/introducing-gpt-6-3-astra/">OpenAI rollout</a> · <a href="https://learn.chatgpt.com/docs/long-running-work?surface=app">Codex long-running work</a> · <a href="https://learn.chatgpt.com/docs/models">Model availability</a> · checked {decisionChecked}</p>
  </section>;
  return null;
}
