import type { CSSProperties } from "react";
import type { Skills } from "@/lib/schema";

type Group = Skills["groups"][number];

/**
 * PITA — satu kelompok skill sebagai tulisan raksasa yang bergeser ke
 * samping. Satu model untuk semua: lurus, tanpa pita berwarna, tanpa nama
 * kelompok, tanpa level, warnanya tinta di atas latar terang.
 *
 * - "baris": pita biasa (pembuka koleksi dan Toolbox).
 * - "latar": sama, tapi menempel di tengah layar di belakang kartu koleksi.
 *
 * Semuanya hiasan (aria-hidden); daftar lengkap untuk pembaca layar ada
 * di bagian Toolbox.
 */
export function Pita({
  group,
  variant = "baris",
  reverse = false,
}: {
  group: Group;
  variant?: "baris" | "latar";
  reverse?: boolean;
}) {
  const track = (
    <div className="pita__track">
      {[0, 1].map((copy) => (
        <div className="pita__set" key={copy}>
          {group.items.map((s) => (
            <span className="pita__item" key={s.name}>
              {s.name}
            </span>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div
      className={`pita pita--${variant}${reverse ? " pita--balik" : ""}`}
      aria-hidden="true"
      style={{ "--pita-dur": `${Math.max(60, group.items.length * 12)}s` } as CSSProperties}
    >
      {variant === "latar" ? <div className="pita__pin">{track}</div> : track}
    </div>
  );
}
