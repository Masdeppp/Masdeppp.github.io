import type { CSSProperties } from "react";
import { getProfile, getSkills } from "@/lib/content";
import { SKILL_LEVEL_LABEL } from "@/lib/schema";
import { getCollection, getHeadlineStats } from "@/lib/edition";
import { Hero } from "@/components/edition/hero";
import { Statement } from "@/components/edition/statement";
import { Collection } from "@/components/edition/collection";
import { ModelCard } from "@/components/edition/model-card";
import { Pita } from "@/components/edition/pita";

/* Tiap kartu menempati barisnya sendiri. Posisi mendatar (pusat kartu,
   persen lebar), kecepatan parallax, dan kemiringan bergiliran supaya
   deretannya terasa ditebar tangan, bukan digrid. Parallax-nya kecil
   agar kartu tidak saling menimpa. */
const XS = [30, 72, 22, 64, 36, 76];
const SPEEDS = [0, 0.07, 0.03, 0.09, 0.02, 0.06];
const ROTS = [-4, 3, -2, 4, -3, 2];

export default function Home() {
  const p = getProfile();
  const first = p.name.split(" ")[0];
  const cards = getCollection();
  const gold = cards.find((c) => c.kind === "gold")!;
  const skills = getSkills();
  // Pita skill disebar: kelompok pertama jadi pita hitam di gradasi
  // Tentang → Koleksi, kelompok kedua jadi tulisan raksasa di belakang
  // kartu, sisanya pita hitam (arah sebaliknya) di Toolbox.
  const [tape, backdrop, ...rest] = skills.groups;

  return (
    <main id="main">
      <Hero
        first={first}
        intro={p.bio.short.split(/(?<=\.)\s/)[0]}
        email={p.links.email}
        portraits={p.portraits?.length ? p.portraits : p.avatar ? [p.avatar] : []}
        cards={cards.length - 1}
      />

      <Statement text={p.bio.short} stats={getHeadlineStats()} />

      <section className="koleksi" id="collection" aria-label="Project collection">
        <div className="koleksi__intro">
          {tape && <Pita group={tape} />}
          <p className="koleksi__lede">
            Every project is a card: the problem, the data, the labels, the metrics. Collect them all to unlock the gold card.
          </p>
        </div>
        <Collection goldId={gold.id} total={cards.length - 1}>
          {backdrop && <Pita group={backdrop} variant="latar" />}
          {cards.map((c, i) => (
            <div
              key={c.id}
              className={`koleksi__slot${c.kind === "gold" ? " koleksi__slot--gold" : ""}`}
              data-speed={c.kind === "gold" ? 0 : SPEEDS[i % SPEEDS.length]}
              data-rot={c.kind === "gold" ? 0 : ROTS[i % ROTS.length]}
              style={
                {
                  "--rot": `${c.kind === "gold" ? 0 : ROTS[i % ROTS.length]}deg`,
                  "--x": `${c.kind === "gold" ? 50 : XS[i % XS.length]}%`,
                } as CSSProperties
              }
            >
              <ModelCard card={c} total={cards.length - 1} locked={c.kind === "gold"} />
            </div>
          ))}
        </Collection>
      </section>

      {/* Toolbox: pita skill yang tersisa. Semua pita hiasan (aria-hidden);
          daftar lengkap semua kelompok ada di <ul className="sr-only">. */}
      <section className="toolbox" aria-label="Toolbox">
        <ul className="sr-only">
          {skills.groups.map((g) =>
            g.items.map((s) => (
              <li key={`${g.name}-${s.name}`}>
                {g.name}: {s.name}, {SKILL_LEVEL_LABEL[s.level]}
                {s.note ? `, ${s.note}` : ""}
              </li>
            ))
          )}
        </ul>
        {rest.map((g, gi) => (
          <Pita key={g.name} group={g} reverse={gi % 2 === 0} />
        ))}
      </section>
    </main>
  );
}
