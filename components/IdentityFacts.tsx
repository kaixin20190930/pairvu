import { channelText, versionText, type CatalogEntry } from "@/lib/models/identity";

export function IdentityFacts({ model }: { model: CatalogEntry }) {
  const { version, artifacts, forwarding } = model;
  const { service, weights } = model.reviews;
  return <>
    <div><dt>Developer · family</dt><dd>{model.developer.name} · {model.family.name}</dd></div>
    <div><dt>Service and deployment</dt><dd>{channelText(model)}</dd></div>
    {service && <div><dt>Channel review</dt>
      <dd>{service.scope}</dd>
      <dd className="identity-source"><a href={service.source.url}>Channel source</a> · checked {service.source.accessed}</dd>
      {weights && <dd className="identity-source"><a href={weights.source.url}>Weight release</a> · checked {weights.source.accessed}</dd>}
    </div>}
    <div><dt>Version evidence</dt>
      <dd>{versionText(model)}</dd>
      <dd className="identity-source"><a href={version.source.url}>Source</a> · {version.source.accessed}</dd>
    </div>
    {artifacts && <div><dt>Weight formats</dt>
      <dd>{artifacts.map(artifact => <a className="artifact-link" href={artifact.source.url} key={artifact.format}>{artifact.format}</a>)}</dd>
    </div>}
    {forwarding && <div><dt>Documented forwarding</dt>
      <dd>{forwarding.requested} → {forwarding.replacement}</dd>
      <dd className="identity-source">{forwarding.channel} · {forwarding.condition} · <a href={forwarding.source.url}>Policy</a> checked {forwarding.source.accessed}</dd>
    </div>}
  </>;
}
