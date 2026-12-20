import { z } from "zod";

export const SWITCH_FILE_BYTES = 5_000_000;
export const SWITCH_CASE_LIMIT = 500;
export const SWITCH_ATTEMPT_LIMIT = 5000;
const MAX_ATTEMPTS_PER_CASE = 20;
const opaque = z.string().max(256).refine(value => value.trim().length > 0);
const note = z.string().max(4000);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const quantity = z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER);
const verdict = z.enum(["pass", "fail", "unknown"]);
export const attemptStatuses = ["ok", "incomplete", "auth", "network", "quota", "access", "timeout", "protocol", "failed"] as const;
const usageSchema = z.object({
  input: count.nullable().optional(), uncachedInput: count.nullable().optional(), cacheRead: count.nullable().optional(),
  cacheWrite: count.nullable().optional(), cacheWrite30m: count.nullable().optional(), cacheWrite12h: count.nullable().optional(),
  output: count.nullable().optional(), reasoning: count.nullable().optional(),
});
const attemptSchema = z.object({
  id: opaque, status: z.enum(attemptStatuses), parsed: z.boolean().nullable(), delivered: z.boolean().nullable(),
  cost: quantity.nullable(), seconds: quantity.nullable(), usage: usageSchema.nullable().optional(),
});
const caseSchema = z.object({
  id: opaque, inputHash: opaque.nullable(), alignmentHash: opaque.nullable(),
  split: z.enum(["holdout", "development", "historical", "unknown"]), scenario: opaque.nullable(),
  qualified: verdict, critical: verdict, reason: note.nullable(), evidence: note.nullable().optional(), diagnostics: note.nullable().optional(),
  attempts: z.array(attemptSchema).max(MAX_ATTEMPTS_PER_CASE),
});
const identitySchema = z.object({ requestedId: opaque.nullable(), returnedId: opaque.nullable(), snapshot: opaque.nullable(),
  channel: opaque.nullable(), route: opaque.nullable(), configHash: opaque.nullable(), verified: z.boolean() });
const supportedCurrencies = new Set(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("currency") : ["USD", "CNY", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "HKD", "SGD"]);
const currencyCode = z.string().regex(/^[A-Z]{3}$/).refine(code => supportedCurrencies.has(code));
const nativeSchema = z.object({
  schemaVersion: z.literal(1), runId: opaque, kind: z.enum(["model", "manual", "rules"]),
  taskVersion: opaque.nullable(), rubricVersion: opaque.nullable(), identity: identitySchema,
  timing: z.enum(["request", "end-to-end", "unknown"]), currency: currencyCode.nullable(),
  costScope: z.enum(["api", "full", "unknown"]), costBasis: z.enum(["estimate", "invoice", "user_reported", "unknown"]),
  cases: z.array(caseSchema).min(1).max(SWITCH_CASE_LIMIT),
});
export type SwitchAttempt = z.infer<typeof attemptSchema>;
export type SwitchCase = z.infer<typeof caseSchema> & { legacyMetadata?: string };
export type SwitchRun = Omit<z.infer<typeof nativeSchema>, "cases"> & { format: "native" | "legacy"; cases: SwitchCase[] };
export type SwitchParseResult = { run: SwitchRun } | { error: string };
const fit = z.enum(["off_prompt", "partial", "on_prompt"]);
const legacyText = z.string().max(32_768);
const legacyQuote = z.object({ exact: z.boolean() });
const legacyResult = z.object({ promptFit: z.object({ status: fit }), wordLimit: z.object({ count, limit: count.nullable(), overBy: count }),
  quotes: z.array(legacyQuote).max(200).optional() });
const legacyRow = z.object({
  id: opaque, mode: opaque, prompt: legacyText, wordLimit: count.nullable(), fit,
  anchor: z.union([legacyText, z.array(legacyText).max(20)]).nullable(), expected: legacyText.nullable(), wordCount: count, characters: count,
  result: legacyResult.nullable().optional(), quotes: z.array(legacyQuote).max(200).optional(),
  productFitAssessment: fit.nullable().optional(), error: z.union([note, z.object({ message: note.optional(), status: z.union([count, note]).optional(), statusCode: z.union([count, note]).optional(), status_code: z.union([count, note]).optional(), code: note.optional(), type: note.optional() })]).nullable().optional(),
});
const legacySchema = z.object({ model: opaque, results: z.array(legacyRow).min(1).max(SWITCH_CASE_LIMIT) });

