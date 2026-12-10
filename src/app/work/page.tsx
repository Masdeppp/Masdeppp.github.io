import type { Metadata } from "next";
import { getCollection } from "@/lib/edition";
import { ModelCard } from "@/components/edition/model-card";
import { CardGrid } from "@/components/edition/card-grid";

export const metadata: Metadata = {
  title: "Koleksi",
  description: "Semua proyek sebagai kartu koleksi — masalah, data, metrik, dan keputusan teknisnya.",
};

export default function WorkIndex() {
  const cards = getCollection().filter((c) => c.kind === "work");
  const total = getCollection().length - 1;

  return (
    <main id="main" className="halaman">
      <p className="eyebrow">(KOLEKSI LENGKAP)</p>
      <h1 className="halaman__title">
        SEMUA <em>kartu</em>
      </h1>
      <p className="halaman__lede">
        Tiap kartu membuka satu case study: konteks, masalah, pendekatan &amp; keputusan teknis, dan hasilnya.
      </p>
      <CardGrid>
        {cards.map((c) => (
          <ModelCard key={c.id} card={c} total={total} open />
        ))}
      </CardGrid>
    </main>
  );
}
