"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

type Option = { slug: string; name: string; routeKey?: string };
const key = "pairvu.modelPicks";
let memory = "";
let storageUnavailable = false;
const listeners = new Set<() => void>();

function readPicks() {
  if (storageUnavailable) return memory;
  try { return sessionStorage.getItem(key) ?? ""; }
  catch { return memory; }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("pageshow", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("pageshow", notify);
  };
}

// A single tab shares only catalog IDs. Revalidate restored data against this release.
export function useModelSelection(options: Option[]) {
  const saved = useSyncExternalStore(subscribe, readPicks, () => "");
  const picked = [...new Set(saved.split(","))].filter(id => options.some(o => o.slug === id)).slice(0, 5);
  function update(ids: string[]) {
    memory = ids.join(",");
    try {
      if (memory) sessionStorage.setItem(key, memory);
      else sessionStorage.removeItem(key);
    } catch { storageUnavailable = true; }
    listeners.forEach(notify => notify());
  }
  function toggle(slug: string) {
    if (picked.includes(slug)) return update(picked.filter(id => id !== slug));
    if (picked.length >= 5 || !options.some(o => o.slug === slug)) return;
    update([...picked, slug]);
  }
  const items = picked.map(id => options.find(o => o.slug === id)!);
  const routes = items.map(o => o.routeKey).filter(Boolean);
  return { picked, items, toggle, clear: () => update([]), conflict: routes.length !== new Set(routes).size };
}

export function CompareTray({ selection }: { selection: ReturnType<typeof useModelSelection> }) {
  const { picked, items, toggle, clear, conflict } = selection;
  return <div className="compare-tray" role="region" aria-label="Comparison selection">
    <strong aria-live="polite">{picked.length} of 5 selected</strong>
    <button type="button" disabled={!picked.length} onClick={clear}>Clear selection</button>
    {picked.length >= 2 && !conflict ? <Link className="compare-action" href={`/compare?models=${picked.join(",")}`}>Compare selected</Link>
      : <button type="button" className="compare-action" disabled>Compare selected</button>}
    {picked.length > 0 && <div className="selection-items">
      {items.map(({ slug, name }) => <button type="button" className="picked-model" key={slug} onClick={() => toggle(slug)} aria-label={`Remove ${name}`}>{name} ×</button>)}
    </div>}
    {conflict ? <small role="alert">These IDs share a service route. Remove one to compare independent models.</small>
      : picked.length === 5 && <small>Remove a model to add another.</small>}
  </div>;
}

export function ProfileSelection({ slug, options, restriction }: { slug: string; options: Option[]; restriction?: string }) {
  const selection = useModelSelection(options);
  const selected = selection.picked.includes(slug);
  return <div className="profile-selection">
    {restriction ? <p>{restriction} <Link href="/models">Explore other models</Link></p> :
      <button type="button" className="profile-add" disabled={selected || selection.picked.length === 5} onClick={() => selection.toggle(slug)}>
        {selected ? "Added to comparison" : "Add to comparison"}
      </button>}
    {selection.picked.length > 0 && <CompareTray selection={selection}/>}
    {selection.picked.length === 1 && <Link href="/models">Choose another model</Link>}
  </div>;
}
