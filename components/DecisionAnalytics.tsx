"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { decisionFlagsV2, decisionPurposeV2, type DecisionFlagV2 } from "@/lib/analytics/decision-signals";
import { useEffect, useRef } from "react";

export function DecisionAnalytics({ paths, sourceRoles }: { paths: string[]; sourceRoles: Record<string, string> }) {
  const pathname = usePathname();
  const session = useRef<string | null>(null);
  useEffect(() => {
    if (!paths.includes(pathname) || navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    try { if (sessionStorage.getItem("pairvu.metrics.optout") === "1") return; } catch { return; }
    session.current ??= crypto.randomUUID();
    const id = crypto.randomUUID();
    const flags: Record<string, boolean> = {
      model_click: false, comparison_click: false,
      task_coding: false, task_context: false, task_batch: false,
      source_specification: false, source_pricing: false, source_evaluation: false, source_availability: false,
    };
    let sent = false;
    function finish() {
      if (sent || !measurementAllowed()) return;
      sent = true;
      const payload = JSON.stringify({ eventName: "landing_view", idempotencyKey: id, anonymousSessionId: session.current, pagePath: pathname, properties: { purpose: "model_decision_v1", ...flags } });
      void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true, credentials: "omit" }).catch(() => {});
    }
    function click(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!target) return;
      const url = new URL(target.href, location.href);
      if (url.origin === location.origin && paths.includes(url.pathname)) {
        if (url.pathname.startsWith("/models/")) flags.model_click = true;
        if (url.pathname.startsWith("/compare/")) flags.comparison_click = true;
        const task = target.closest<HTMLElement>("[data-decision-task]")?.dataset.decisionTask;
        if (task && ["coding", "context", "batch"].includes(task) && url.pathname.startsWith("/models/")) flags[`task_${task}`] = true;
      } else {
        const knownRole = sourceRoles[url.origin + url.pathname.replace(/\/$/, "")];
        const declaredRole = target.dataset.sourceRole;
        const role = knownRole && declaredRole && ["specification", "pricing", "evaluation", "availability"].includes(declaredRole) ? declaredRole : knownRole;
        if (role) flags[`source_${role}`] = true;
      }
    }
    document.addEventListener("click", click, true);
    window.addEventListener("pagehide", finish);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("pagehide", finish);
      finish();
    };
  }, [pathname, paths, sourceRoles]);
  return null;
}

export function markDecisionSignal(flag: DecisionFlagV2) {
  window.dispatchEvent(new CustomEvent("pairvu:decision-signal", { detail: flag }));
}

// Keep the v1 page lifecycle above intact; v2 measures each parameter navigation separately.
export function measurementAllowed() {
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return false;
  try { return sessionStorage.getItem("pairvu.metrics.optout") !== "1"; } catch { return false; }
}
function comparisonIds(query: string) {
  const params = new URLSearchParams(query);
  const keys = [...params.keys()];
  if (keys.length === 1 && keys[0] === "models") return params.get("models");
  if (keys.length === 2 && params.has("a") && params.has("b")) return [params.get("a"), params.get("b")].join(",");
  return null;
}
export function DecisionAnalyticsV2({ paths, sourceRoles }: { paths: string[]; sourceRoles: Record<string, string> }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const session = useRef<string | null>(null);
  useEffect(() => {
    if (!paths.includes(pathname) || !measurementAllowed()) return;
    session.current ??= crypto.randomUUID();
    const id = crypto.randomUUID();
    const flags = Object.fromEntries(decisionFlagsV2.map(flag => [flag, false])) as Record<DecisionFlagV2, boolean>;
    const params = new URLSearchParams(query);
    const replacementEntry = [...params.keys()].length === 1 ? params.get("replacement") : null;
    let taskInteracted = false;
    let sent = false;
    function finish() {
      if (sent || !measurementAllowed()) return;
      sent = true;
      const payload = JSON.stringify({ eventName: "landing_view", idempotencyKey: id, anonymousSessionId: session.current, pagePath: pathname, properties: { purpose: decisionPurposeV2, ...flags } });
      void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true, credentials: "omit" }).catch(() => {});
    }
    function onSignal(event: Event) {
      const flag: unknown = (event as CustomEvent).detail;
      if (flag === "candidate_selected") flags.candidate_selected = true;
      if (pathname === "/compare" && typeof flag === "string" && flag.startsWith("task_") && Object.hasOwn(flags, flag)) {
        flags[flag as DecisionFlagV2] = true;
        taskInteracted = true;
        observeResult();
      }
    }
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!target) return;
      const url = new URL(target.href, location.href);
      if (pathname === "/compare") {
        const task = target.closest<HTMLElement>("[data-decision-task]")?.dataset.decisionTask;
        const flag = `task_${task}_interaction`;
        if (Object.hasOwn(flags, flag)) {
          flags[flag as DecisionFlagV2] = true;
          taskInteracted = true;
          observeResult();
        }
      }
      const knownRole = sourceRoles[url.origin + url.pathname.replace(/\/$/, "")];
      const declaredRole = target.dataset.decisionSourceRole ?? target.dataset.sourceRole;
      const role = knownRole && declaredRole && Object.hasOwn(flags, `source_${declaredRole}`) ? declaredRole : knownRole;
      if (role && Object.hasOwn(flags, `source_${role}`)) flags[`source_${role}` as DecisionFlagV2] = true;
    }
    function observeResult() {
      if (pathname !== "/compare" || location.pathname !== pathname || new URLSearchParams(location.search).toString() !== query) return;
      // A server-validated comparison marker is present only for a successfully rendered result.
      const rendered = document.querySelector<HTMLElement>("[data-comparison-result]")?.dataset.comparisonResult;
      if (rendered && rendered === comparisonIds(query)) flags.comparison_rendered = true;
      const renderedEntry = document.querySelector<HTMLElement>("[data-replacement-entry]")?.dataset.replacementEntry;
      if ((taskInteracted || (replacementEntry && replacementEntry === renderedEntry)) && document.querySelector('[data-replacement-advice="true"]')) flags.replacement_advice_viewed = true;
    }
    observeResult();
    const root = pathname === "/compare" ? document.querySelector("main.model-shell") : null;
    const observer = root ? new MutationObserver(observeResult) : null;
    if (root) observer?.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-comparison-result", "data-replacement-advice", "data-replacement-entry"] });
    document.addEventListener("click", onClick, true);
    window.addEventListener("pairvu:decision-signal", onSignal);
    window.addEventListener("pagehide", finish);
    return () => {
      observer?.disconnect();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pairvu:decision-signal", onSignal);
      window.removeEventListener("pagehide", finish);
      finish();
    };
  }, [pathname, query, paths, sourceRoles]);
  return null;
}

export function DecisionPrivacyControl() {
  return <button type="button" onClick={event => {
    try {
      sessionStorage.setItem("pairvu.metrics.optout", "1");
      event.currentTarget.textContent = "Measurement paused for this tab. Reload to apply.";
    } catch {
      event.currentTarget.textContent = "Enable Do Not Track in your browser to pause measurement.";
    }
  }}>Pause decision measurement for this tab</button>;
}
