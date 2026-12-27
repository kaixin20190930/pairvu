import { hashText } from "./discovery-adapters";
import type { RegisteredSource, Registry } from "./registry";

export type Field = "identity.request_id" | "route.target" | "route.target_version" | "lifecycle.state" | "lifecycle.retirement" |
  "access.restriction" | "price.input_uncached" | "price.output" | "price.cache_read" | "price.cache_write" |
  "price.cache_read_multiplier" | "price.cache_write_multiplier" | "capability.context" | "capability.max_output" |
  "capability.modality" | "capability.vision" | "capability.tools" | "weights.license" | "weights.available";
const fields: Field[] = [
  "identity.request_id", "route.target", "route.target_version", "lifecycle.state", "lifecycle.retirement", "access.restriction",
  "price.input_uncached", "price.output", "price.cache_read", "price.cache_write", "price.cache_read_multiplier",
  "price.cache_write_multiplier", "capability.context", "capability.max_output", "capability.modality", "capability.vision",
  "capability.tools", "weights.license", "weights.available",
];
export const flashVersion = "DeepSeek-V4.1-Flash-1214";
const flashApiSources = new Set(["https://api-docs.deepseek.com/quick_start/pricing", "https://api-docs.deepseek.com/updates"]);

export type Scope = {
  modelId: string; developerId: string; modelVersion: string | null;
  channel: string; region: string | null; mode: string | null; tier: string | null;
  currency: string | null; unit: string | null;
};
export type EffectiveDate = { value: string; precision: "date" | "instant"; timezone: string | null };
export type Validity = { from: EffectiveDate | null; until: EffectiveDate | null };
export type FactValue = { state: "known"; value: string | number | boolean } | { state: "unknown"; reason: string };
export type FieldRow = {
  scope: Scope; field: Field; value: FactValue; validity: Validity;
  locator: string; excerpt: string; note?: string;
};
export type Fact = {
  id: string; key: string; scope: Scope; field: Field; value: FactValue; validity: Validity;
  evidence: { sourceId: string; url: string; locator: string; excerpt: string; digest: string; note?: string; origin: "catalog" | "live" };
  observedAt: string | null; lastHumanConfirmedAt: string | null; humanConfirmedValue: FactValue | null; due: string | null; priority: "urgent" | "routine";
};
export type ManualSignal = { code: string; locator: string; reason: string; excerpt?: string; digest?: string };
export type ParsedFields = { facts: Fact[]; manual: ManualSignal[] };
export type Phase = "current" | "future" | "historical" | "unknown" | "conflict";

const text = (value: unknown, limit = 180): value is string =>
  typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= limit &&
  !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value);

export function dateOnly(value: string): EffectiveDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(value + "T00:00:00Z").toISOString().slice(0, 10) !== value) {
    throw new Error("invalid_effective_date");
  }
  return { value, precision: "date", timezone: null };
}
export function dateFrom(value?: string): EffectiveDate | null { return value ? dateOnly(value) : null; }

function validDate(value: EffectiveDate | null) {
  if (value === null) return true;
  if (!value || typeof value !== "object" || Object.keys(value).some(key => !["value", "precision", "timezone"].includes(key))) return false;
  try {
    if (value.precision === "date") return dateOnly(value.value).value === value.value && value.timezone === null;
    if (value.precision === "instant") {
      const zone = /(?:Z|[+-]\d{2}:\d{2})$/.exec(value.value)?.[0];
      return !!zone && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value.value) &&
        dateOnly(value.value.slice(0, 10)).value === value.value.slice(0, 10) &&
        Number.isFinite(Date.parse(value.value)) && value.timezone === zone;
    }
  } catch { return false; }
  return false;
}
function dateOrder(a: EffectiveDate, b: EffectiveDate) {
  if (a.precision !== b.precision) return a.value.slice(0, 10).localeCompare(b.value.slice(0, 10));
  return a.precision === "date" ? a.value.localeCompare(b.value) : Date.parse(a.value) - Date.parse(b.value);
}

export function operationsDay(at: string): string {
  const ms = Date.parse(at);
  if (!Number.isFinite(ms)) throw new Error("invalid_observation_time");
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date(ms));
}

