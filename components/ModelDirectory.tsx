"use client";
import {astraVersions} from "@/lib/models/astra-versions";
import Link from "next/link";
import { markDecisionSignal } from "./DecisionAnalytics";
import { useEffect, useState } from "react";
export type DirectoryRow = {
  restrictedAccess?: true; slug: string; name: string; family: string; channels: string; snapshot: string | null; modelId?: string; nativeApiId?: string; aliases?: string[]; provider: string; open: boolean | null; context: number | null; contextLabel: string; weightLabel?: string;
  price: number | null; priceLabel: string; priceNote: string; priceDate: string; priceSource: string; priceDetailsHref?: string;
  lifecycle: string; status: string; statusSource: string; statusDate: string;
};
function matchesPublicField(row: DirectoryRow, search: string) {
  return [row.name, row.slug, row.modelId, row.nativeApiId, row.snapshot, row.family, row.provider, row.channels, ...(row.aliases ?? [])]
    .some(value => value?.toLowerCase().includes(search));
}

export function filterDirectory(rows: DirectoryRow[], filters: {query?: string; family?: string; provider: string; weights: string; context: string; price: string; latest?:boolean; hideRestricted?:boolean}, sort: string) {
  const search = filters.query?.trim().toLowerCase();
  const filtered = rows.filter(row => (!search || matchesPublicField(row, search))
    && (!filters.hideRestricted || !row.restrictedAccess)
    && (!filters.family || filters.family === row.family)
    && (!filters.latest || (row.lifecycle !== "Deprecated" && row.lifecycle !== "Retired" && (!astraVersions[row.slug] || astraVersions[row.slug].label === "Latest"))) && (!filters.provider || row.provider === filters.provider)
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
type DirectoryState = { filters: typeof emptyFilters; sort: string; picked: string[] };

export function ModelDirectory({rows}: {rows: DirectoryRow[]}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState("name");
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    const saved: DirectoryState | undefined = window.history.state?.pairvuDirectory;
    if (!saved) return;
    setFilters(saved.filters);
    setSort(saved.sort);
    setPicked(saved.picked.filter(id => rows.some(row => row.slug === id)));
  }, [rows]);

  // Scope the return state to this directory visit. Never save arbitrary search text.
  function rememberDirectory() {
    const query = filters.query.trim();
    const publicQuery = rows.some(row => matchesPublicField(row, query.toLowerCase())) ? query : "";
    const pairvuDirectory: DirectoryState = { filters: { ...filters, query: publicQuery }, sort, picked };
    window.history.replaceState({ ...window.history.state, pairvuDirectory }, "");
  }

  function toggle(slug: string) {
    if (!picked.includes(slug) && picked.length < 5) markDecisionSignal("candidate_selected");
    setPicked(list => list.includes(slug) ? list.filter(id => id !== slug) : list.length < 5 ? [...list, slug] : list);
  }
  const controls = [
    {key: "family", label: "Family", options: [...new Set(rows.map(row => row.family))].sort().map(value => [value, value])},
    {key: "provider", label: "Developer", options: [...new Set(rows.map(row => row.provider))].sort().map(value => [value, value])},
    {key: "weights", label: "Weights", options: [["open", "Downloadable weights"], ["closed", "Closed weights"]]},
    {key: "context", label: "Context", options: [["large", "At least 1M tokens"], ["small", "Below 1M tokens"]]},
    {key: "price", label: "Listed input USD / 1M", options: [["low", "Below $1"], ["mid", "$1 to $4"], ["high", "Above $4"]]},
  ];
  const visible = filterDirectory(rows, filters, sort);
  return <section onClickCapture={event => {
    if (event.target instanceof Element && event.target.closest("a[href]")) rememberDirectory();
  }}>
    <div className="directory-controls">
      <label>Name, ID or alias<input type="search" maxLength={100} value={filters.query} onChange={event => setFilters({...filters, query: event.target.value})}/></label>
      {controls.map(control => <label key={control.key}>{control.label}<select value={String(filters[control.key as keyof typeof filters])} onChange={event => setFilters({...filters, [control.key]: event.target.value})}><option value="">All</option>{control.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}
      <label>Order<select value={sort} onChange={event => setSort(event.target.value)}>{[["name", "Name"], ["price-asc", "Input price: low to high"], ["price-desc", "Input price: high to low"], ["context-asc", "Context: low to high"], ["context-desc", "Context: high to low"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label><input type="checkbox" checked={filters.hideRestricted} onChange={event => setFilters({...filters,hideRestricted:event.target.checked})}/>Hide invitation-only previews</label>
      <label><input type="checkbox" checked={filters.latest} onChange={event=>setFilters({...filters,latest:event.target.checked})}/>Latest version only</label>
      <button type="button" onClick={() => {setFilters(emptyFilters);setSort("name");}}>Reset filters</button>
    </div>
    <div className="compare-tray">
      <strong aria-live="polite">{picked.length} of 5 selected</strong>
      {picked.map(slug => {
        const name = rows.find(row => row.slug === slug)!.name;
        return <button type="button" className="picked-model" key={slug} onClick={() => toggle(slug)} aria-label={`Remove ${name}`}>{name} ×</button>;
      })}
      <button type="button" disabled={!picked.length} onClick={() => setPicked([])}>Clear selection</button>
      {picked.length >= 2 ? <Link className="compare-action" href={`/compare?models=${picked.join(",")}`}>Compare selected</Link>
        : <button type="button" className="compare-action" disabled>Compare selected</button>}
      {picked.length === 5 && <small>Remove a model to add another.</small>}
    </div>
    <p aria-live="polite">{visible.length} of {rows.length} models</p>
    {!visible.length && <div>
      <p>No models match. Reset filters or widen the selected bands.</p>
      {filters.query.trim() && <p>Copy this gap note for your own records. Nothing was submitted. <code>Model lookup: {filters.query.trim()} · No match under current filters · Verify provider, API ID and channel.</code></p>}
    </div>}
    <div className="table-wrap model-browser" tabIndex={0} role="region" aria-label="Model directory"><table className="model-table"><thead><tr><th>Pick</th><th>Model</th><th>Developer and family</th><th>Context</th><th>Weights</th><th>Lifecycle and access</th><th>Listed price · per 1M tokens unless shown USD/min</th></tr></thead><tbody>{visible.map(row => <tr key={row.slug} aria-selected={picked.includes(row.slug)}>
      <td><input type="checkbox" aria-label={`Select ${row.name}`} checked={picked.includes(row.slug)} onChange={() => toggle(row.slug)} disabled={picked.length === 5 && !picked.includes(row.slug)}/></td>
      <th><Link href={`/models/${row.slug}`}>{row.name}</Link>{row.modelId && <p>{row.modelId}</p>}{row.nativeApiId && <p>Direct API pending · {row.nativeApiId}</p>}{row.snapshot && row.snapshot !== row.modelId && <p>Snapshot: {row.snapshot}</p>}{row.aliases?.length && <p>Related IDs: {row.aliases.join(", ")}</p>}{astraVersions[row.slug]&&<> · {astraVersions[row.slug].label}</>}</th><td>{row.provider} · {row.family}<p>Channels · {row.channels}</p></td><td>{row.contextLabel}</td><td>{row.weightLabel ?? (row.open === null ? "Unconfirmed" : row.open ? "Downloadable" : "Closed")}</td>
      <td>{row.lifecycle} · {row.status}<p><a href={row.statusSource}>Status source</a> · checked {row.statusDate}</p></td>
      <td>{row.priceLabel}{row.priceDetailsHref&&<> · <Link href={row.priceDetailsHref}>Full tariff</Link></>}<p>{row.priceNote}</p><a href={row.priceSource}>Price source</a> · checked {row.priceDate}</td>
    </tr>)}</tbody></table></div>
    <p>Numeric bands and ordering use the first listed input quote in USD, retaining its billing conditions. Historical, duration-priced and unpriced quotes are excluded from numeric token-price bands. Context bands use listed windows, including explicitly nominal values; exact shared capacity may need verification. Unknown context is excluded from numeric context bands. Downloadable weights have model-specific license terms.</p>
  </section>;
}
