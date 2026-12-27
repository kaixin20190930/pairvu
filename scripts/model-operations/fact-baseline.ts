import { models, argonPolicy, gemini4Sources, type Source } from "../../lib/models/catalog";
import { geminiCacheChange } from "../../lib/models/supplier-reviews";
import { dateFrom, dateOnly, flashVersion, known, openInterval, parseFieldRows, scopeCoordinates, unknown, type Fact, type Field, type FieldRow,
  type Scope, type EffectiveDate } from "./field-facts";
import { hashText } from "./discovery-adapters";
import type { Registry } from "./registry";

export { flashVersion } from "./field-facts";
export type Policy = {
  id: string; scope: Scope; kind: "effective" | "expiry" | "review_due" | "announced_retirement";
  date: EffectiveDate; sourceId: string; locator: string; excerpt: string;
  lastHumanConfirmedAt: string | null; priority: "urgent" | "routine"; facts: string[];
};
export function mergePolicies(policies: Policy[]): Policy[] {
  const merged = new Map<string, Policy>();
  for (const policy of policies) {
    const id = hashText(JSON.stringify([policy.sourceId, ...scopeCoordinates(policy.scope), policy.kind,
      policy.date.value, policy.date.precision, policy.date.timezone]));
    const previous = merged.get(id);
    if (previous) {
      previous.facts = [...new Set([...previous.facts, ...policy.facts])].sort();
      if (policy.priority === "urgent") previous.priority = "urgent";
    } else merged.set(id, { ...policy, id, facts: [...new Set(policy.facts)].sort() });
  }
  return [...merged.values()];
}
type Model = typeof models[number];
export function modelScope(model: Model, channel: string, extra: Partial<Scope> = {}): Scope {
  return { modelId: model.id, developerId: model.developer.id, modelVersion: model.version.snapshot, channel,
    region: null, mode: null, tier: null, currency: null, unit: null, ...extra };
}

function normalizedUrl(value: string) {
  const url = new URL(value);
  url.hash = "";
  return url.href.replace(/\/$/, "");
}
export function catalogSource(registry: Registry, source: Source) {
  return registry.sources.find(registered => registered.url.replace(/\/$/, "") === normalizedUrl(source.url));
}
function quoteVersion(model: Model, channel: string) {
  return model.id === "deepseek-v4-1-flash" && channel === "DeepSeek" ? flashVersion : model.version.snapshot;
}

