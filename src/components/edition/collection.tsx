"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { land, launch, pendingReturn, plainClick, reducedMotion } from "./flight";

/**
 * KOLEKSI — kartu berbaris zig-zag dengan parallax vertikal.
 *
 * - Kartu yang belum pernah dilihat tampil dari punggungnya, lalu
 *   terbalik saat melewati tengah layar dan terhitung "terkumpul".
 * - Daftar yang sudah terkumpul disimpan di localStorage, jadi kunjungan
 *   berikutnya melanjutkan koleksi yang sama.
 * - Kartu emas terkunci sampai semua kartu lain terkumpul.
 * - Klik kartu yang sudah terbuka → kartu membesar ke tengah, tirai
 *   menutup, halaman proyek dipasang, lalu kartu meluncur ke slotnya
 *   (lihat flight.ts).
 */

export const STORE_KEY = "koleksi:v1";

export function readCollected(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORE_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

export function markCollected(id: string) {
  try {
    const s = readCollected();
    s.add(id);
    localStorage.setItem(STORE_KEY, JSON.stringify([...s]));
  } catch {}
}

export function Collection({
  children,
  goldId,
  total,
}: {
  children: ReactNode;
  goldId: string;
  /** Jumlah kartu yang bisa dikumpulkan (tanpa kartu emas). */
  total: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [gold, setGold] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const slots = [...el.querySelectorAll<HTMLElement>(".koleksi__slot")];
    const cardOf = (s: HTMLElement) => s.querySelector<HTMLElement>(".mcard")!;
    const got = readCollected();
    const reduce = reducedMotion();

    const unlockGold = () => {
      const g = el.querySelector<HTMLElement>(`[data-card="${goldId}"]`);
      if (!g) return;
      g.classList.remove("is-locked");
      g.removeAttribute("aria-disabled");
      g.removeAttribute("tabindex");
      window.setTimeout(() => g.classList.add("is-open"), 300);
      setGold(true);
    };
    const sync = () => {
      const n = slots.filter((s) => {
        const id = cardOf(s).dataset.card!;
        return id !== goldId && got.has(id);
      }).length;
      setCount(n);
      if (n >= total) unlockGold();
    };
    const collect = (card: HTMLElement) => {
      const id = card.dataset.card!;
      if (id === goldId || card.classList.contains("is-open")) return;
      card.classList.add("is-open");
      got.add(id);
      markCollected(id);
      sync();
    };

    // Kartu yang sudah terkumpul di kunjungan sebelumnya langsung terbuka.
    slots.forEach((s) => {
      const c = cardOf(s);
      if (got.has(c.dataset.card!) || reduce) c.classList.add("is-open");
      if (reduce && c.dataset.card !== goldId) got.add(c.dataset.card!);
    });
    sync();

    // Parallax + membalik kartu saat lewat tengah layar.
    const speeds = slots.map((s) => Number(s.dataset.speed) || 0);
    let raf = 0;
    const paint = () => {
      raf = 0;
      const vh = window.innerHeight;
      const wide = window.innerWidth > 760;
      slots.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const base = r.top - (Number(s.style.getPropertyValue("--py").replace("px", "")) || 0);
        const py = reduce || !wide ? 0 : -(base + r.height / 2 - vh / 2) * speeds[i];
        s.style.setProperty("--py", `${py.toFixed(1)}px`);
        const mid = base + py + r.height / 2;
        if (mid < vh * 0.78) collect(cardOf(s));
      });
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    // Kartu dirancang 280×400; di koleksi ia diperbesar (CSS `scale`)
    // supaya mengisi slotnya, yang ukurannya ikut layar seperti di situs
    // kartu koleksi pada umumnya.
    const size = () => {
      const s0 = slots[0];
      if (!s0) return;
      el.style.setProperty("--k", (s0.clientWidth / cardOf(s0).offsetWidth).toFixed(4));
    };
    const resize = () => {
      size();
      ask();
    };
    size();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", resize);

    // Miring 3D + kilau mengikuti kursor.
    const move = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".mcard");
      if (!card || e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width;
      const fy = (e.clientY - r.top) / r.height;
      const tilt = card.querySelector<HTMLElement>(".mcard__tilt");
      if (tilt && !reduce) tilt.style.transform = `rotateX(${((0.5 - fy) * 16).toFixed(1)}deg) rotateY(${((fx - 0.5) * 20).toFixed(1)}deg)`;
      card.style.setProperty("--mx", `${(fx * 100).toFixed(0)}%`);
      card.style.setProperty("--my", `${(fy * 100).toFixed(0)}%`);
    };
    const leave = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".mcard");
      const tilt = card?.querySelector<HTMLElement>(".mcard__tilt");
      if (tilt && !card!.contains(e.relatedTarget as Node)) tilt.style.transform = "";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerout", leave);

    // Klik: kartu tertutup → dibalik dulu; terbuka → terbang ke halamannya.
    const click = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".mcard");
      if (!card) return;
      if (card.classList.contains("is-locked")) {
        e.preventDefault();
        return;
      }
      if (!card.classList.contains("is-open")) {
        e.preventDefault();
        collect(card);
        return;
      }
      if (!plainClick(e)) return;
      const href = card.getAttribute("href");
      if (href && launch(card, href, router)) e.preventDefault();
    };
    el.addEventListener("click", click, true);

    // Pulang dari halaman proyek: selagi tirai masih menutup layar, gulir
    // ke kartu yang tadi dibuka, lalu beri tahu tirai bahwa kartu itulah
    // tempat salinan kartu mendarat.
    const back = pendingReturn();
    const target = back ? el.querySelector<HTMLElement>(`[data-card="${back}"]`) : null;
    if (target) {
      const r = target.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: "instant" });
    }
    paint();
    if (back) requestAnimationFrame(() => land(target));

    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", resize);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerout", leave);
      el.removeEventListener("click", click, true);
      cancelAnimationFrame(raf);
    };
  }, [goldId, total, router]);

  return (
    <>
      {/* Tujuan menu "Collection": tepat di atas bilah judul, jadi setelah
          digulir bilahnya di puncak layar dan kartu pertama langsung
          terlihat. Penanda biasa (bukan bilahnya) karena bilah itu sticky. */}
      <span id="collection" className="koleksi__anchor" aria-hidden="true" />
      <div className="koleksi__bar">
        <p className="koleksi__title">
          Collection<em>model cards</em>
        </p>
        <span className="koleksi__hint">scroll to reveal · click a card to open</span>
        <p className={`koleksi__count${gold ? " is-gold" : ""}`} aria-live="polite">
          <b>{count}</b>
          <span>
            / {total} <span className="koleksi__words">{gold ? "· gold card unlocked ↓" : "cards collected"}</span>
          </span>
          <span className="koleksi__meter" aria-hidden="true">
            <i style={{ width: `${(count / total) * 100}%` }} />
          </span>
        </p>
      </div>
      <div className="koleksi__stage" ref={host}>
        {children}
      </div>
    </>
  );
}
