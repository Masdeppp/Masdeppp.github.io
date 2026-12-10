import type { Metadata } from "next";
import { getCollection } from "@/lib/edition";
import { ModelCard } from "@/components/edition/model-card";
import { CardGrid } from "@/components/edition/card-grid";

export const metadata: Metadata = {
  title: "Collection",
  description: "Every project as a collectible card: the problem, the data, the metrics, and the technical decisions.",
};

export default function WorkIndex() {
  const cards = getCollection().filter((c) => c.kind === "work");
  const total = getCollection().length - 1;

  return (
    <main id="main" className="halaman">
      <h1 className="halaman__title">
        All <em>cards</em>
      </h1>
      <p className="halaman__lede">
        Each card opens a case study: context, problem, approach &amp; technical decisions, and results.
      </p>
      <CardGrid>
        {cards.map((c) => (
          <ModelCard key={c.id} card={c} total={total} open />
        ))}
      </CardGrid>
    </main>
  );
}
