"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./SupportContact.module.css";

const address = "moxion.ai@gmail.com";
const categories = ["Data correction", "Selection advice", "Account help"] as const;

/** Only exact, published paths supplied by the caller may enter a draft. */
export function supportDraft(category: string, pathname: string | null, publicPaths: readonly string[], fallback: "/" | "/compare") {
  const safeCategory = categories.find(value => value === category) ?? categories[0];
  const page = pathname && /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/.test(pathname) && publicPaths.includes(pathname) ? pathname : fallback;
  return `mailto:${address}?subject=${encodeURIComponent(`Pairvu: ${safeCategory}`)}&body=${encodeURIComponent(`Category: ${safeCategory}\nPage: ${page}`)}`;
}

export function SupportContact({ publicPaths = [], fallback = "/compare" }: { publicPaths?: readonly string[]; fallback?: "/" | "/compare" }) {
  const [category, setCategory] = useState<string>(categories[0]);
  const pathname = usePathname();
  return <details className={styles.contact}>
    <summary>Contact Pairvu</summary>
    <div className={styles.content}>
      <label>What do you need help with?
        <select value={category} onChange={event => setCategory(event.target.value)}>
          {categories.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <a href={supportDraft(category, pathname, publicPaths, fallback)}>Open email draft</a>
      <p>Or select this address and email it manually: <span className={styles.address}>{address}</span></p>
      <p>The draft includes only the category and a public page path. Your comparison results are not attached. Review your message before sending; leave out private files, prompts, credentials and account details. Opening a draft does not send an email.</p>
      <p>Messages are reviewed manually; no response time is guaranteed.</p>
    </div>
  </details>;
}
