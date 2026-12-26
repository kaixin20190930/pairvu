// Read-only maintenance list. Optional YYYY-MM-DD for the Shanghai review day.
import { models } from "../lib/models/catalog";
import { assessTask, taskRecord, tasks, type Task } from "../lib/models/task-choices";
import { flashSourceScopes, searchSources } from "../lib/models/december-flash-intake";
import { claudeAdaScopes } from "../lib/models/claude-ada";
import { prioritySourceScopes } from "../lib/models/december-priority-intake";

const day = process.argv[2] ?? new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Shanghai"}).format(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Use YYYY-MM-DD");
const gaps: string[] = [];
const records = models.map(taskRecord);
console.log(day, "Asia/Shanghai ·", models.length, "profiles · weekly review Monday 09:30");
for (const provider of [...new Set(models.map(m => m.provider))].sort()) {
  const links = new Set<string>();
  console.log("\n" + provider);
  for (const m of models.filter(m => m.provider === provider)) {
    const {service, weights, notice} = m.reviews;
    for (const [channel, review] of [[m.pricing[0].channel, service], ["Weights", weights]] as const) {
      if (channel === "Weights" && !m.openWeights) continue;
      if (!review?.source.url || !review.source.accessed || !review.due) {
        gaps.push(m.id + " · " + channel);
        continue;
      }
      const when = review.due === day ? "DUE" : review.due < day ? "OVERDUE" : "next";
      const end = review.endsBefore ? (review.endsBefore <= day ? " EXPIRED " : " ends before ") + review.endsBefore : "";
      console.log(" ", m.id, channel, review.state, review.source.accessed, when, review.due + end, review.scope);
      links.add(review.source.url);
    }
    if (m.developer.id === "deepseek") for (const source of Object.values(searchSources)) links.add(source.url);
    for (const { source } of claudeAdaScopes[m.id] ?? []) links.add(source.url);
    if (notice) {
      console.log("  Policy", notice.effective, notice.scope, "checked", notice.source.accessed);
      links.add(notice.source.url);
    }
    for (const source of [m.sources[0], m.statusSource, ...m.pricing.map(q => q.source), ...m.artifacts?.map(a => a.source) ?? [], ...((flashSourceScopes[m.id] ?? prioritySourceScopes[m.id])?.map(item => item.source) ?? [])]) {
      links.add(source.url);
    }
  }
  for (const url of links) console.log(" ", url);
}

console.log("\nUnfiltered task coverage · evaluate / verify / excluded");
for (const task of Object.keys(tasks) as Task[]) {
  const {results, eligible} = assessTask(records, task, {current: "", minimum: 0, ceiling: null, weights: false}, [], day);
  const seen = new Set(results.map(r => r.model.id));
  for (const m of records) if (!seen.has(m.id)) gaps.push(m.id + " · " + task);
  console.log(task, seen.size, "·", eligible.length, results.filter(r => r.outcome === "Verify first").length,
    results.filter(r => r.outcome === "Excluded").length);
}
console.log("Missing review or decision records", gaps.length, gaps.join(", "));
