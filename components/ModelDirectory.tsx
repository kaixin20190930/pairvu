"use client";
import {astraVersions} from "@/lib/models/astra-versions";
import Link from "next/link";
import { markDecisionSignal } from "./DecisionAnalytics";
import { CompareTray, useModelSelection } from "./ModelSelection";
import { useEffect, useState } from "react";
export type DirectoryRow = {
  legacy?: true; routeKey?: string; duration?: boolean; hasTokenQuote?: boolean; restrictedAccess?: true; slug: string; name: string; family: string; channels: string; snapshot: string | null; modelId?: string; nativeApiId?: string; aliases?: string[]; provider: string; open: boolean | null; context: number | null; contextLabel: string; weightLabel?: string;
  price: number | null; priceLabel: string; priceNote: string; priceDate: string; priceSource: string; priceDetailsHref?: string;
  lifecycle: string; status: string; statusSource: string; statusDate: string;
};
// Separate digit groups stay distinct. A dotted release, a hyphenated ID and "63" are not interchangeable.
function searchKey(value: string) {
  return value.trim().toLowerCase().replace(/(\d)[\s-]+(?=\d)/g, "$1_").replace(/[\s-]+/g, "");
}

function matchesPublicField(row: DirectoryRow, search: string) {
  return [row.name, row.slug, row.modelId, row.nativeApiId, row.snapshot, row.family, row.provider, row.channels, ...(row.aliases ?? [])]
    .some(value => value && searchKey(value).includes(search));
}

export function filterDirectory(rows: DirectoryRow[], filters: {query?: string; family?: string; provider: string; weights: string; context: string; price: string; latest?:boolean; hideRestricted?:boolean}, sort: string) {
  const search = searchKey(filters.query ?? "");
  const filtered = rows.filter(row => (!search || matchesPublicField(row, search))
    && (!filters.hideRestricted || !row.restrictedAccess)
    && (!filters.family || filters.family === row.family)
    && (!filters.latest || (!row.legacy && row.lifecycle !== "Deprecated" && row.lifecycle !== "Retired" && (!astraVersions[row.slug] || astraVersions[row.slug].label === "Latest"))) && (!filters.provider || row.provider === filters.provider)
    && (!filters.weights || row.open === (filters.weights === "open"))
    && (!filters.context || (row.context !== null && (filters.context === "large" ? row.context >= 1000000 : row.context < 1000000)))
    && (!filters.price || (row.price !== null && (filters.price === "low" ? row.price < 1 : filters.price === "mid" ? row.price >= 1 && row.price <= 4 : row.price > 4))));
  return filtered.sort((a, b) => {
    if (sort === "name") {const av=astraVersions[a.slug],bv=astraVersions[b.slug];return av&&bv ? bv.version-av.version : a.name.localeCompare(b.name);}
    if (sort.startsWith("price")) {
      if (a.price === null || b.price === null) return a.price === b.price ? a.name.localeCompare(b.name) : a.price === null ? 1 : -1;
      return (a.price - b.price) * (sort === "price-desc" ? -1 : 1) || a.name.localeCompare(b.name);
    }
    if (a.context === null || b.context === null) return a.context === b.context ? a.name.localeCompare(b.name) : a.context === null ? 1 : -1;
    return (a.context - b.context) * (sort === "context-desc" ? -1 : 1) || a.name.localeCompare(b.name);
  });
}
const emptyFilters = {family: "", query: "", provider: "", weights: "", context: "", price: "", latest: false, hideRestricted: false};
type DirectoryState = { filters: typeof emptyFilters; sort: string; expanded: boolean };
let profileReturn: DirectoryState | undefined;

function DirectoryResult({ row, selected, disabled, toggle }: {
  row: DirectoryRow; selected: boolean; disabled: boolean; toggle: () => void;
}) {
  const unknown = !row.hasTokenQuote && !row.duration;
  const weights = row.open === null ? "Weights unconfirmed" : row.open ? "Downloadable weights" : "Closed weights";
  return <article className="directory-result" data-model={row.slug} data-selected={selected}>
    <div className="directory-identity">
      <label className="directory-pick">
        <input type="checkbox" aria-label={`Select ${row.name}`} checked={selected} disabled={disabled} onChange={toggle}/>
        {selected ? "Selected" : "Select"}
      </label>
      <h2><Link href={`/models/${row.slug}`}>{row.name}</Link></h2>
      <p>{row.provider} · {row.legacy ? "Active Legacy" : row.lifecycle}{row.restrictedAccess && " · Invitation-only"}</p>
      {astraVersions[row.slug] && <small>{astraVersions[row.slug].label}</small>}
    </div>
    <div>
      <strong>Context</strong>
      <p>{row.contextLabel}</p>
      <p>{weights}</p>
    </div>
    <div>
      <strong>{row.duration ? "Live sessions" : unknown ? "Hosted price" : "Price per 1M tokens"}</strong>
      <p>{unknown ? row.lifecycle === "Retired" ? "Historical only. No current quote." : "Unconfirmed. No rate assumed." : row.priceLabel}</p>
      {row.priceDetailsHref && <Link href={row.priceDetailsHref}>Full tariff</Link>}
    </div>
    <details>
      <summary>Details &amp; sources</summary>
      <div className="directory-evidence">
        <div>
          <strong>Identity and access</strong>
          <p>Family · {row.family}</p>
          {row.modelId && <p>Model ID · {row.modelId}</p>}
          {row.nativeApiId && <p>Direct API pending · {row.nativeApiId}</p>}
          {row.snapshot && row.snapshot !== row.modelId && <p>Snapshot · {row.snapshot}</p>}
          {!!row.aliases?.length && <p>Related IDs · {row.aliases.join(", ")}</p>}
          <p>Channels · {row.channels}</p>
          {row.weightLabel && <p>{row.weightLabel}</p>}
          <p>{row.status}</p>
          <a href={row.statusSource}>Status source</a> · checked {row.statusDate}
        </div>
        <div>
          <strong>Billing conditions</strong>
          <p>{row.priceLabel}</p>
          {row.priceNote && <p>{row.priceNote}</p>}
          <a href={row.priceSource}>Price source</a> · checked {row.priceDate}
        </div>
      </div>
    </details>
  </article>;
}

