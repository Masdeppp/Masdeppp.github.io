import type { CSSProperties } from "react";
import { SKILL_LEVEL_LABEL, type Skills } from "@/lib/schema";

type Group = Skills["groups"][number];

/**
 * PITA — satu kelompok skill sebagai teks yang bergeser ke samping.
 *
 * - "pita": versi biasa di bagian Toolbox, dengan label kelompok di atas.
 * - "selotip": pita berwarna yang miring, menyeberangi gradasi antara
 *   Tentang dan Koleksi; nama kelompoknya ikut berjalan di dalam pita.
 * - "latar": tulisan raksasa yang menempel di tengah layar di belakang
 *   kartu koleksi, seperti nama besar di belakang kartu Evan Fasquelle.
 *
 * Semuanya hiasan (aria-hidden); daftar lengkap untuk pembaca layar ada
 * di bagian Toolbox.
 */
export function Pita({
  group,
  variant = "pita",
  reverse = false,
}: {
  group: Group;
  variant?: "pita" | "selotip" | "latar";
  reverse?: boolean;
}) {
  const dur = variant === "latar" ? 70 : Math.max(30, group.items.length * 7);
  const track = (
    <div className="pita__track">
      {[0, 1].map((copy) => (
        <div className="pita__set" key={copy}>
          {variant === "selotip" && <span className="pita__tag">{group.name}</span>}
          {group.items.map((s) => (
            <span className="pita__item" key={s.name}>
              {s.name}
              {variant !== "latar" && <sup>{SKILL_LEVEL_LABEL[s.level]}</sup>}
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
      style={{ "--pita-dur": `${dur}s` } as CSSProperties}
    >
      {variant === "pita" && <span className="pita__label">{group.name}</span>}
      {variant === "latar" ? <div className="pita__pin">{track}</div> : track}
    </div>
  );
}
