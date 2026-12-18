"use client";
import {astraVersions} from "@/lib/models/astra-versions";
import Link from "next/link";
import { useState } from "react";
export type DirectoryRow = {
  slug: string; name: string; modelId?: string; aliases?: string[]; provider: string; open: boolean; context: number; contextLabel: string;
  price: number | null; priceLabel: string; priceNote: string; priceDate: string; priceSource: string; priceDetailsHref?: string;
  lifecycle: string; status: string; statusSource: string; statusDate: string;
};
export function filterDirectory(rows: DirectoryRow[], filters: {query?: string; provider: string; weights: string; context: string; price: string; latest?:boolean}, sort: string) {
  const search = filters.query?.trim().toLowerCase();
  const filtered = rows.filter(row => (!search || [row.name, row.slug, row.modelId, ...(row.aliases ?? [])].some(value => value?.toLowerCase().includes(search)))
    && (!filters.latest || (row.lifecycle !== "Deprecated" && row.lifecycle !== "Retired" && (!astraVersions[row.slug] || astraVersions[row.slug].label === "Latest"))) && (!filters.provider || row.provider === filters.provider)
    && (!filters.weights || row.open === (filters.weights === "open"))
    && (!filters.context || (filters.context === "large" ? row.context >= 1000000 : row.context < 1000000))
    && (!filters.price || (row.price !== null && (filters.price === "low" ? row.price < 1 : filters.price === "mid" ? row.price >= 1 && row.price <= 4 : row.price > 4))));
  return filtered.sort((a, b) => {
    if (sort === "name") {const av=astraVersions[a.slug],bv=astraVersions[b.slug];return av&&bv ? bv.version-av.version : a.name.localeCompare(b.name);}
    if (sort.startsWith("price")) {
      if (a.price === null || b.price === null) return a.price === b.price ? a.name.localeCompare(b.name) : a.price === null ? 1 : -1;
      return (a.price - b.price) * (sort === "price-desc" ? -1 : 1) || a.name.localeCompare(b.name);
    }
    return (a.context - b.context) * (sort === "context-desc" ? -1 : 1) || a.name.localeCompare(b.name);
  });
}
export function ModelDirectory({rows}: {rows: DirectoryRow[]}) {
  const [filters, setFilters] = useState({query: "", provider: "", weights: "", context: "", price: "", latest: false});
  const [sort, setSort] = useState("name");
  const controls = [
    {key: "provider", label: "Provider", options: [...new Set(rows.map(row => row.provider))].sort().map(value => [value, value])},
    {key: "weights", label: "Weights", options: [["open", "Downloadable weights"], ["closed", "Closed weights"]]},
    {key: "context", label: "Context", options: [["large", "At least 1M tokens"], ["small", "Below 1M tokens"]]},
    {key: "price", label: "Listed input USD / 1M", options: [["low", "Below $1"], ["mid", "$1 to $4"], ["high", "Above $4"]]},
  ];
  const visible = filterDirectory(rows, filters, sort);
  return <section>
    <div className="directory-controls">
      <label>Name, ID or alias<input type="search" maxLength={100} value={filters.query} onChange={event => setFilters({...filters, query: event.target.value})}/></label>
      {controls.map(control => <label key={control.key}>{control.label}<select value={String(filters[control.key as keyof typeof filters])} onChange={event => setFilters({...filters, [control.key]: event.target.value})}><option value="">All</option>{control.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}
      <label>Order<select value={sort} onChange={event => setSort(event.target.value)}>{[["name", "Name"], ["price-asc", "Input price: low to high"], ["price-desc", "Input price: high to low"], ["context-asc", "Context: low to high"], ["context-desc", "Context: high to low"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label><input type="checkbox" checked={filters.latest} onChange={event=>setFilters({...filters,latest:event.target.checked})}/>Latest version only</label>
      <button type="button" onClick={() => {setFilters({query:"",provider:"",weights:"",context:"",price:"",latest:false});setSort("name");}}>Reset filters</button>
    </div>
    <p aria-live="polite">{visible.length} of {rows.length} models</p>
    {!visible.length && <div>
      <p>No models match. Reset filters or widen the selected bands.</p>
      {filters.query.trim() && <p>Copy this gap note for your own records. Nothing was submitted. <code>Model lookup: {filters.query.trim()} · No match under current filters · Verify provider, API ID and channel.</code></p>}
    </div>}
    <div className="table-wrap"><table className="model-table"><thead><tr><th>Model</th><th>Provider</th><th>Context</th><th>Weights</th><th>Lifecycle and access</th><th>Listed price / 1M</th></tr></thead><tbody>{visible.map(row => <tr key={row.slug}>
      <th><Link href={`/models/${row.slug}`}>{row.name}</Link>{row.modelId && <p>{row.modelId}</p>}{row.aliases?.length && <p>Related IDs: {row.aliases.join(", ")}</p>}{astraVersions[row.slug]&&<> · {astraVersions[row.slug].label}</>}</th><td>{row.provider}</td><td>{row.contextLabel}</td><td>{row.open ? "Downloadable" : "Closed"}</td>
      <td>{row.lifecycle} · {row.status}<p><a href={row.statusSource}>Status source</a> · checked {row.statusDate}</p></td>
      <td>{row.priceLabel}{row.priceDetailsHref&&<> · <Link href={row.priceDetailsHref}>Full tariff</Link></>}<p>{row.priceNote}</p><a href={row.priceSource}>Price source</a> · checked {row.priceDate}</td>
    </tr>)}</tbody></table></div>
    <p>Numeric bands and ordering use the first listed input quote in USD, retaining its billing conditions. Historical and unpriced quotes are excluded from numeric bands. Downloadable weights have model-specific license terms.</p>
  </section>;
}
