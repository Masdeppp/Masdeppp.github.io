import type { CSSProperties } from "react";
import Link from "next/link";
import { getProfile, getNow, getSkills } from "@/lib/content";
import { SKILL_LEVEL_LABEL } from "@/lib/schema";
import { CARD_COLORS, COLOR_CYCLE, getCollection, getHeadlineStats } from "@/lib/edition";
import { formatMonth } from "@/lib/work";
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
  const now = getNow();
  const skills = getSkills();
  // Pita skill disebar: kelompok pertama menyeberangi gradasi Tentang →
  // Koleksi, kelompok kedua jadi tulisan raksasa di belakang kartu, sisanya
  // tetap di Toolbox.
  const [tape, backdrop, ...rest] = skills.groups;

  return (
    <main id="main">
      <Hero
        first={first}
        intro={p.bio.short.split(/(?<=\.)\s/)[0]}
        email={p.links.email}
        avatar={p.avatar}
        cards={cards.length - 1}
      />

      <Statement text={p.bio.short} stats={getHeadlineStats()} />

      <section className="koleksi" id="koleksi" aria-label="Koleksi proyek">
        <div className="koleksi__intro">
          {tape && <Pita group={tape} variant="selotip" />}
          <p className="eyebrow">(KOLEKSI) — 02</p>
          <p className="koleksi__lede">
            Tiap proyek adalah satu kartu: masalah, data, label, metrik. Kumpulkan semuanya untuk membuka kartu emas.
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

      {/* Yang sedang dikerjakan: kartu kecil berwarna, satu per entri
          now.json. Tautan ke kartu proyeknya kalau ada relatedWork. */}
      <section className="sekarang" aria-labelledby="sekarang-t">
        <div className="sekarang__head">
          <p className="eyebrow">(SEDANG DIKERJAKAN) — {now.updatedAt}</p>
          <h2 className="sekarang__title" id="sekarang-t">
            Di meja <em>sekarang</em>
          </h2>
        </div>
        <ul className="sekarang__list">
          {now.items.map((item, i) => {
            const c = CARD_COLORS[COLOR_CYCLE[(i + 1) % COLOR_CYCLE.length]];
            return (
              <li key={item.id} className="tiket" style={{ "--bg": c.bg, "--ink": c.ink } as CSSProperties}>
                <div className="tiket__top">
                  <span className="tiket__kind">{item.kind}</span>
                  <span className="tiket__since">sejak {formatMonth(item.startedAt)}</span>
                </div>
                <h3>{item.title.replace(/^Project\s*:\s*/i, "")}</h3>
                <p>{item.description}</p>
                {item.progress !== null && (
                  <span className="tiket__bar" aria-label={`${item.progress}% selesai`}>
                    <i style={{ width: `${item.progress}%` }} />
                  </span>
                )}
                {item.relatedWork && (
                  <Link className="tiket__link" href={`/work/${item.relatedWork}/`}>
                    Lihat kartunya →
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Toolbox: pita skill yang tersisa. Semua pita hiasan (aria-hidden);
          daftar lengkap semua kelompok ada di <ul className="sr-only">. */}
      <section className="toolbox" aria-labelledby="toolbox-t">
        <p className="eyebrow toolbox__eyebrow" id="toolbox-t">
          (TOOLBOX)
        </p>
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
          <Pita key={g.name} group={g} reverse={gi % 2 === 1} />
        ))}
      </section>
    </main>
  );
}