export function catalogFacts(registry: Registry) {
  const facts: Fact[] = [];
  const policies: Policy[] = [];
  const unsupported: { modelId: string; channel: string; field: string; reason: string }[] = [];

  function add(model: Model, source: Source, row: Omit<FieldRow, "locator" | "excerpt">, path: string, checked: string, due?: string) {
    const registered = catalogSource(registry, source);
    if (!registered) {
      unsupported.push({ modelId: model.id, channel: row.scope.channel, field: row.field, reason: "Source outside current registered inventory" });
      return;
    }
    const locator = new URL(source.url).hash || path;
    const excerpt = (row.value.state === "known" ? String(row.value.value) : row.value.reason).slice(0, 170);
    const parsed = parseFieldRows(registry, registered, [{ ...row, locator, excerpt,
      note: row.note ?? "Checked-in catalog fact and source reference; no current live confirmation." }], "catalog", null, checked, due ?? null);
    facts.push(...parsed.facts);
    for (const manual of parsed.manual) unsupported.push({ modelId: model.id, channel: row.scope.channel, field: row.field, reason: manual.code });
    return parsed.facts[0];
  }

  function policy(scope: Scope, source: Source, kind: Policy["kind"], day: string, excerpt: string,
    checked: string, factIds: string[] = []) {
    const registered = catalogSource(registry, source);
    if (!registered || !registered.affected.some(item => item.modelId === scope.modelId && item.channel === scope.channel)) return;
    const date = dateOnly(day);
    const id = hashText(JSON.stringify([scope, registered.id, kind, day, excerpt]));
    policies.push({ id, scope, kind, date, sourceId: registered.id, locator: new URL(source.url).hash || "catalog policy",
      excerpt: excerpt.slice(0, 180), lastHumanConfirmedAt: checked, priority: kind === "review_due" ? "routine" : "urgent", facts: factIds });
  }

  for (const model of models) {
    for (const [index, quote] of model.pricing.entries()) {
      if (quote.channel === "Self-hosted") continue;
      const tier = /(?:input )?prompts?\s*(?:≤|>|<=|>=|<)[^·,;]*/i.exec(quote.mode)?.[0] ?? null;
      const scope = modelScope(model, quote.channel, { modelVersion: quoteVersion(model, quote.channel), region: quote.region,
        mode: quote.mode, tier, currency: quote.currency, unit: quote.unit });
      const validity = { from: dateFrom(quote.startsOn), until: dateFrom(quote.endsBefore) };
      const due = model.reviews.service?.due;
      const values: [Field, number | undefined][] = [
        ["price.input_uncached", quote.inputPerMillion], ["price.output", quote.outputPerMillion],
        ["price.cache_read", quote.cachedInputPerMillion],
      ];
      const ids: string[] = [];
      for (const [field, value] of values) {
        const fact = add(model, quote.source, { scope, field, value: value === undefined ? unknown("No exact rate disclosed in this catalog quote") : known(value), validity },
          "catalog.pricing[" + index + "]." + field, quote.accessedAt, due);
        if (fact) ids.push(fact.id);
      }
      unsupported.push({ modelId: model.id, channel: quote.channel, field: "price.cache_write", reason: "No separately typed cache-write quote for this pricing scope." });
      if (quote.startsOn) policy(scope, quote.source, "effective", quote.startsOn, "Listed quote starts; reverify on stated day.", quote.accessedAt, ids);
      if (quote.endsBefore) policy(scope, quote.source, "expiry", quote.endsBefore, "Listed quote ends before this day; reverify applicable rate.", quote.accessedAt, ids);
    }
    const service = model.reviews.service;
    const first = model.pricing[0];
    const native = modelScope(model, first.channel, { modelVersion: quoteVersion(model, first.channel) });
    if (model.lifecycle && service) {
      const field = "lifecycle.state";
      const statuses: Record<string, string> = { Current: "active", Preview: "preview", Deprecated: "deprecated", Retired: "retired", "Current / Preview": "current / preview" };
      add(model, model.statusSource, { scope: native, field, value: known(statuses[model.lifecycle]), validity: openInterval },
        "catalog.lifecycle", model.statusSource.accessed, service.due);
    } else unsupported.push({ modelId: model.id, channel: first.channel, field: "lifecycle.state", reason: "Review does not establish an explicit lifecycle value." });
    if (service) {
      policy(native, service.source, "review_due", service.due, service.scope, service.source.accessed);
      if (service.endsBefore) policy(native, service.source, "expiry", service.endsBefore, service.scope, service.source.accessed);
      if (model.id === "claude-opus-4-5" && service.scope.includes("2027-01-22")) {
        const retirement = dateOnly("2027-01-22");
        const fact = add(model, service.source, { scope: native, field: "lifecycle.retirement", value: known(retirement.value),
          validity: { from: retirement, until: null } }, "catalog.review.retirement", service.source.accessed, service.due);
        policy(native, service.source, "announced_retirement", retirement.value, "Scheduled Claude API retirement; verify effective date.", service.source.accessed, fact ? [fact.id] : []);
      }
    }

    const source = model.sources[0];
    const registered = catalogSource(registry, source);
    // Only assign model capabilities to a single explicitly associated source/channel,
    // never copy weight specifications into a hosted quote or another provider's service.
    if (registered?.subject.kind === "developer" && registered.subject.developerId === model.developer.id &&
        registered.affected.some(item => item.modelId === model.id && item.channel === first.channel)) {
      const region = model.id === "deepseek-v4-1-flash" ? first.region : null;
      const scope = { ...native, region, unit: "tokens" };
      if (model.contextTokens > 0) add(model, source, { scope, field: "capability.context", value: known(model.contextTokens), validity: openInterval },
        "catalog.contextTokens", source.accessed, service?.due);
      if (model.modality && model.modality.length <= 180) add(model, source, { scope: { ...scope, unit: null }, field: "capability.modality", value: known(model.modality), validity: openInterval },
        "catalog.modality", source.accessed, service?.due);
    } else unsupported.push({ modelId: model.id, channel: first.channel, field: "capability.context", reason: "Capability source not unambiguously scoped to primary channel." });

    if (model.requestId && registered?.subject.kind === "developer" && registered.subject.developerId === model.developer.id &&
        registered.affected.some(item => item.modelId === model.id && item.channel === first.channel)) {
      add(model, source, { scope: modelScope(model, first.channel, { modelVersion: null, region: first.region }),
        field: "identity.request_id", value: known(model.requestId), validity: openInterval },
      "catalog.requestId", source.accessed, service?.due);
    }
    if (service && /restricted|existing users|existing projects|cannot access|location restrictions|except/i.test(service.scope)) {
      add(model, service.source, { scope: native, field: "access.restriction", value: known(service.scope.slice(0, 180)), validity: openInterval },
      "catalog.review.access", service.source.accessed, service.due);
    }
    if (model.id === "deepseek-v4-1-flash") {
      add(model, source, { scope: modelScope(model, "DeepSeek", { region: "DeepSeek API", modelVersion: null }),
        field: "route.target_version", value: known(flashVersion), validity: openInterval },
      "catalog.deepseekFlash.currentVersion", source.accessed, service?.due);
    }
    if (model.forwarding) {
      const forwarding = model.forwarding;
      const scope = modelScope(model, forwarding.channel, { tier: forwarding.condition });
      const validity = { from: dateFrom(forwarding.effective), until: null };
      const fact = add(model, forwarding.source, { scope, field: "route.target", value: known(forwarding.replacement), validity },
        "catalog.forwarding", forwarding.source.accessed, service?.due);
      if (forwarding.effective) policy(scope, forwarding.source, "effective", forwarding.effective,
        "Documented route replacement is limited to this channel and condition.", forwarding.source.accessed, fact ? [fact.id] : []);
    }
    if (model.id === argonPolicy.requested) {
      const scope = modelScope(model, argonPolicy.channel, { tier: "New projects" });
      const fact = add(model, gemini4Sources.routing, { scope, field: "access.restriction", value: known("New projects cannot call Argon"),
        validity: { from: dateOnly(argonPolicy.effective), until: null } }, "catalog.argonPolicy", argonPolicy.checked, service?.due);
      policy(scope, gemini4Sources.routing, "effective", argonPolicy.effective, "Developer API only: new projects blocked.", argonPolicy.checked, fact ? [fact.id] : []);
      unsupported.push({ modelId: model.id, channel: "Google Cloud", field: "route.target", reason: "Developer API forwarding policy has no Cloud scope." });
    }
    if (model.reviews.notice === geminiCacheChange) {
      const scope = modelScope(model, "Gemini Developer API", { mode: "Standard", unit: "base input rate multiplier" });
      const fact = add(model, geminiCacheChange.source, { scope, field: "price.cache_write_multiplier", value: known(1.25),
        validity: { from: dateOnly(geminiCacheChange.effective), until: null } }, "catalog.geminiCacheChange", geminiCacheChange.source.accessed, service?.due);
      add(model, geminiCacheChange.source, { scope, field: "price.cache_read_multiplier", value: known(0.05), validity: openInterval },
        "catalog.geminiCacheChange.reads", geminiCacheChange.source.accessed, service?.due);
      policy(scope, geminiCacheChange.source, "effective", geminiCacheChange.effective, "Standard cache write multiplier changes; verify on date. Reads remain 0.05×.", geminiCacheChange.source.accessed, fact ? [fact.id] : []);
    }

    const weights = model.reviews.weights;
    if (weights) {
      const scope = modelScope(model, "Weights");
      add(model, weights.source, { scope, field: "weights.available", value: known(model.openWeights), validity: openInterval },
        "catalog.openWeights", weights.source.accessed, weights.due);
      if (model.licenseAndWeights && model.licenseAndWeights.length <= 180) add(model, weights.source, { scope, field: "weights.license", value: known(model.licenseAndWeights), validity: openInterval },
        "catalog.licenseAndWeights", weights.source.accessed, weights.due);
      else unsupported.push({ modelId: model.id, channel: "Weights", field: "weights.license", reason: "Exact license text missing." });
      policy(scope, weights.source, "review_due", weights.due, weights.scope, weights.source.accessed);
      if (weights.endsBefore) policy(scope, weights.source, "expiry", weights.endsBefore, weights.scope, weights.source.accessed);
    }
  }
  return { facts, policies: mergePolicies(policies), unsupported };
}
