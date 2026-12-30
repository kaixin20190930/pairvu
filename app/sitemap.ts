import { decemberComparisons } from "@/lib/models/december-comparisons";
const factsUpdated = new Set(["/models", "/compare", "/llm-pricing", "/models/gemini-4-neon", "/models/hy4-1-flash", "/models/kimi-k3-2-flash", "/models/claude-opus-5-5", "/compare/gemini-4-neon-vs-claude-opus-5-5", ...decemberComparisons.map(pair => `/compare/${pair.slug}`)]);
import { decisionChecked, decisionModels, decisionPair } from "@/lib/models/decision-models";
const decisionUpdated = new Set([
  "/", "/models", "/compare", "/leaderboard", "/llm-pricing", "/benchmarks",
  "/models/gpt-6-3-astra", "/models/claude-opus-5-5", "/models/fable-5-2",
  ...decisionModels.map(model => `/models/${model.slug}`), `/compare/${decisionPair.slug}`,
]);
import type { MetadataRoute } from "next";
import { comparisons, publishedModelSlugs } from "@/lib/models/catalog";
import { deepseekFlashChecked, deepseekFlashLegacyPairs, deepseekFlashPairSlug, deepseekFlashSlug } from "@/lib/models/deepseek-flash";
const lifecycleUpdated = new Set([
  // Shared identity facts now appear in every profile and editorial comparison.
  ...publishedModelSlugs.map(slug => `/models/${slug}`),
  ...comparisons.map(pair => `/compare/${pair.slug}`),
  "/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/gemini-decision-2",
  "/models/gemini-4-argon", "/models/gemini-4-carbon", "/models/gemini-4-neon", "/models/gemini-3-1-pro-preview",
  "/models/gpt-6-2-sol", "/models/gpt-6-2-astra", "/models/gpt-5-2", "/models/claude-opus-4-5",
  "/compare/chatgpt-vs-claude-vs-gemini", "/compare/claude-vs-gpt",
  ...comparisons.filter(c => [c.a,c.b].some(id => ["gemini-4-carbon", "gpt-5-2", "claude-opus-4-5"].includes(id))).map(c => `/compare/${c.slug}`),
]);
const deepseekFlashUpdated = new Set([
  "/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/deepseek-v3-2",
  `/models/${deepseekFlashSlug}`, `/compare/${deepseekFlashPairSlug}`,
  ...deepseekFlashLegacyPairs.map(slug => `/compare/${slug}`),
]);
const base="https://pairvu.com"; const fixed=["/","/models","/compare","/compare/chatgpt-vs-claude-vs-gemini","/llm-pricing","/best/chinese-models","/best/open-source-models","/benchmarks","/benchmarks/cursorbench","/benchmarks/browsecomp","/leaderboard","/privacy","/legacy"];
const updated=new Set(["/","/models","/compare","/leaderboard","/llm-pricing","/models/gpt-5-2","/compare/claude-vs-gpt","/models/gpt-6-2-astra","/models/gpt-6-2-sol","/models/gpt-6-astra","/compare/gpt-6-2-astra-vs-gpt-6-2-sol","/compare/gpt-6-2-astra-vs-gpt-5-2","/compare/gpt-6-2-astra-vs-gpt-6-astra"]);
const novemberUpdated=new Set(["/","/models","/compare","/leaderboard","/llm-pricing","/models/gemini-4-neon","/models/mai-code-2-flash","/compare/gemini-4-neon-vs-claude-opus-5-5","/models/claude-opus-5-5","/models/gemini-3-1-pro-preview"]);
const geminiUpdated=new Set(["/compare/claude-vs-gpt","/compare/gpt-6-2-astra-vs-gpt-6-2-sol","/compare/gpt-6-2-astra-vs-gpt-5-2","/compare/gpt-6-2-astra-vs-gpt-6-astra","/","/models","/compare","/leaderboard","/llm-pricing","/models/gemini-4-argon","/models/gemini-4-carbon","/compare/gemini-4-argon-vs-gemini-4-carbon","/compare/gpt-6-2-astra-vs-gemini-4-carbon","/models/qwen-4-max-preview","/models/gpt-6-2-astra","/benchmarks/cursorbench","/compare/gpt-vs-gemini"]);
const ergoUpdated=new Set(["/","/models","/compare","/llm-pricing","/leaderboard","/models/amazon-ergo","/models/claude-opus-5-5",...comparisons.filter(c=>c.a==="claude-opus-5-5"||c.b==="claude-opus-5-5").map(c=>`/compare/${c.slug}`)]);
const decemberPriceUpdated=new Set(["/","/models","/llm-pricing","/leaderboard","/models/gemini-4-argon","/models/gemini-4-carbon","/compare/gemini-4-argon-vs-gemini-4-carbon","/compare/gpt-6-2-astra-vs-gemini-4-carbon","/models/gpt-6-2-astra","/models/gpt-6-2-sol"]);
const pilotUpdated=new Set(["/compare","/privacy","/models/gpt-6-2-astra","/models/gpt-6-2-sol","/models/gemini-4-argon","/models/gemini-4-carbon","/compare/gpt-6-2-astra-vs-gpt-6-2-sol","/compare/gpt-6-2-astra-vs-gemini-4-carbon","/compare/gemini-4-argon-vs-gemini-4-carbon"]);
const qwenUpdated=new Set(["/models/qwen-4-max-preview","/compare/qwen-4-max-preview-vs-gpt-5-2","/llm-pricing","/","/models","/leaderboard","/compare","/models/gpt-5-2"]);
const astra63Updated=new Set(["/models/gpt-6-luna","/models/gpt-6-1-terra","/compare/gpt-6-luna-vs-gpt-6-2-sol","/compare/gpt-6-1-terra-vs-gpt-6-2-sol","/benchmarks","/compare/gpt-6-3-astra-vs-gpt-6-2-astra","/compare/gpt-6-3-astra-vs-gpt-6-2-sol","/models/gpt-6-2-sol","/models/gpt-6-astra","/models/gpt-6-2-astra","/","/models","/compare","/llm-pricing","/leaderboard","/models/fable-5-2","/models/gpt-6-3-astra","/compare/fable-5-2-vs-gpt-6-3-astra","/compare/fable-5-2-vs-opus"]);
const intakeUpdated = new Set(["/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/gpt-live-1-2", "/models/muse-glimmer-1-5", "/models/muse-wonder"]);
const priorityIntakeUpdated = new Set(["/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/mistral-5-nano", "/models/mistral-5-flash", "/models/intellect-4"]);
const flashUpdated = new Set(["/models/claude-opus-5-6", "/models/claude-sonnet-5-6", "/models/gpt-ada", "/models/claude-opus-4-5", "/compare/claude-vs-gemini", "/compare/claude-vs-gpt", "/compare/chatgpt-vs-claude-vs-gemini","/", "/models", "/compare", "/llm-pricing", "/leaderboard", "/models/kimi-k3-2-flash", "/models/hy4-1-flash", "/models/deepseek-v3-2", "/models/deepseek-v4-1-flash"]);
export default function sitemap():MetadataRoute.Sitemap{const routes=[...fixed,...publishedModelSlugs.map(s=>`/models/${s}`),...comparisons.map(c=>`/compare/${c.slug}`)];return routes.map(route=>({url:`${base}${route}`,lastModified:new Date(factsUpdated.has(route)?"2026-12-30":flashUpdated.has(route)?"2026-12-26":priorityIntakeUpdated.has(route)?"2026-12-21":intakeUpdated.has(route)?"2026-12-20":lifecycleUpdated.has(route)?"2026-12-18":decisionUpdated.has(route)?decisionChecked:deepseekFlashUpdated.has(route)?deepseekFlashChecked:astra63Updated.has(route)?"2026-12-12":ergoUpdated.has(route)?"2026-12-03":decemberPriceUpdated.has(route)?"2026-12-01":pilotUpdated.has(route)?"2026-11-26":qwenUpdated.has(route)?"2026-11-26":geminiUpdated.has(route)?"2026-11-24":["/benchmarks","/benchmarks/cursorbench","/leaderboard","/compare/claude-haiku-5-5-vs-claude-opus-5-5"].includes(route)?"2026-11-23":novemberUpdated.has(route)||route==="/best/chinese-models"||route==="/best/open-source-models"||route==="/compare/gpt-vs-gemini"?"2026-11-19":updated.has(route)?"2026-11-18":route==="/privacy"||route==="/legacy"?"2026-11-12":"2026-11-16"),changeFrequency:route==="/"?"weekly":"monthly",priority:route==="/"?1:0.7}));}
