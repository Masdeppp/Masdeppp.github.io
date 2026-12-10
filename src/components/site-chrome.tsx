import type { CSSProperties } from "react";
import { getProfile } from "@/lib/content";
import { getCollection } from "@/lib/edition";
import { ModelCard } from "@/components/edition/model-card";
import { CardGrid } from "@/components/edition/card-grid";

/** Teks konten yang masih placeholder ("TODO ...") tidak ditampilkan. */
const filled = (s: string | undefined) => !!s && !/TODO/i.test(s);

/** Kemiringan kartu di kipas, dari kiri ke kanan. */
const FAN = [-21, -13, -5, 3, 11, 19];

/**
 * Penutup semua halaman: ajakan menghubungi dalam huruf raksasa, dengan
 * kipas kartu koleksi di sebelahnya (klik kartu = terbang ke halamannya).
 * Tautan yang masih placeholder tidak ditampilkan — lebih baik tidak
 * ada daripada mengarah ke tempat yang salah.
 */
export function SiteFooter() {
  const p = getProfile();
  const cards = getCollection();
  const hand = cards.filter((c) => c.kind !== "gold").slice(0, FAN.length);
  const links: Array<[string, string]> = [
    ["GitHub", p.links.github],
    ["LinkedIn", p.links.linkedin],
  ];

  return (
    <footer className="ajak" id="contact">
      <div className="ajak__main">
        <div className="ajak__copy">
          <p className="ajak__big" aria-hidden="true">
            Let’s
            <br />
            talk
          </p>
          <h2 className="sr-only">Contact</h2>
          {filled(p.seeking) && <p className="ajak__note">{p.seeking}</p>}
          <div className="ajak__cta">
            <a className="btn-e btn-e--solid" href={`mailto:${p.links.email}`}>
              Send an email ↗
            </a>
            {links
              .filter(([, href]) => href.startsWith("http"))
              .map(([label, href]) => (
                <a key={label} className="btn-e" href={href} target="_blank" rel="noreferrer">
                  {label} ↗
                </a>
              ))}
          </div>
        </div>
        <CardGrid className="kipas">
          {hand.map((c, i) => (
            <div
              key={c.id}
              className="kipas__slot"
              data-rot={FAN[i]}
              style={{ "--r": `${FAN[i]}deg` } as CSSProperties}
            >
              <ModelCard card={c} total={cards.length - 1} open />
            </div>
          ))}
        </CardGrid>
      </div>
      <div className="ajak__base">
        <span>
          ©{new Date().getFullYear()} {p.name}
        </span>
        <span>
          {p.location.city}, {p.location.country}
        </span>
      </div>
    </footer>
  );
}