export function asOfPhase(fact: Pick<Fact, "value" | "validity">, at: string): { phase: Phase; uncertainty: string | null } {
  if (fact.value.state === "unknown") return { phase: "unknown", uncertainty: fact.value.reason };
  const time = Date.parse(at);
  if (!Number.isFinite(time)) throw new Error("invalid_observation_time");
  const day = operationsDay(at);
  const compare = (boundary: EffectiveDate) => boundary.precision === "date"
    ? day.localeCompare(boundary.value) : time - Date.parse(boundary.value);
  const { from, until } = fact.validity;
  const uncertainty = from?.timezone === null || until?.timezone === null
    ? "Source date has day precision; timezone and exact effective time are unspecified. Day-level operations use Asia/Shanghai; reverify at the date boundary." : null;
  if (from && compare(from) < 0) return { phase: "future", uncertainty };
  if (until && compare(until) >= 0) return { phase: "historical", uncertainty };
  return { phase: "current", uncertainty };
}
export function intervalsOverlap(a: Validity, b: Validity) {
  function endsBefore(end: EffectiveDate, start: EffectiveDate) {
    const order = dateOrder(end, start);
    // A mixed-precision boundary on the same calendar day can still overlap.
    return order < 0 || order === 0 && end.precision === start.precision;
  }
  return !(a.until && b.from && endsBefore(a.until, b.from) || b.until && a.from && endsBefore(b.until, a.from));
}

export const urgentField = (field: Field) => /^(?:route\.|access\.|lifecycle\.|price\.|weights\.license)/.test(field);
export function scopeCoordinates(scope: Scope) {
  return [scope.modelId, scope.developerId, scope.modelVersion, scope.channel, scope.region, scope.mode, scope.tier, scope.currency, scope.unit];
}
export function scopeKey(scope: Scope, field: Field) {
  return hashText(JSON.stringify([...scopeCoordinates(scope), field]));
}
export function factSlot(fact: Pick<Fact, "key" | "validity">) {
  return hashText(JSON.stringify([fact.key, [fact.validity.from?.value, fact.validity.from?.precision, fact.validity.from?.timezone],
    [fact.validity.until?.value, fact.validity.until?.precision, fact.validity.until?.timezone]]));
}
export function semanticFact(fact: Fact) {
  return hashText(JSON.stringify([factSlot(fact), fact.value.state, fact.value.state === "known" ? fact.value.value : fact.value.reason]));
}
function scopeShape(scope: Scope) {
  return scope && Object.keys(scope).length === 9 && [scope.modelId, scope.developerId, scope.channel].every(value => text(value)) &&
    [scope.modelVersion, scope.region, scope.mode, scope.tier, scope.currency, scope.unit].every(value => value === null || text(value));
}

