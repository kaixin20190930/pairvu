import type { Metadata } from "next";
import Link from "next/link";
import { ModelDirectory } from "@/components/ModelDirectory";
import { models, formatTokens, priceText, fxSnapshot } from "@/lib/models/catalog";
import { channelText } from "@/lib/models/identity";

export const metadata: Metadata = {
  title: "AI Model Directory: Specs, Pricing and Sources",
  description: "Browse source-linked AI models with exact versions, context, pricing status, and links to available comparisons.",
  alternates: { canonical: "/models" },
};

export default function Page() {
  const rows = models.map(model => {
    const quote = model.pricing[0];
    const input = model.inputQuote;
    return {
      legacy: model.legacy, slug: model.id, routeKey: model.route ? model.routeChannel + "/" + model.route : undefined, restrictedAccess: model.restrictedAccess, name: model.name, modelId: model.modelId, nativeApiId: model.nativeApiId, aliases: model.aliases,
      provider: model.developer.name, family: model.family.name, snapshot: model.version.snapshot,
      channels: channelText(model), open: model.openWeights, context: model.contextTokens,
      contextLabel: model.nominalContext ?? (model.contextTokens === null ? "Not disclosed" : `${formatTokens(model.contextTokens)} ${model.task === "Decision" ? "input tokens" : "tokens"}`),
      duration: Boolean(quote.durationRates), hasTokenQuote: quote.inputPerMillion !== undefined,
      weightLabel: model.nativeWeightId || model.nativeApiId ? model.licenseAndWeights : undefined, price: input === undefined ? null
        : quote.currency === "CNY" ? input / fxSnapshot.cnyPerUsd : input,
      priceLabel: priceText(quote), priceNote: quote.inputPerMillion !== undefined || quote.durationRates ? quote.note ?? "" : "",
      priceDate: quote.accessedAt, priceSource: quote.source.url, priceDetailsHref: quote.detailsHref,
      lifecycle: model.status, status: model.availabilityStatus ?? "Current access not verified",
      statusSource: model.statusSource.url, statusDate: model.statusSource.accessed,
    };
  });
  return <main className="model-shell directory-page">
    <h1>AI model directory</h1>
    <p className="lede">Select two to five models to compare, or <Link href="/compare#tasks">choose by task</Link>.</p>
    <ModelDirectory rows={rows}/>
    <div className="pill-links">
      <Link href="/compare">Compare models</Link><Link href="/benchmarks">Browse benchmarks</Link><Link href="/llm-pricing">Review pricing</Link>
    </div>
  </main>;
}