// Diagnostics refer only to controlled field names and anonymous row numbers.
function schemaError(error: z.ZodError) {
  const path = error.issues[0]?.path ?? [];
  return `Invalid or missing field: ${path.length ? path.map(value => typeof value === "number" ? `row ${value + 1}` : String(value)).join(" / ") : "run format or schema version"}. Check the documented JSON structure and limits.`;
}
function validateRun(run: SwitchRun): string | null {
  const ids = new Set<string>(), attempts = new Set<string>();
  for (const [index, item] of run.cases.entries()) {
    const where = `Case ${index + 1}`;
    if (ids.has(item.id)) return `${where}: duplicate case ID.`;
    ids.add(item.id);
    for (const [attemptIndex, attempt] of item.attempts.entries()) {
      if (attempts.has(attempt.id)) return `${where}, attempt ${attemptIndex + 1}: duplicate attempt ID in the run.`;
      attempts.add(attempt.id);
      if (attempts.size > SWITCH_ATTEMPT_LIMIT) return `Too many attempts (maximum ${SWITCH_ATTEMPT_LIMIT} per run).`;
      if (attempt.delivered === true && (attempt.status !== "ok" || attempt.parsed !== true)) return `${where}: delivered output requires an OK, parsed attempt.`;
      if (attempt.parsed === true && !["ok", "incomplete"].includes(attempt.status)) return `${where}: an operational error cannot contain a successful application parse.`;
      if (attempt.usage?.reasoning != null && attempt.usage.output != null && attempt.usage.reasoning > attempt.usage.output) return `${where}: reasoning tokens exceed billed output tokens.`;
    }
    const last = item.attempts.at(-1);
    if ((!last || last.status !== "ok" || last.parsed !== true || last.delivered !== true) && (item.qualified !== "unknown" || item.critical !== "unknown")) {
      return `${where}: an unexecuted, operationally failed, incomplete or unconfirmed delivery must have unknown content qualification and critical judgment.`;
    }
  }
  return null;
}
function legacyStatus(error: string): SwitchAttempt["status"] {
  if (/\b401\b|expired_secret_key|unauthenticated|authentication|unauthorized/i.test(error)) return "auth";
  if (/\b429\b|quota|rate.limit/i.test(error)) return "quota";
  if (/\b403\b|access.denied|permission/i.test(error)) return "access";
  if (/timeout|timed.out/i.test(error)) return "timeout";
  if (/network|connection/i.test(error)) return "network";
  if (/parse|protocol|json/i.test(error)) return "protocol";
  if (/incomplete|truncated/i.test(error)) return "incomplete";
  return "failed";
}
function legacyCase(row: z.infer<typeof legacyRow>, index: number): SwitchCase | string {
  const metadata = JSON.stringify([row.mode, row.prompt, row.wordLimit, row.fit, row.anchor, row.expected, row.wordCount, row.characters]);
  const base = { id: row.id, inputHash: null, alignmentHash: null, split: "unknown" as const, scenario: row.mode,
    critical: "unknown" as const, legacyMetadata: metadata };
  const error = typeof row.error === "string" ? row.error : row.error ? [row.error.status, row.error.statusCode, row.error.status_code, row.error.code, row.error.type, row.error.message].filter(value => value != null).join(" ") || "Reported failure" : "";
  if (row.result && error) return `Legacy case ${index + 1}: both a result and an error were supplied.`;
  if (!row.result) {
    if (row.productFitAssessment || row.quotes?.length) return `Legacy case ${index + 1}: application evidence is present without a result.`;
    return { ...base, qualified: "unknown", reason: error ? error.slice(0, 4000) : "No execution result supplied.",
      attempts: error ? [{ id: `legacy-attempt-${index + 1}`, status: legacyStatus(error), parsed: null, delivered: null, cost: null, seconds: null }] : [] };
  }
  const { wordLimit, promptFit } = row.result;
  const quotes = row.quotes ?? row.result.quotes;
  if (row.quotes && row.result.quotes && JSON.stringify(row.quotes) !== JSON.stringify(row.result.quotes)) return `Legacy case ${index + 1}: inconsistent quote lists.`;
  const assessment = row.productFitAssessment;
  const matches = quotes?.filter(quote => quote.exact).length;
  const wordMatch = wordLimit.count === row.wordCount && wordLimit.limit === row.wordLimit
    && wordLimit.overBy === (row.wordLimit === null ? 0 : Math.max(0, row.wordCount - row.wordLimit));
  const labelAgreement = assessment ? assessment === promptFit.status : null;
  const qualified = labelAgreement !== true || !quotes ? "unknown" : assessment === row.fit && quotes.length > 0 && matches === quotes.length && wordMatch ? "pass" : "fail";
  const delivered = labelAgreement === false ? false : labelAgreement && quotes !== undefined ? true : null;
  const critical = delivered && row.fit === "off_prompt" && assessment === "on_prompt" ? "fail" : "unknown";
  return { ...base, qualified, critical, reason: labelAgreement === false ? "Legacy structure anomaly: raw and application topic labels disagree. Delivery and qualification require review." : "Provisional legacy qualification from the imported topic label, displayed quotations and word-count checks.",
    diagnostics: `Expected topic: ${row.fit}; raw label: ${promptFit.status}; application label: ${assessment ?? "unknown"}; displayed exact quotations: ${quotes ? `${matches}/${quotes.length}` : "unknown"}; word-count/limit check: ${wordMatch ? "pass" : "fail"}. ${critical === "fail" ? "Legacy critical error: off-topic input was classified on-topic." : "Independent critical judgment unavailable."}`,
    attempts: [{ id: `legacy-attempt-${index + 1}`, status: "ok", parsed: true, delivered, cost: null, seconds: null }] };
}
export function parseSwitchRun(text: string): SwitchParseResult {
  if (text.length > SWITCH_FILE_BYTES || new TextEncoder().encode(text).length > SWITCH_FILE_BYTES) return { error: "File exceeds the 5 MB limit." };
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return { error: "Invalid JSON. Select a valid JSON results file." }; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { error: "Expected a JSON run object." };
  let run: SwitchRun;
  if (Object.hasOwn(parsed, "schemaVersion")) {
    const result = nativeSchema.safeParse(parsed);
    if (!result.success) return { error: schemaError(result.error) };
    run = { ...result.data, format: "native" };
  } else {
    const result = legacySchema.safeParse(parsed);
    if (!result.success) return { error: schemaError(result.error) };
    const cases: SwitchCase[] = [];
    for (const [index, row] of result.data.results.entries()) {
      const item = legacyCase(row, index);
      if (typeof item === "string") return { error: item };
      cases.push(item);
    }
    run = { schemaVersion: 1, format: "legacy", runId: "legacy-import", kind: "model", taskVersion: null, rubricVersion: null,
      identity: { requestedId: result.data.model, returnedId: null, snapshot: null, channel: null, route: null, configHash: null, verified: false },
      timing: "unknown", currency: null, costScope: "unknown", costBasis: "unknown", cases };
  }
  const error = validateRun(run);
  return error ? { error } : { run };
}

// Downloadable examples are fictional and demonstrate equal totals with a new failure.
export function fictionalSwitchTemplate(side: "baseline" | "candidate") {
  return {
    schemaVersion: 1, runId: `fictional-${side}`, kind: "model", taskVersion: "fictional-task-v1", rubricVersion: "fictional-rubric-v1",
    identity: { requestedId: `fictional-model-${side}`, returnedId: `fictional-model-${side}`, snapshot: `fictional-snapshot-${side}`,
      channel: "fictional-channel", route: `fictional-route-${side}`, configHash: `fictional-config-${side}`, verified: false },
    timing: "end-to-end", currency: "USD", costScope: "full", costBasis: "estimate",
    cases: [1, 2, 3].map(number => ({ id: `fictional-case-${number}`, inputHash: `fictional-input-${number}`, alignmentHash: `fictional-alignment-${number}`,
      split: "holdout", scenario: "fictional-scenario", qualified: number === (side === "baseline" ? 3 : 2) ? "fail" : "pass", critical: "pass",
      reason: "Fictional template outcome for demonstration only.", attempts: [{ id: `fictional-attempt-${number}`, status: "ok", parsed: true, delivered: true, cost: side === "baseline" ? 0.008 : 0.003, seconds: 1 }] })),
  };
}
