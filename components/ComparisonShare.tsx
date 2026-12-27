"use client";

import { useState } from "react";

type CopyKind = "link" | "summary";

// Both strings are built on the server from the validated comparison, never from the browser location.
export function ComparisonShare({ link, summary }: { link: string; summary: string }) {
  const [result, setResult] = useState<{ kind: CopyKind; manual: boolean }>();
  async function copy(kind: CopyKind) {
    setResult(undefined);
    try {
      await navigator.clipboard.writeText(kind === "link" ? link : summary);
      setResult({ kind, manual: false });
    } catch {
      setResult({ kind, manual: true });
    }
  }

  return <div className="comparison-share">
    <button type="button" onClick={() => copy("link")}>Copy public link</button>
    <button type="button" onClick={() => copy("summary")}>Copy anonymous summary</button>
    <span role="status">{result && (result.manual ? "Clipboard unavailable. Select and copy the text below." : result.kind === "link" ? "Link copied." : "Summary copied.")}</span>
    {result?.manual && <textarea readOnly aria-label="Public comparison text" rows={result.kind === "link" ? 2 : 7}
      value={result.kind === "link" ? link : summary} onFocus={event => event.currentTarget.select()}/>}
    <p className="note">Only the displayed public models and catalog facts are shared. The link opens the latest records. Workload, estimates and local results stay private.</p>
  </div>;
}
