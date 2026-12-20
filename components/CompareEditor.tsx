"use client";

import { markDecisionSignal } from "./DecisionAnalytics";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Option = { slug: string; label: string };
export function CompareEditor({ initial, options }: { initial: string[]; options: Option[] }) {
  const [ids, setIds] = useState(initial);
  const router = useRouter();
  const duplicate = ids.some((id, i) => id && ids.indexOf(id) !== i);
  return <form className="directory-controls comparison-editor" onSubmit={event => {
    event.preventDefault();
    if (ids.every(Boolean) && !duplicate) router.push("/compare?models=" + ids.join(","));
  }}>
    {ids.map((value, index) => {
      const label = "Model " + "ABCDE"[index];
      return <div key={index} className="model-slot">
        <label>{label}
          <select required value={value} onChange={event => { if (event.target.value) markDecisionSignal("candidate_selected"); setIds(ids.map((id, i) => i === index ? event.target.value : id)); }}>
            <option value="">Select a model</option>
            {options.map(option => <option key={option.slug} value={option.slug}>{option.label}</option>)}
          </select>
        </label>
        {ids.length > 2 && <button type="button" aria-label={"Remove " + label} onClick={() => setIds(ids.filter((_, i) => i !== index))}>×</button>}
      </div>;
    })}
    {ids.length < 5 && <button type="button" onClick={() => setIds([...ids, ""])}>+ Add model</button>}
    <button className="compare-action" type="submit" disabled={duplicate}>Compare</button>
    {duplicate && <p role="alert">Choose each model only once.</p>}
  </form>;
}
