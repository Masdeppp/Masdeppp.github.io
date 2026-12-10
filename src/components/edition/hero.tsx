"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "./flight";

/**
 * HERO — sampul halaman depan.
 *
 * Nama raksasa, peran yang berganti (/ML, /NLP, /WEB, /DATA) dengan
 * gradasi latar yang ikut berganti, potret duotone, jam lokal, dan menu
 * yang teksnya berguling saat disentuh kursor. Saat di-scroll, sampul
 * mengecil dan membulat sebelum bagian perkenalan yang gelap naik.
 *
 * Gradasinya berpindah halus karena --g1/--g2 didaftarkan dengan
 * @property di edition.css; tanpa itu warna CSS variable akan melompat.
 */

export const ROLES = [
  { word: "/ML", label: "MACHINE LEARNING" },
  { word: "/NLP", label: "NATURAL LANGUAGE" },
  { word: "/WEB", label: "WEB DEVELOPMENT" },
  { word: "/DATA", label: "DATA" },
];

function useClock(timeZone: string) {
  const [t, setT] = useState("--:--");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone });
    const tick = () => setT(f.format(new Date()).replace(".", ":"));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [timeZone]);
  return t;
}

export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span data-t={children}>{children}</span>
    </span>
  );
}

export function Hero({
  first,
  city,
  timeZone,
  intro,
  email,
  avatar,
}: {
  first: string;
  city: string;
  timeZone: string;
  intro: string;
  email: string;
  avatar: string;
}) {
  const [role, setRole] = useState(0);
  const wrap = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(0);
  const clock = useClock(timeZone);

  const start = () => {
    window.clearInterval(timer.current);
    if (reducedMotion()) return;
    timer.current = window.setInterval(() => {
      if (window.scrollY < window.innerHeight * 0.5) setRole((r) => (r + 1) % ROLES.length);
    }, 2800);
  };

  useEffect(() => {
    start();
    return () => window.clearInterval(timer.current);
  }, []);

  // Scroll: sampul mengecil. Kursor: nama dan potret bergeser berlawanan.
  useEffect(() => {
    const el = stage.current;
    const host = wrap.current;
    if (!el || !host || reducedMotion()) return;
    let mx = 0;
    let my = 0;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.6)));
      el.style.setProperty("--p", p.toFixed(3));
      el.style.setProperty("--mx", mx.toFixed(3));
      el.style.setProperty("--my", my.toFixed(3));
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const move = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
      ask();
    };
    window.addEventListener("scroll", ask, { passive: true });
    host.addEventListener("pointermove", move);
    paint();
    return () => {
      window.removeEventListener("scroll", ask);
      host.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  const r = ROLES[role];

  return (
    <section className="hero-e" ref={wrap} aria-label="Pembuka">
      <div className="hero-e__stage" ref={stage} data-role={role}>
        <nav className="hero-e__nav" aria-label="Navigasi utama">
          <div className="hero-e__links">
            <a href="#koleksi"><Roll>Koleksi</Roll></a>
            <Link href="/journey/"><Roll>Perjalanan</Roll></Link>
            <Link href="/achievements/"><Roll>Prestasi</Roll></Link>
          </div>
          <span className="hero-e__logo" aria-hidden="true">
            {first.toUpperCase()}
            {r.word}
          </span>
          <div className="hero-e__right">
            <span className="hero-e__clock">
              {city} <b suppressHydrationWarning>{clock}</b> WIB
            </span>
            <a className="pill-e" href={`mailto:${email}`}>
              <Roll>Ngobrol ↗</Roll>
            </a>
          </div>
        </nav>

        <h1 className="hero-e__name">
          <span className="hero-e__big">{first.toUpperCase()}</span>
          <span className="hero-e__rot" aria-live="off">
            <span className="hero-e__rl" style={{ transform: `translateY(${-role * 1.12}em)` }}>
              {ROLES.map((x) => (
                <span key={x.word} aria-hidden={x.word !== r.word}>
                  {x.word}
                </span>
              ))}
            </span>
          </span>
        </h1>

        <div className="hero-e__portrait">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt={`Potret ${first}`} />
          ) : (
            <Silhouette />
          )}
        </div>

        <p className="hero-e__intro">
          <b aria-hidden="true">↘</b>
          {intro}
        </p>

        <div className="hero-e__slides">
          <div className="hero-e__dots" role="group" aria-label="Ganti peran">
            {ROLES.map((x, i) => (
              <button
                key={x.word}
                type="button"
                className={i === role ? "is-on" : ""}
                aria-label={x.label.toLowerCase()}
                aria-pressed={i === role}
                onClick={() => {
                  setRole(i);
                  start();
                }}
              />
            ))}
          </div>
          <span>
            0{role + 1} — {r.label}
          </span>
        </div>
      </div>
    </section>
  );
}

/** Tempat foto sementara: siluet bertekstur titik dengan warna peran. */
function Silhouette() {
  return (
    <svg viewBox="0 0 390 540" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="hero-dot" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="4.5" cy="4.5" r="2.1" style={{ fill: "var(--g1)" }} />
        </pattern>
        <linearGradient id="hero-lit" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="hero-clip">
          <ellipse cx="200" cy="190" rx="92" ry="112" />
          <path d="M168 280h64v70h-64z" />
          <path d="M6 540C14 420 96 372 166 350L234 350C304 372 380 420 388 540Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#hero-clip)">
        <rect width="390" height="540" style={{ fill: "color-mix(in oklab, var(--g1) 16%, #0b0b0b)" }} />
        <rect width="390" height="540" fill="url(#hero-dot)" opacity=".38" />
        <rect width="390" height="540" fill="url(#hero-lit)" />
      </g>
      <path d="M112 150C116 84 160 66 204 68C258 70 292 104 290 170C276 128 240 112 200 114C160 116 128 130 112 150Z" fill="#0b0b0b" />
    </svg>
  );
}
