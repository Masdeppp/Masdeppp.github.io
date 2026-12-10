"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";

/**
 * LOGO — tulisan "deva" di pojok kiri atas.
 *
 * Saat kursor mendekat (hover/fokus pada tautan pembungkusnya), huruf-hurufnya
 * terguling ke atas satu per satu dan logonya berbalik masuk di tempat yang
 * sama, seperti kartu yang dibalik.
 *
 * Logonya: kartu koleksi kecil yang dimiringkan (lengkap dengan lubang
 * gantungannya), dengan huruf "d" dilubangi di tengah. Batang "d"-nya miring
 * seperti garis miring di /ML, /NLP, /Web, /Data. Warnanya currentColor,
 * jadi ikut blend "difference" di menu sampul.
 *
 * Logo ini melayang (position: fixed, .float-logo) dan ikut saat halaman
 * digulir. Begitu digulir sedikit (useCompact), tautannya mendapat
 * .is-compact: tulisan "deva" berganti jadi logo d, seperti saat disentuh.
 */
export function Brand({ name }: { name: string }) {
  // useId berisi karakter yang tidak aman di url(#...), jadi dibersihkan.
  const cut = `brand-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const word = name.toLowerCase();
  return (
    <span className="brand">
      <span className="brand__word" aria-hidden="true">
        {[...word].map((c, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            {c}
          </span>
        ))}
      </span>
      <svg className="brand__mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <defs>
          <mask id={cut}>
            <rect width="48" height="48" fill="#fff" />
            <g transform="rotate(-8 24 24)">
              <circle cx="24" cy="9.4" r="2.1" fill="#000" />
              <circle cx="20.8" cy="29.6" r="6.3" fill="none" stroke="#000" strokeWidth="4.2" />
              <path d="M24.6 38.6 L32.9 13.6" stroke="#000" strokeWidth="4.4" fill="none" />
            </g>
          </mask>
        </defs>
        <rect x="10" y="4" width="28" height="40" rx="4.6" transform="rotate(-8 24 24)" fill="currentColor" mask={`url(#${cut})`} />
      </svg>
      <span className="sr-only">{word}</span>
    </span>
  );
}

/** true setelah halaman digulir melewati `px` piksel: logo berganti jadi tanda d. */
export function useCompact(px = 80) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      setOn(window.scrollY > px);
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      window.removeEventListener("scroll", ask);
      cancelAnimationFrame(raf);
    };
  }, [px]);
  return on;
}
