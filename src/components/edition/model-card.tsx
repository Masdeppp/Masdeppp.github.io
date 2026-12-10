import Link from "next/link";
import type { CSSProperties } from "react";
import { CARD_COLORS, type ModelCard as Card } from "@/lib/edition";
import { CardMedia, CardBackArt } from "./card-media";

/**
 * Satu kartu koleksi: punggung bermotif neuron, muka berisi "model card"
 * proyek (jenis, data, peran, metrik).
 *
 * Komponen ini sengaja tanpa state. Membalik, memiringkan, dan
 * menerbangkan kartu diurus komponen induk (koleksi, halaman proyek)
 * lewat kelas dan atribut data, supaya kartu yang sama bisa dipakai di
 * beranda, di slot halaman proyek, dan sebagai kartu "berikutnya".
 *
 * Tanpa JavaScript, kartu tampil dari mukanya dan tetap tautan biasa.
 */
export function ModelCard({
  card,
  total,
  open = false,
  locked = false,
  asLink = true,
  className = "",
  style,
}: {
  card: Card;
  total: number;
  open?: boolean;
  locked?: boolean;
  asLink?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const c = CARD_COLORS[card.color];
  const cls = [
    "mcard",
    `mcard--${card.kind}`,
    open ? "is-open" : "",
    locked ? "is-locked" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const vars = { "--bg": c.bg, "--ink": c.ink, ...style } as CSSProperties;
  const no = String(card.no).padStart(2, "0");
  const of = String(total).padStart(2, "0");

  const inner = (
    <span className="mcard__tilt">
      <span className="mcard__flip">
        <span className="mcard__face mcard__back" aria-hidden="true">
          <span className="mcard__back-top">MODEL CARDS · {new Date().getFullYear()}</span>
          <CardBackArt letter="D" />
          <span className="mcard__back-bottom">
            {card.kind === "gold" ? "TERKUNCI" : `NO. ${no} / ${of}`}
          </span>
        </span>
        <span className="mcard__face mcard__front">
          <span className="mcard__head">
            <span>{card.label}</span>
            <span className="mcard__type">{card.type}</span>
          </span>
          <span className="mcard__media">
            <CardMedia visual={card.visual} ink={c.ink} />
          </span>
          <span className="mcard__title" style={{ "--len": card.title.length } as CSSProperties}>
            {card.title}
          </span>
          <span className="mcard__facts">
            {card.facts.map(([k, v]) => (
              <span key={k}>
                <small>{k}</small>
                {v}
              </span>
            ))}
          </span>
          <span className="mcard__stat">{card.stat}</span>
          <span className="mcard__foot">
            <span>
              No. {no} · model cards
            </span>
            <b aria-label={`kelangkaan ${card.rarity} dari 4`}>{"★".repeat(card.rarity)}</b>
          </span>
          <i className="mcard__glare" />
          <i className="mcard__holo" />
        </span>
      </span>
    </span>
  );

  if (!asLink) {
    return (
      <span className={cls} style={vars} data-card={card.id} aria-hidden="true">
        {inner}
      </span>
    );
  }

  return (
    <Link
      href={card.href}
      className={cls}
      style={vars}
      data-card={card.id}
      data-color={c.bg}
      data-title={card.title}
      data-no={card.kind === "gold" ? "emas" : String(card.no).padStart(2, "0")}
      aria-label={`${card.title}: ${card.type}, ${card.stat}`}
      aria-disabled={locked || undefined}
      tabIndex={locked ? -1 : undefined}
    >
      {inner}
    </Link>
  );
}
