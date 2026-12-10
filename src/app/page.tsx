import type { CSSProperties } from "react";
import { getProfile, getNow, getSkills } from "@/lib/content";
import { SKILL_LEVEL_LABEL } from "@/lib/schema";
import { getCollection, getHeadlineStats } from "@/lib/edition";
import { Hero } from "@/components/edition/hero";
import { Statement } from "@/components/edition/statement";
import { Collection } from "@/components/edition/collection";
import { ModelCard } from "@/components/edition/model-card";

/* Kecepatan parallax dan kemiringan tiap kartu, bergiliran. Kartu di
   kolom kanan bergerak sedikit lebih cepat dari kolom kiri — selisih
   itulah yang membuat deretan kartu terasa punya kedalaman. */
const SPEEDS = [0, 0.16, 0.05, 0.2, 0.04, 0.15, 0.08, 0.18];
const ROTS = [-4, 3, -2, 4, -3, 2, -1, 3];

export default function Home() {
  const p = getProfile();
  const first = p.name.split(" ")[0];
  const cards = getCollection();
  const gold = cards.find((c) => c.kind === "gold")!;
  const now = getNow();
  const skills = getSkills();

  return (
    <main id="main">
      <Hero
        first={first}
        city={p.location.city}
        timeZone={p.location.timezone}
        intro={p.bio.short.split(/(?<=\.)\s/)[0]}
        email={p.links.email}
        avatar={p.avatar}
      />

      <Statement text={p.bio.short} stats={getHeadlineStats()} />

      <section className="koleksi" id="koleksi" aria-label="Koleksi proyek">
        <div className="koleksi__intro">
          <p className="eyebrow">(KOLEKSI) — 02</p>
          <p className="koleksi__lede">
            Tiap proyek adalah satu kartu: masalah, data, label, metrik. Kumpulkan semuanya untuk membuka kartu emas.
          </p>
        </div>
        <Collection goldId={gold.id} total={cards.length - 1}>
          {cards.map((c, i) => (
            <div
              key={c.id}
              className={`koleksi__slot${c.kind === "gold" ? " koleksi__slot--gold" : ""}`}
              data-speed={c.kind === "gold" ? 0 : SPEEDS[i % SPEEDS.length]}
              data-rot={c.kind === "gold" ? 0 : ROTS[i % ROTS.length]}
              style={{ "--rot": `${c.kind === "gold" ? 0 : ROTS[i % ROTS.length]}deg` } as CSSProperties}
            >
              <ModelCard card={c} total={cards.length - 1} locked={c.kind === "gold"} />
            </div>
          ))}
        </Collection>
      </section>

      {/* Dua daftar pendek setelah koleksi: apa yang sedang dikerjakan dan
          alat yang dipakai. Isinya tetap dari now.json dan skills.json. */}
      <section className="catatan" aria-labelledby="sekarang">
        <div className="catatan__col">
          <p className="eyebrow" id="sekarang">(SEDANG DIKERJAKAN) — {now.updatedAt}</p>
          <ul className="catatan__now">
            {now.items.map((item) => (
              <li key={item.id}>
                <span className="catatan__kind">{item.kind}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="catatan__col">
          <p className="eyebrow">(TOOLBOX)</p>
          <div className="catatan__tools">
            {skills.groups.map((g) => (
              <div key={g.name}>
                <h3>{g.name}</h3>
                <ul>
                  {g.items.map((s) => (
                    <li key={s.name}>
                      <b>{s.name}</b>
                      <span>
                        {SKILL_LEVEL_LABEL[s.level]}
                        {s.note ? ` · ${s.note}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
