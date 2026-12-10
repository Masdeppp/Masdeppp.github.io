import type { CSSProperties, ReactNode } from "react";
import { CARD_COLORS, getCollection, type ModelCard as Card } from "@/lib/edition";
import { ModelCard } from "./model-card";
import { ProjectShell } from "./project-shell";

/**
 * Kerangka halaman yang dibuka dari kartu: proyek, perjalanan, kontak.
 *
 *   slot + kartu parkir · judul raksasa yang naik per huruf · fakta
 *   singkat · isi halaman · kartu berikutnya
 *
 * Judul raksasa memakai judul pendek kartu (dibaca layar sebagai hiasan);
 * judul lengkapnya tetap h1 di bawahnya.
 */
export function ProjectPage({
  card,
  eyebrow,
  heading,
  facts,
  next,
  children,
}: {
  card: Card;
  eyebrow: string;
  heading: string;
  facts: Array<[string, ReactNode]>;
  next?: Card | null;
  children: ReactNode;
}) {
  const all = getCollection();
  const total = all.length - 1;
  const c = CARD_COLORS[card.color];
  // Kalau judul lengkap sama dengan judul raksasa, h1 cukup untuk pembaca layar.
  const sameTitle = heading.trim().toLowerCase() === card.title.trim().toLowerCase();
  const position =
    card.kind === "gold"
      ? "EMAS"
      : `${String(card.no).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

  return (
    <ProjectShell id={card.id} bg={c.bg} ink={c.ink} position={position} collect={card.kind !== "gold"}>
      <ModelCard card={card} total={total} open asLink={false} className="is-dock" />

      <main id="main">
        <header className="proj__hero">
          <p className="eyebrow proj__rv">{eyebrow}</p>
          <p className="proj__giant" aria-hidden="true" style={{ "--len": card.title.length } as CSSProperties}>
            {[...card.title].map((ch, i) => (
              <span key={i}>
                <i style={{ transitionDelay: `${120 + i * 38}ms` }}>{ch === " " ? " " : ch}</i>
              </span>
            ))}
          </p>
          <h1 className={sameTitle ? "sr-only" : "proj__h1 proj__rv"}>{heading}</h1>
          <dl className="proj__facts proj__rv">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className="proj__body">{children}</div>

        {next && (
          <section className="proj__next" aria-label="Kartu berikutnya">
            <p className="eyebrow">(BERIKUTNYA) — {next.title}</p>
            <div className="proj__next-slot">
              <ModelCard card={next} total={total} open />
            </div>
            <p className="proj__next-hint">klik kartunya untuk lanjut ↑</p>
          </section>
        )}
      </main>
    </ProjectShell>
  );
}