export function ModelDirectory({rows}: {rows: DirectoryRow[]}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState("name");
  const [expanded, setExpanded] = useState(false);
  const selection = useModelSelection(rows);

  useEffect(() => {
    const saved: DirectoryState | undefined = window.history.state?.pairvuDirectory ?? profileReturn;
    profileReturn = undefined;
    if (!saved) return;
    setFilters(saved.filters);
    setSort(saved.sort);
    setExpanded(saved.expanded);
  }, [rows]);

  function rememberDirectory(link: HTMLAnchorElement) {
    // Restore only a search that resolves to public catalog text. Picks live independently of filter history.
    const query = filters.query.trim().replace(/\s+/g, " ");
    const search = searchKey(query);
    const publicQuery = search && rows.some(row => matchesPublicField(row, search)) ? query : "";
    const pairvuDirectory: DirectoryState = { filters: { ...filters, query: publicQuery }, sort, expanded };
    if (link.pathname.startsWith("/models/")) profileReturn = pairvuDirectory;
    window.history.replaceState({ ...window.history.state, pairvuDirectory }, "");
  }

  const controls = [
    {key: "family", label: "Family", options: [...new Set(rows.map(row => row.family))].sort().map(value => [value, value])},
    {key: "weights", label: "Weights", options: [["open", "Downloadable weights"], ["closed", "Closed weights"]]},
    {key: "context", label: "Context", options: [["large", "At least 1M tokens"], ["small", "Below 1M tokens"]]},
    {key: "price", label: "Listed input USD / 1M", options: [["low", "Below $1"], ["mid", "$1 to $4"], ["high", "Above $4"]]},
  ];
  const visible = filterDirectory(rows, filters, sort);
  const search = searchKey(filters.query);
  const suggestions = search.length < 2 ? [] : visible.filter(row => searchKey(row.name) !== search).slice(0, 3);
  const reset = () => { setFilters(emptyFilters); setSort("name"); setExpanded(false); };
  return <section aria-label="Model directory" onClickCapture={event => {
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
    if (link) rememberDirectory(link);
  }}>
    <div className="directory-controls directory-search">
      <label>Name, ID or alias<input type="search" autoComplete="off" maxLength={100} placeholder="Try GPT 6.3" value={filters.query} onChange={event => setFilters({...filters, query: event.target.value})}/></label>
      <label>Developer<select value={filters.provider} onChange={event => setFilters({...filters, provider: event.target.value})}>
        <option value="">All</option>{[...new Set(rows.map(row => row.provider))].sort().map(name => <option key={name}>{name}</option>)}
      </select></label>
      <button type="button" onClick={reset}>Reset filters</button>
      {suggestions.length > 0 && <div className="directory-suggestions" role="group" aria-label="Search suggestions">
        {suggestions.map(row => <button key={row.slug} type="button" onClick={() => setFilters({...filters, query:row.name})}>{row.name}</button>)}
      </div>}
      <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
        <summary>Advanced filters{(filters.family || filters.weights || filters.context || filters.price || filters.latest || filters.hideRestricted || sort !== "name") && " · applied"}</summary>
        <div className="directory-advanced">
          {controls.map(control => <label key={control.key}>{control.label}<select value={String(filters[control.key as keyof typeof filters])} onChange={event => setFilters({...filters, [control.key]: event.target.value})}><option value="">All</option>{control.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}
          <label>Order<select value={sort} onChange={event => setSort(event.target.value)}>{[["name", "Name"], ["price-asc", "Input price: low to high"], ["price-desc", "Input price: high to low"], ["context-asc", "Context: low to high"], ["context-desc", "Context: high to low"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><input type="checkbox" checked={filters.hideRestricted} onChange={event => setFilters({...filters,hideRestricted:event.target.checked})}/>Hide invitation-only previews</label>
          <label><input type="checkbox" checked={filters.latest} onChange={event=>setFilters({...filters,latest:event.target.checked})}/>Latest version only</label>
        </div>
        <p className="note">Price bands and ordering use the first listed USD input quote, excluding historical, duration-priced and unpriced quotes. Context bands include nominal windows and exclude unknown limits. Verify license terms for downloadable weights.</p>
      </details>
    </div>
    <CompareTray selection={selection}/>
    <p className="directory-count" aria-live="polite">{visible.length} of {rows.length} models</p>
    {!visible.length && <div className="directory-empty">
      <h2>No models match</h2>
      <p>Try a shorter name or reset your filters. Your selections will stay in place.</p>
      {filters.query && <button type="button" onClick={() => setFilters({...filters, query:""})}>Clear search</button>}
      <button type="button" onClick={reset}>Show all models</button>
    </div>}
    {visible.map(row => <DirectoryResult key={row.slug} row={row} selected={selection.picked.includes(row.slug)}
      disabled={selection.picked.length === 5 && !selection.picked.includes(row.slug)} toggle={() => {
        if (!selection.picked.includes(row.slug)) markDecisionSignal("candidate_selected");
        selection.toggle(row.slug);
      }}/>)}
  </section>;
}
