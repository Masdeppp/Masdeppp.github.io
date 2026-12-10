"use client";

import { useEffect, useRef } from "react";

/**
 * PERKENALAN — kalimat besar yang menyala kata per kata saat di-scroll.
 * Bagiannya "menempel" (sticky) selama satu layar lebih, jadi pembaca
 * mengatur kecepatan nyalanya sendiri lewat scroll.
 *
 * Tanpa JavaScript (atau dengan gerak dikurangi) semua kata langsung
 * menyala; yang redup hanya berlaku setelah html diberi kelas .js.
 */
export function Statement({
  text,
  stats,
}: {
  text: string;
  stats: Array<{ value: string; label: string }>;
}) {
  const host = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const words = [...el.querySelectorAll<HTMLElement>(".tentang__w")];
    const chips = el.querySelector<HTMLElement>(".tentang__stats");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      words.forEach((w) => w.classList.add("is-on"));
      chips?.classList.add("is-on");
      return;
    }
    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.35) / (span * 0.8)));
      words.forEach((w, i) => w.classList.toggle("is-on", i / words.length < p));
      chips?.classList.toggle("is-on", p >= 1);
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    paint();
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="tentang" ref={host} aria-labelledby="tentang-label">
      <div className="tentang__stage">
        <p className="eyebrow" id="tentang-label">(TENTANG) — 01</p>
        <p className="tentang__text">
          {text.split(" ").map((w, i) => (
            <span className="tentang__w" key={i}>
              {w}{" "}
            </span>
          ))}
        </p>
        <ul className="tentang__stats">
          {stats.map((s) => (
            <li key={s.label}>
              <b>{s.value}</b>
              {s.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
