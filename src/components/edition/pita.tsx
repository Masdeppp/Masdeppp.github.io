import type { CSSProperties } from "react";
import type { Skills } from "@/lib/schema";

type Group = Skills["groups"][number];

/**
 * PITA — satu kelompok skill sebagai teks yang bergeser ke samping, tanpa
 * nama kelompok dan tanpa level.
 *
 * - "pita": pita hitam lurus selebar layar (pembuka koleksi dan Toolbox).
 *   Dengan `reverse`, arah gesernya dibalik.
 * - "latar": tulisan raksasa yang menempel di tengah layar di belakang
 *   kartu koleksi.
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
  variant?: "pita" | "latar";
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
      style={{ "--pita-dur": `${variant === "latar" ? 70 : Math.max(30, group.items.length * 7)}s` } as CSSProperties}
    >
      {variant === "latar" ? <div className="pita__pin">{track}</div> : track}
    </div>
  );
}