function validateRow(registry: Registry, source: RegisteredSource, row: FieldRow): string | null {
  if (!row || !scopeShape(row.scope) || !fields.includes(row.field) ||
      !row.value || !["known", "unknown"].includes(row.value.state) || !row.validity || !validDate(row.validity.from) ||
      !validDate(row.validity.until) || row.validity.from && row.validity.until && dateOrder(row.validity.from, row.validity.until) >= 0 ||
      !text(row.locator) || !text(row.excerpt) || row.note !== undefined && !text(row.note, 240)) return "invalid_field_row";
  if (!registry.sources.includes(source) || !source.purposes.includes("fact_review")) return "unregistered_fact_source";
  const scope = row.scope;
  const identity = registry.identities.find(identity => identity.id === scope.modelId && identity.developer.id === scope.developerId);
  const affected = source.affected.find(affected => affected.modelId === scope.modelId && affected.channel === scope.channel);
  if (!identity || !affected || scope.region && affected.documentedRegions.length && !affected.documentedRegions.includes(scope.region)) return "field_outside_source_scope";
  if (source.subject.kind === "weight_repository" && scope.channel !== "Weights" || source.subject.kind === "aggregator") {
    return "field_outside_source_scope";
  }
  // Only a catalog-bound snapshot or the specifically reviewed DeepSeek API alias version is admissible.
  const approvedFlash = scope.modelId === "deepseek-v4-1-flash" && scope.developerId === "deepseek" && scope.channel === "DeepSeek" &&
    source.subject.kind === "developer" && source.subject.developerId === "deepseek" && flashApiSources.has(source.url);
  const approvedVersion = identity.snapshot ?? (approvedFlash ? flashVersion : null);
  const requestScoped = row.field.startsWith("route.") || row.field === "identity.request_id";
  if (scope.modelVersion !== approvedVersion && !(scope.modelVersion === null && requestScoped)) return "model_version_not_bound";
  const price = row.field.startsWith("price.");
  const multiplier = row.field.endsWith("_multiplier");
  const weight = row.field.startsWith("weights.");
  if (price && (scope.channel === "Weights" || scope.channel === "Self-hosted" || source.subject.kind === "weight_repository" ||
      !scope.mode || (multiplier
        ? scope.currency !== null || scope.unit !== "base input rate multiplier"
        : !scope.currency || !/^[A-Z]{3}$/.test(scope.currency) || !["1M tokens", "1M input tokens", "1M output tokens"].includes(scope.unit ?? "")))) {
    return "ambiguous_price_scope_or_unit";
  }
  if (!price && scope.currency !== null) return "invalid_nonprice_currency";
  if (price && !multiplier && row.value.state === "known" &&
      (!scope.region || /unknown|unspecified|unconfirmed/i.test(scope.mode ?? "") ||
      row.field === "price.output" && scope.unit === "1M input tokens" ||
      row.field !== "price.output" && scope.unit === "1M output tokens")) return "ambiguous_price_scope_or_unit";
  if (weight && (scope.channel !== "Weights" || source.subject.kind !== "weight_repository" ||
      source.subject.developerId !== scope.developerId)) return "unverified_weight_scope";
  if (/^(route\.|lifecycle\.|access\.)/.test(row.field) && scope.channel === "Weights") return "unverified_service_scope";
  if (row.value.state === "unknown") return text(row.value.reason) ? null : "invalid_unknown_reason";
  const value = row.value.value;
  if (price && (typeof value !== "number" || !Number.isFinite(value) || value < 0)) return "invalid_price_value";
  if (["capability.context", "capability.max_output"].includes(row.field) &&
      (scope.unit !== "tokens" || typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0)) return "invalid_token_limit";
  if (["capability.vision", "capability.tools", "weights.available"].includes(row.field) && typeof value !== "boolean") return "invalid_capability_value";
  if (!price && !["capability.context", "capability.max_output", "capability.vision", "capability.tools", "weights.available"].includes(row.field) &&
      !text(value)) return "invalid_field_value";
  return null;
}

export function parseFieldRows(registry: Registry, source: RegisteredSource, rows: FieldRow[],
  origin: "catalog" | "live", at: string | null, confirmed: string | null = null, due: string | null = null): ParsedFields {
  const facts: Fact[] = [];
  const manual: ManualSignal[] = [];
  const slots = new Map<string, Fact>();
  for (const row of rows) {
    const problem = validateRow(registry, source, row);
    if (problem) {
      manual.push({ code: problem, locator: text(row?.locator) ? row.locator : "unresolved", reason: "Field, value or source scope needs evidence." });
      continue;
    }
    const key = scopeKey(row.scope, row.field);
    const id = hashText(JSON.stringify([source.id, factSlot({ key, validity: row.validity })]));
    const digest = hashText(JSON.stringify([row.locator, row.excerpt, row.scope, row.field, row.value, row.validity, row.note ?? null]));
    const fact: Fact = { id, key, scope: row.scope, field: row.field, value: row.value, validity: row.validity,
      evidence: { sourceId: source.id, url: source.url, locator: row.locator, excerpt: row.excerpt, digest,
        ...(row.note ? { note: row.note } : {}), origin },
      observedAt: at, lastHumanConfirmedAt: confirmed, humanConfirmedValue: origin === "catalog" && confirmed ? row.value : null, due, priority: urgentField(row.field) ? "urgent" : "routine" };
    const previous = slots.get(id);
    if (previous && semanticFact(previous) !== semanticFact(fact)) {
      // Neither conflicting value is silently selected. Preserve both typed rows for conflict reporting.
      manual.push({ code: "conflicting_rows", locator: row.locator, reason: "Same source published conflicting values for this scope and interval." });
    }
    if (!facts.some(existing => existing.id === id && semanticFact(existing) === semanticFact(fact))) facts.push(fact);
    slots.set(id, fact);
  }
  return { facts, manual };
}

export const known = (value: string | number | boolean): FactValue => ({ state: "known", value });
export const unknown = (reason: string): FactValue => ({ state: "unknown", reason });
export const openInterval: Validity = { from: null, until: null };
