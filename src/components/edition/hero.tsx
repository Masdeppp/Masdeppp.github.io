"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { glideTo, plainClick, reducedMotion, turn } from "./flight";
import { Brand } from "./brand";

/** Token warna tiap peran; tirai menu memakai warna peran yang sedang tampil. */
const ROLE_TINT = ["--lime", "--pink", "--blue", "--orange"];

/**
 * HERO — sampul halaman depan.
 *
 * Nama raksasa (Vina Sans) dengan baris peran yang berganti
 * (/ML, /NLP, /Web, /Data). Tiap peran membawa gradasinya sendiri:
 * putih di atas, warna penuh di bawah. Potret berdiri DI DEPAN nama,
 * menu tipis di atas memakai blend "difference" supaya tetap terbaca di
 * warna apa pun. Saat di-scroll, sampul mengecil dan membulat sebelum
 * bagian perkenalan yang gelap naik.
 *
 * Gradasinya berpindah halus karena --g1/--g2 didaftarkan dengan
 * @property di edition.css; tanpa itu warna CSS variable akan melompat.
 */

export const ROLES = [
  { word: "/ML", label: "Machine learning" },
  { word: "/NLP", label: "Natural language processing" },
  { word: "/Web", label: "Web development" },
  { word: "/Data", label: "Data" },
];

export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span data-t={children}>{children}</span>
    </span>
  );
}

export function Hero({
  first,
  intro,
  email,
  portraits,
  cards,
}: {
  first: string;
  intro: string;
  email: string;
  /** Satu foto per peran; ikut berganti bersama kata perannya. */
  portraits: string[];
  /** Jumlah kartu di koleksi, tampil sebagai angka kecil di menu. */
  cards: number;
}) {
  const [role, setRole] = useState(0);
  const router = useRouter();
  const wrap = useRef<HTMLElement>(null);

  // Menu: tautan di halaman yang sama digulir halus; pindah halaman lewat
  // tirai berwarna peran yang sedang tampil (bukan langsung "berkedip").
  const glide = (e: MouseEvent<HTMLAnchorElement>, to: () => HTMLElement | number | null) => {
    if (!plainClick(e.nativeEvent)) return;
    const t = to();
    if (t === null) return;
    e.preventDefault();
    glideTo(t);
  };
  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!plainClick(e.nativeEvent)) return;
    const tint = getComputedStyle(document.documentElement).getPropertyValue(ROLE_TINT[role]).trim();
    if (turn(href, router, tint)) e.preventDefault();
  };
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(0);

  const start = () => {
    window.clearInterval(timer.current);
    if (reducedMotion()) return;
    timer.current = window.setInterval(() => {
      if (window.scrollY < window.innerHeight * 0.5) setRole((r) => (r + 1) % ROLES.length);
    }, 3200);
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

  return (
    <section className="hero-e" ref={wrap} aria-label="Intro">
      <div className="hero-e__stage" ref={stage} data-role={role}>
        <nav className="hero-e__nav" aria-label="Main navigation">
          <a className="hero-e__logo" href="#main" aria-label={`${first}, back to top`} onClick={(e) => glide(e, () => 0)}>
            <Brand name={first} />
          </a>
          <div className="hero-e__links">
            <a href="#collection" onClick={(e) => glide(e, () => document.getElementById("collection"))}>
              <Roll>Collection</Roll>
              <sup aria-label={`${cards} cards`}>{cards}</sup>
            </a>
            <Link href="/journey/" onClick={(e) => go(e, "/journey/")}>
              <Roll>Journey</Roll>
            </Link>
            <Link href="/achievements/" onClick={(e) => go(e, "/achievements/")}>
              <Roll>Achievements</Roll>
            </Link>
            <a className="hero-e__talk" href={`mailto:${email}`}>
              <Roll>Let’s talk↗</Roll>
            </a>
          </div>
        </nav>

        <h1 className="hero-e__name">
          <span className="hero-e__big">{first}</span>
          <span className="sr-only">, machine learning engineer and web developer</span>
          <span className="hero-e__rot" aria-hidden="true">
            <span className="hero-e__rl" style={{ transform: `translateY(${-role * 0.82}em)` }}>
              {ROLES.map((x) => (
                <span key={x.word}>{x.word}</span>
              ))}
            </span>
          </span>
        </h1>

        <div className="hero-e__portrait">
          {portraits.length ? (
            portraits.map((src, i) => {
              const on = i === role % portraits.length;
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={src}
                  src={src}
                  alt={on ? `Portrait of ${first}` : ""}
                  aria-hidden={on ? undefined : true}
                  className={on ? "is-on" : undefined}
                  decoding="async"
                />
              );
            })
          ) : (
            <Silhouette />
          )}
        </div>

        <p className="hero-e__intro">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M4 4l11 11M15 6v9H6" fill="none" stroke="currentColor" strokeWidth="2.6" />
          </svg>
          {intro}
        </p>

        <div className="hero-e__dots" role="group" aria-label="Switch role">
          {ROLES.map((x, i) => (
            <button
              key={x.word}
              type="button"
              className={i === role ? "is-on" : ""}
              aria-label={x.label}
              aria-pressed={i === role}
              onClick={() => {
                setRole(i);
                start();
              }}
            />
          ))}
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
