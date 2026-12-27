import Link from "next/link";
import { models } from "@/lib/models/catalog";
import type { CatalogEntry } from "@/lib/models/identity";
import { ProfileSelection } from "./ModelSelection";

const options = models.map(m => ({
  slug: m.slug, name: m.name, routeKey: m.route ? m.routeChannel + "/" + m.route : undefined,
}));

export function ModelProfileActions({ model }: { model: CatalogEntry }) {
  const restriction = model.restrictedAccess ? "Invitation-only preview. Public access and pricing are unconfirmed."
    : model.historical || model.lifecycle === "Deprecated" ? "Historical or retiring model. Review the replacement guidance before evaluating a new route." : undefined;
  return <div className="profile-actions">
    <ProfileSelection slug={model.slug} options={options} restriction={restriction}/>
    {!model.restrictedAccess && <Link className="primary-link-button" href={`/compare?replacement=${model.id}#tasks`}>Find a replacement for {model.name}</Link>}
  </div>;
}
