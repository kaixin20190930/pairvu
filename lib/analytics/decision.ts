import { z } from "zod";
import { decisionFlagsV2, decisionPurposeV2 } from "./decision-signals";
import { comparisons, models, cursorBench, browseComp, sweBenchVerified } from "@/lib/models/catalog";

export const decisionPurpose = "model_decision_v1";
export const decisionPaths = new Set([
  "/", "/models", "/compare", "/leaderboard", "/llm-pricing", "/benchmarks",
  "/best/chinese-models", "/best/open-source-models",
  "/benchmarks/cursorbench", "/benchmarks/browsecomp",
  "/compare/chatgpt-vs-claude-vs-gemini",
  ...models.filter(m => m.slug !== "qwen-4-max-preview").map(m => `/models/${m.slug}`),
  ...comparisons.filter(c => c.slug !== "qwen-4-max-preview-vs-gpt-5-2").map(c => `/compare/${c.slug}`),
]);
export const decisionPathsV2 = new Set([...decisionPaths, ...models.map(m => `/models/${m.slug}`), ...comparisons.map(c => `/compare/${c.slug}`)]);
export const decisionFlags = [
  "model_click", "comparison_click", "task_coding", "task_context", "task_batch",
  "source_specification", "source_pricing", "source_evaluation", "source_availability",
] as const;
const flags = Object.fromEntries(decisionFlags.map(name => [name, z.boolean()])) as Record<typeof decisionFlags[number], z.ZodBoolean>;
const decisionEventSchemaV1 = z.object({
  eventName: z.literal("landing_view"),
  idempotencyKey: z.string().uuid(),
  anonymousSessionId: z.string().uuid(),
  pagePath: z.string().refine(path => decisionPaths.has(path)),
  properties: z.object({ purpose: z.literal(decisionPurpose), ...flags }).strict(),
}).strict();

const flagsV2 = Object.fromEntries(decisionFlagsV2.map(name => [name, z.boolean()])) as Record<typeof decisionFlagsV2[number], z.ZodBoolean>;
const decisionEventSchemaV2 = z.object({
  eventName: z.literal("landing_view"),
  idempotencyKey: z.string().uuid(),
  anonymousSessionId: z.string().uuid(),
  pagePath: z.string().refine(path => decisionPathsV2.has(path)),
  properties: z.object({ purpose: z.literal(decisionPurposeV2), ...flagsV2 }).strict(),
}).strict().refine(({pagePath, properties}) => !properties.candidate_selected || ["/compare", "/models"].includes(pagePath), "Candidate selections are limited to the comparison and directory pages.").refine(({pagePath, properties}) => pagePath === "/compare" || !(
  properties.comparison_rendered || properties.replacement_advice_viewed || decisionFlagsV2.some(flag => flag.startsWith("task_") && properties[flag])
), "Task interactions and rendered decision results are limited to the comparison page.");
export const decisionEventSchema = z.union([decisionEventSchemaV1, decisionEventSchemaV2]);

export function decisionSourceRoles(v2 = false) {
  const roles: Record<string, string> = {};
  for (const model of models) {
    for (const source of model.sources) roles[source.url] = /benchmark|CursorBench|SWE-bench/i.test(source.label) ? "evaluation" : /availability|announcement|launch/i.test(source.label) ? "availability" : "specification";
    for (const price of model.pricing) roles[price.source.url] = "pricing";
    if (v2) {
      if (!roles[model.statusSource.url]) roles[model.statusSource.url] = "availability";
      if (model.reviews.service && !roles[model.reviews.service.source.url]) roles[model.reviews.service.source.url] = "availability";
      if (model.reviews.weights) roles[model.reviews.weights.source.url] = "specification";
      if (model.reviews.notice) roles[model.reviews.notice.source.url] = "pricing";
      if (model.forwarding) roles[model.forwarding.source.url] = "availability";
    }
  }
  roles["https://platform.claude.com/docs/en/build-with-claude/batch-processing"] = "pricing";
  roles["https://developers.openai.com/api/docs/guides/batch"] = "pricing";
  for (const benchmark of [cursorBench, browseComp, sweBenchVerified]) roles[benchmark.source.url] = "evaluation";
  return Object.fromEntries(Object.entries(roles).map(([url, role]) => {
    const source = new URL(url);
    return [source.origin + source.pathname.replace(/\/$/, ""), role];
  }));
}
