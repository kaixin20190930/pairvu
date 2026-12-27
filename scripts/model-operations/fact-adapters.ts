import { models } from "../../lib/models/catalog";
import { snapshot } from "../model-source-watch";
import { hashText } from "./discovery-adapters";
import type { PageResponse } from "./discovery-read";
import { flashVersion, modelScope } from "./fact-baseline";
import { dateOnly, known, openInterval, parseFieldRows, type Field, type FieldRow, type ManualSignal, type ParsedFields } from "./field-facts";
import type { RegisteredSource, Registry } from "./registry";

const deepseekPricing = "https://api-docs.deepseek.com/quick_start/pricing";
const claudeLifecycle = "https://platform.claude.com/docs/en/about-claude/model-deprecations";
export function adapterFor(source: RegisteredSource) {
  return source.url === deepseekPricing ? "deepseek_api_pricing" :
    source.url === claudeLifecycle ? "claude_api_lifecycle" : "evidence_only";
}
function clean(html: string) {
  return html.replace(/<(?:script|style|template)\b[^>]*>[\s\S]*?<\/(?:script|style|template)>/gi, "")
    .replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ").trim();
}

function tables(html: string): string[][][] {
  return [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].slice(0, 100).map(table => {
    const grid: string[][] = [];
    const rows = [...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (rows.length > 1000) throw new Error("table_too_large");
    rows.forEach((row, i) => {
      const current = grid[i] ??= [];
      let column = 0;
      for (const cell of row[1].matchAll(/<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/gi)) {
        const colspan = Number(/\bcolspan=["']?(\d+)/i.exec(cell[1])?.[1] ?? 1);
        const rowspan = Number(/\browspan=["']?(\d+)/i.exec(cell[1])?.[1] ?? 1);
        if (colspan < 1 || colspan > 30 || rowspan < 1 || rowspan > rows.length - i) throw new Error("invalid_table_span");
        while (current[column] !== undefined) column++;
        const value = clean(cell[2]);
        for (let r = i; r < i + rowspan; r++) {
          const line = grid[r] ??= [];
          for (let c = column; c < column + colspan; c++) {
            if (line[c] !== undefined || c > 50) throw new Error("overlapping_table_span");
            line[c] = value;
          }
        }
        column += colspan;
      }
    });
    return grid;
  });
}
function manual(code: string, locator: string, reason: string, excerpt?: string): ManualSignal {
  return { code, locator, reason, ...(excerpt ? { excerpt: excerpt.slice(0, 160), digest: hashText(excerpt) } : {}) };
}
function deepseekRows(html: string): { rows: FieldRow[]; manual: ManualSignal[] } {
  const rows: FieldRow[] = [];
  const signals: ManualSignal[] = [];
  const model = models.find(model => model.id === "deepseek-v4-1-flash")!;
  const table = tables(html).find(table => table[0]?.[0] === "MODEL");
  if (!table) throw new Error("expected_pricing_table_missing");
  const column = table[0].findIndex(cell => /^deepseek-flash(?: \(\d+\))?$/.test(cell));
  const version = table.find(row => row[0] === "MODEL VERSION")?.[column];
  if (column < 3 || !version || !/^[A-Za-z0-9][A-Za-z0-9_.-]{1,100}$/.test(version)) throw new Error("expected_model_column_missing");
  const native = modelScope(model, "DeepSeek", { region: "DeepSeek API", modelVersion: null });
  rows.push({ scope: native, field: "identity.request_id", value: known("deepseek-flash"), validity: openInterval,
    locator: "Model Details / MODEL", excerpt: table[0][column] });
  rows.push({ scope: native, field: "route.target_version", value: known(version), validity: openInterval,
    locator: "Model Details / MODEL VERSION", excerpt: "deepseek-flash | " + version });
  if (version !== flashVersion) {
    signals.push(manual("new_route_version", "Model Details / MODEL VERSION", "Listed alias version differs from the known catalog model. Do not assign new-version rates to the old model.", version));
    return { rows, manual: signals };
  }
  const exact = { ...native, modelVersion: version };
  const ctx = table.find(row => row[0] === "CONTEXT LENGTH")?.[column];
  if (ctx === "1M" || ctx && /^[1-9]\d{0,8}$/.test(ctx)) {
    rows.push({ scope: { ...exact, unit: "tokens" }, field: "capability.context", value: known(ctx === "1M" ? 1_000_000 : Number(ctx)),
      validity: openInterval, locator: "Model Details / CONTEXT LENGTH", excerpt: "deepseek-flash | CONTEXT LENGTH | " + ctx });
  } else signals.push(manual("unknown_context", "Model Details / CONTEXT LENGTH", "Exact token count needs manual confirmation.", ctx));
  const output = table.find(row => row[0] === "MAX OUTPUT")?.[column];
  signals.push(manual("max_output_unresolved", "Model Details / MAX OUTPUT", "Abbreviated limit is retained as evidence without guessing exact token count.", output));
  for (const [label, field] of [["Vision", "capability.vision"], ["Tool Calls", "capability.tools"]] as const) {
    const value = table.find(row => row[0] === "FEATURES" && row[1] === label)?.[column];
    if (value === "✓" || value === "Not supported") rows.push({ scope: exact, field, value: known(value === "✓"),
      validity: openInterval, locator: "Model Details / FEATURES / " + label, excerpt: "deepseek-flash | " + label + " | " + value });
    else signals.push(manual("capability_unresolved", "Model Details / FEATURES / " + label, "Explicit yes/no unavailable.", value));
  }
  signals.push(manual("cache_write_not_disclosed", "Model Details / PRICING", "No separately labelled cache-write quote; do not infer from cache hit or miss rates."));
  const dollarConvention = model.pricing.filter(quote => quote.channel === "DeepSeek");
  const unitDeclared = /Model prices are listed per 1M tokens\./i.test(clean(html));
  const fields: Record<string, Field> = { "1M INPUT TOKENS (CACHE HIT)": "price.cache_read",
    "1M INPUT TOKENS (CACHE MISS)": "price.input_uncached", "1M OUTPUT TOKENS": "price.output" };
  for (const [label, field] of Object.entries(fields)) {
    for (const [labelMode, mode] of [["OFF-PEAK", "Off-peak"], ["PEAK", "Peak"]] as const) {
      const matching = table.filter(row => /^PRICING(?: \(\d+\))?$/.test(row[0]) && row[1] === label && row[2] === labelMode);
      const value = matching.length === 1 ? matching[0][column] : undefined;
      const price = value && /^\$\d+(?:\.\d+)?$/.test(value) ? Number(value.slice(1)) : undefined;
      const quote = dollarConvention.find(quote => quote.mode === mode && quote.currency === "USD" && quote.unit === "1M tokens");
      if (price === undefined || !Number.isFinite(price) || !unitDeclared || !quote) {
        signals.push(manual("unresolved_price", "Model Details / " + label + " / " + labelMode,
          "Price, mode, unit or dollar currency convention not verified; no numeric rate assumed.", value));
        continue;
      }
      rows.push({ scope: { ...exact, mode, currency: "USD", unit: "1M tokens" }, field, value: known(price), validity: openInterval,
        locator: "Model Details / " + label + " / " + labelMode,
        excerpt: "deepseek-flash | " + version + " | " + label + " | " + labelMode + " | " + value,
        note: "Page displays dollar symbol; checked-in quote identifies USD for this exact source and mode. Confirm denomination before adoption." });
    }
  }
  return { rows, manual: signals };
}

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function exactEnglishDay(value: string) {
  const match = /^(\w+) (\d{1,2}), (\d{4})$/.exec(value);
  if (!match || !months.includes(match[1])) return null;
  try { return dateOnly(match[3] + "-" + String(months.indexOf(match[1]) + 1).padStart(2, "0") + "-" + match[2].padStart(2, "0")); }
  catch { return null; }
}

function markdownLifecycleTable(body: string) {
  const lines = body.split(/\r?\n/);
  const cells = (line: string) => line.trim().startsWith("|") && line.trim().endsWith("|")
    ? line.trim().slice(1, -1).split("|").map(cell => clean(cell).replace(/^`([^`]+)`$/, "$1")) : [];
  const start = lines.findIndex(line => cells(line).join("|") === "API model name|Current state|Deprecated|Tentative retirement date");
  if (start < 0 || !cells(lines[start + 1] ?? "").every(cell => /^:?-{3,}:?$/.test(cell)) ||
      cells(lines[start + 1] ?? "").length !== 4) return undefined;
  const rows = [cells(lines[start])];
  for (const line of lines.slice(start + 2)) {
    const row = cells(line);
    if (!row.length) break;
    if (row.length !== 4) throw new Error("invalid_lifecycle_markdown_row");
    rows.push(row);
  }
  return rows;
}

function claudeRows(html: string, source: RegisteredSource, contentType: string): { rows: FieldRow[]; manual: ManualSignal[] } {
  const rows: FieldRow[] = [];
  const signals: ManualSignal[] = [];
  const table = /^text\/markdown(?:;|$)/i.test(contentType) ? markdownLifecycleTable(html) :
    tables(html).find(table => table[0]?.join("|") === "API model name|Current state|Deprecated|Tentative retirement date");
  if (!table) throw new Error("expected_lifecycle_table_missing");
  for (const affected of source.affected.filter(item => item.channel === "Claude API")) {
    const model = models.find(model => model.id === affected.modelId)!;
    const matches = table.slice(1).filter(row => row[0] === model.requestId);
    if (matches.length !== 1) {
      signals.push(manual("lifecycle_model_unresolved", "Model status table / " + model.id,
        "Exact model ID absent or ambiguous; no lifecycle or retirement inferred."));
      continue;
    }
    const row = matches[0];
    const state = ({ Active: "active", Deprecated: "deprecated", Retired: "retired", Preview: "preview" } as Record<string, string>)[row[1]];
    const scope = modelScope(model, "Claude API");
    if (state) rows.push({ scope, field: "lifecycle.state", value: known(state), validity: openInterval,
      locator: "Model status table / " + row[0] + " / Current state", excerpt: row[0] + " | " + row[1] });
    else signals.push(manual("unresolved_lifecycle", "Model status table / " + row[0], "Unknown lifecycle value.", row[1]));
    const announced = exactEnglishDay(row[3] ?? "");
    if (announced && (state === "deprecated" || state === "retired")) {
      rows.push({ scope, field: "lifecycle.retirement", value: known(announced.value), validity: { from: announced, until: null },
        locator: "Model status table / " + row[0] + " / Tentative retirement date", excerpt: row[0] + " | " + row[1] + " | " + row[3],
        note: "Provider labels the retirement date tentative; date-only, exact time and timezone unspecified. Reverify before application." });
    } else if (row[3] && row[3] !== "N/A") signals.push(manual("retirement_not_exact", "Model status table / " + row[0],
      "Tentative lower bound or unknown date is not a confirmed retirement.", row[3]));
  }
  if (!rows.length) throw new Error("no_exact_lifecycle_rows");
  return { rows, manual: signals };
}

export type FieldDocument = ParsedFields & {
  adapter: ReturnType<typeof adapterFor>;
  documentHash: string;
  evidence: { digest: string; excerpt: string }[];
};
export function extractFields(registry: Registry, source: RegisteredSource, response: PageResponse, at: string): FieldDocument {
  if (!/^(text\/(?:html|plain|markdown)|application\/xhtml\+xml)(?:;|$)/i.test(response.contentType)) throw new Error("unsupported_document_content");
  const body = snapshot(response.body); // strips chrome; rejects blocked/empty documents
  const evidence = body.samples.slice(0, 3).map(item => ({ digest: item.hash, excerpt: item.text }));
  const adapter = adapterFor(source);
  if (adapter === "evidence_only") return { adapter, documentHash: body.hash, evidence, facts: [],
    manual: [manual("adapter_not_implemented", "Document", "Registered source read as evidence only; field-specific parser not implemented.")] };
  let extracted;
  try { extracted = adapter === "deepseek_api_pricing" ? deepseekRows(response.body) : claudeRows(response.body, source, response.contentType); }
  catch {
    // Unexpected schema after a usable document read cannot advance typed facts.
    return { adapter, documentHash: body.hash, evidence, facts: [],
      manual: [manual("adapter_schema_unrecognized", "Document", "Expected exact field structure missing; keep prior typed values for manual review.")] };
  }
  const parsed = parseFieldRows(registry, source, extracted.rows, "live", at);
  return { adapter, documentHash: body.hash, evidence, facts: parsed.facts, manual: [...extracted.manual, ...parsed.manual] };
}
