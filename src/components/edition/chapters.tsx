"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { glideTo, plainClick, reducedMotion } from "./flight";

export type ChapterStep = { title?: string; body?: ReactNode };
export type Chapter = {
  id: string;
  /** Teks di daftar isi. */
  label: string;
  title: ReactNode;
  /** Baris kecil di atas judul (periode, jenis) — dipakai halaman Journey. */
  meta?: ReactNode;
  /** Teks besar bergaris tepi di kanan panel saat dipin (nomor bab / tahun). */
  mark?: string;
  body?: ReactNode;
  /** Langkah-langkah: kartu bersudut yang naik satu per satu. */
  steps?: ChapterStep[];
  after?: ReactNode;
};

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
// Jarak antarpanel di lintasan (sama dengan gap .bab__track di CSS): sudut
// kartu bab berikutnya (menjorok 7px ke kiri) tidak mengintip di tepi kanan.
const GAP = 24;
const shift = (x: number) => `translate3d(calc(${(-x * 100).toFixed(3)}% - ${(x * GAP).toFixed(1)}px), 0, 0)`;

type Seg = { start: number; slide: number; lead: number; act: number; over: number; steps: HTMLElement[] };

/**
 * Isi halaman kartu, bab demi bab (gerak ala nivora.framer.website).
 *
 * Mode pin (.is-pin): panggung menempel selayar penuh. Tiap bab satu panel
 * di lintasan mendatar; di layar lebar, menggulir melewati batas bab
 * menggeser lintasan ke panel berikutnya dengan satu gerak halus. Di HP
 * (.is-scrub) gesernya mengikuti jari: scroll pelan, geser pelan.
 * Isi panel yang baru datang masuk dari kiri. Di bab yang punya langkah
 * (Approach), kartu-kartu bersudut naik dari bawah satu per satu mengikuti
 * scroll, dan kartu terakhir berwarna tinta; kartu yang sudah naik tetap
 * di tempat saat scroll balik ke atas. Panel yang lebih tinggi dari
 * panggung ikut tergulir pelan di dalam babnya sendiri.
 *
 * Layar pendek dan "kurangi gerak" (.is-stack): bab bertumpuk biasa;
 * tiap bab masuk dari kiri dan kartu langkah naik saat terlihat.
 *
 * Tanpa JS: bab bertumpuk tanpa animasi.
 */
export function Chapters({ chapters }: { chapters: Chapter[] }) {
  const ref = useRef<HTMLElement>(null);

  // Layout effect: tinggi bagian ini sudah final sebelum ProjectShell
  // mengukur posisi kartu "berikutnya" (pulang lewat tombol back).
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const stage = root.querySelector<HTMLElement>(".bab__stage")!;
    const view = root.querySelector<HTMLElement>(".bab__view")!;
    const track = root.querySelector<HTMLElement>(".bab__track")!;
    const panels = [...root.querySelectorAll<HTMLElement>(".bab__panel")];
    const inners = panels.map((p) => p.querySelector<HTMLElement>(".bab__inner")!);
    const links = [...root.querySelectorAll<HTMLAnchorElement>(".bab__toc a")];

    let mode: "pin" | "stack" | null = null;
    let scrub = false;
    let segs: Seg[] = [];
    let active = -1;
    let near = false;
    let raf = 0;
    let rz = 0;
    // cur/want: gulir isi panel (dua arah). rise/peak: naiknya kartu, hanya
    // maju, supaya kartu dan teks di bawahnya tidak hilang saat pembaca
    // scroll balik ke atas. pos: posisi lintasan (HP, pecahan bab).
    const cur = panels.map(() => 0);
    const want = panels.map(() => 0);
    const rise = panels.map(() => 0);
    const peak = panels.map(() => 0);
    let pos = 0;
    let posWant = 0;
    const io: IntersectionObserver[] = [];

    const tocList = root.querySelector<HTMLElement>(".bab__toc ol");
    const mark = (i: number) => {
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")));
      // Daftar isi yang lebih lebar dari layar (HP): geser supaya bab aktif
      // terlihat. Hanya scroll mendatar daftar itu, bukan halaman.
      const a = links[i];
      if (tocList && a && tocList.scrollWidth > tocList.clientWidth + 1) {
        const left = tocList.scrollLeft + a.getBoundingClientRect().left - tocList.getBoundingClientRect().left - 24;
        tocList.scrollTo({ left: Math.max(0, left), behavior: reducedMotion() ? "auto" : "smooth" });
      }
    };

    /* ---------- mode pin ---------- */
    const setActive = (i: number, on: boolean) => {
      if (i !== active) {
        active = i;
        if (!scrub) track.style.transform = shift(i);
        mark(i);
      }
      near = on;
      // HP: panel yang mulai masuk layar sudah menampilkan isinya.
      panels.forEach((p, k) => p.classList.toggle("is-on", on && (scrub ? Math.abs(posWant - k) < 1 : k === i)));
    };
    const placeTrack = () => {
      track.style.transform = shift(pos);
    };

    const apply = (k: number) => {
      const g = segs[k];
      if (!g) return;
      inners[k].style.transform = g.over ? `translate3d(0, ${(-cur[k] * g.over).toFixed(1)}px, 0)` : "";
      const p = rise[k];
      const n = g.steps.length;
      const spread = 1.6;
      const drop = view.clientHeight;
      g.steps.forEach((el, j) => {
        const q = clamp((p * (n - 1 + spread) - j) / spread, 0, 1);
        const e = 1 - Math.pow(1 - q, 3);
        el.style.transform = e >= 1 ? "" : `translate3d(0, ${((1 - e) * drop).toFixed(1)}px, 0)`;
      });
    };

    const ease = (v: number, to: number) => (Math.abs(to - v) > 0.0008 ? v + (to - v) * 0.16 : to);
    const tick = () => {
      let moving = false;
      for (let k = 0; k < cur.length; k++) {
        cur[k] = ease(cur[k], want[k]);
        rise[k] = ease(rise[k], peak[k]);
        if (cur[k] !== want[k] || rise[k] !== peak[k]) moving = true;
        apply(k);
      }
      if (scrub) {
        pos = ease(pos, posWant);
        if (pos !== posWant) moving = true;
        placeTrack();
      }
      raf = moving ? requestAnimationFrame(tick) : 0;
    };

    const update = (instant = false) => {
      if (mode !== "pin") return;
      const top = root.getBoundingClientRect().top;
      const s = -top;
      let i = 0;
      posWant = 0;
      segs.forEach((g, k) => {
        if (s >= g.start) i = k;
        if (k > 0 && g.slide && s > g.start) posWant = k - 1 + clamp((s - g.start) / g.slide, 0, 1);
      });
      if (scrub) i = Math.round(posWant);
      setActive(i, top < window.innerHeight * 0.7);
      segs.forEach((g, k) => {
        const from = g.start + g.slide + g.lead;
        want[k] = g.act ? clamp((s - from) / g.act, 0, 1) : s > from ? 1 : 0;
        peak[k] = Math.max(peak[k], want[k]);
      });
      if (instant) {
        cancelAnimationFrame(raf);
        raf = 0;
        want.forEach((w, k) => {
          cur[k] = w;
          rise[k] = peak[k];
          apply(k);
        });
        pos = posWant;
        if (scrub) placeTrack();
      } else if (!raf) raf = requestAnimationFrame(tick);
    };

    const measure = () => {
      if (mode !== "pin") return;
      // Tinggi panggung (100svh) dipakai sebagai ukuran layar: tetap saat
      // bilah alamat HP muncul/hilang.
      const vh = stage.offsetHeight;
      const viewH = view.clientHeight;
      // HP: geser antarbab digosok scroll (bukan satu gerak 1 detik), sejauh
      // lebar layar, jadi panel bergerak secepat jari.
      const sc = window.innerWidth <= 760;
      if (sc !== scrub) {
        scrub = sc;
        active = -1;
        root.classList.toggle("is-scrub", sc);
      }
      let acc = 0;
      // Panel teks yang tidak muat selayar (atau berisi tabel) memakai huruf
      // biasa selebar kolom baca, tanpa angka besar di kanan.
      // Tinggi isi yang sebenarnya: ruang bawah ekstra (yang menggeser isi
      // sedikit di atas tengah) tidak ikut dihitung, supaya panel yang muat
      // tidak dianggap kepanjangan lalu ikut tergulir.
      const need = (k: number) =>
        inners[k].offsetHeight - Math.max(0, parseFloat(getComputedStyle(inners[k]).paddingBottom) - 16);
      panels.forEach((p) => p.classList.remove("is-tall"));
      const tall = panels.map(
        (p, k) => !p.querySelector(".bab__steps") && (need(k) > viewH || !!p.querySelector("table"))
      );
      panels.forEach((p, k) => p.classList.toggle("is-tall", tall[k]));
      segs = panels.map((p, k) => {
        // Teks sesudah kartu ikut naik paling akhir, supaya tidak tertimpa
        // kartu yang sedang naik.
        const steps = [...p.querySelectorAll<HTMLElement>(".bab__step, .bab__after")];
        const over = Math.max(0, Math.ceil(need(k) - viewH));
        // Panel yang tetap kepanjangan: diam dulu setelah tiba, lalu
        // tergulir lebih pelan dari scroll halaman.
        const slide = scrub && k > 0 ? view.clientWidth : 0;
        const lead = k === 0 ? 0 : over && !steps.length ? vh * 0.3 : vh * (scrub ? 0.08 : 0.12);
        const act = Math.max(over * 1.5, steps.length * vh * 0.26);
        // Bab terakhir diam lebih lama: geser masuknya (1 detik) selesai
        // dulu sebelum panggung ikut tergulir pergi.
        const dwell = scrub
          ? k === panels.length - 1 ? vh * 0.5 : vh * 0.3
          : k === panels.length - 1 ? vh * 0.75 : steps.length ? vh * 0.5 : vh * 0.45;
        const g = { start: acc, slide, lead, act, over, steps };
        acc += slide + lead + act + dwell;
        return g;
      });
      root.style.height = `${Math.ceil(stage.offsetHeight + acc)}px`;
      update(true);
    };

    /* ---------- mode tumpuk ---------- */
    const stack = () => {
      const seen = new IntersectionObserver(
        (entries) => {
          let lag = 0;
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            const el = en.target as HTMLElement;
            if (el.classList.contains("bab__step")) {
              el.style.transitionDelay = `${lag}ms`;
              lag += 110;
              el.classList.add("is-up");
            } else el.classList.add("is-on");
            seen.unobserve(el);
          }
        },
        { threshold: 0.2 }
      );
      panels.forEach((p) => seen.observe(p));
      root.querySelectorAll<HTMLElement>(".bab__step").forEach((s) => seen.observe(s));
      const here = new IntersectionObserver(
        (entries) => {
          for (const en of entries) if (en.isIntersecting) mark(panels.indexOf(en.target as HTMLElement));
        },
        { rootMargin: "-40% 0px -55% 0px" }
      );
      panels.forEach((p) => here.observe(p));
      io.push(seen, here);
    };

    // Kartu langkah dibagi rata per baris (5 kartu: 3 + 2, bukan 4 + 1),
    // dengan lebar kartu minimal sekitar 200px.
    const balance = () => {
      root.querySelectorAll<HTMLElement>(".bab__steps").forEach((list) => {
        const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
        const fit = Math.max(1, Math.floor((list.clientWidth + gap) / (200 + gap)));
        const n = list.children.length;
        const cols = Math.ceil(n / Math.ceil(n / fit));
        list.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      });
    };

    const setMode = () => {
      balance();
      const m = window.innerHeight >= 480 && !reducedMotion() ? "pin" : "stack";
      if (m === mode) return measure();
      mode = m;
      root.classList.toggle("is-pin", m === "pin");
      root.classList.toggle("is-stack", m === "stack");
      io.splice(0).forEach((o) => o.disconnect());
      cancelAnimationFrame(raf);
      raf = 0;
      active = -1;
      near = false;
      scrub = false;
      root.classList.remove("is-scrub");
      cur.fill(0);
      want.fill(0);
      rise.fill(0);
      peak.fill(0);
      pos = posWant = 0;
      root.style.height = "";
      track.style.transform = "";
      inners.forEach((el) => (el.style.transform = ""));
      root.querySelectorAll<HTMLElement>(".bab__step, .bab__after").forEach((el) => {
        el.style.transform = "";
        el.style.transitionDelay = "";
        el.classList.remove("is-up");
      });
      panels.forEach((p) => p.classList.remove("is-on", "is-tall"));
      balance();
      if (m === "pin") measure();
      else stack();
    };

    // Posisi scroll yang menampilkan bab k: awal babnya, atau (bab
    // langkah) saat semua kartunya sudah naik.
    const yOf = (k: number) => {
      const top = root.getBoundingClientRect().top + window.scrollY;
      if (mode === "pin" && segs[k]) {
        const g = segs[k];
        return top + g.start + g.slide + (g.steps.length ? g.lead + g.act : k === 0 ? 0 : g.lead + 1);
      }
      return panels[k].getBoundingClientRect().top + window.scrollY - 110;
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>(".bab__toc a");
      const k = a ? links.indexOf(a) : -1;
      if (k < 0 || !plainClick(e)) return;
      e.preventDefault();
      glideTo(yOf(k));
    };
    // Tab ke tautan di panel yang belum tampil: bawa scroll ke bab itu.
    const onFocus = (e: FocusEvent) => {
      if (mode !== "pin") return;
      const k = panels.findIndex((p) => p.contains(e.target as Node));
      if (k >= 0 && k !== active) window.scrollTo({ top: yOf(k), behavior: "instant" });
    };
    const onScroll = () => update();
    const onResize = () => {
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(setMode);
    };
    // Bilah alamat HP muncul/hilang saat scroll mengubah tinggi jendela
    // sedikit; itu tidak perlu menghitung ulang (bisa membuat bab melompat).
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onWindow = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < 160) return;
      lastW = w;
      lastH = h;
      onResize();
    };
    const ro = new ResizeObserver(() => {
      if (mode === "pin") onResize();
    });
    inners.forEach((el) => ro.observe(el));

    setMode();
    root.addEventListener("click", onClick);
    root.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onWindow);

    // Dibuka dengan #bab di alamat: langsung ke bab itu.
    const hashed = panels.findIndex((p) => `#${p.id}` === decodeURIComponent(location.hash));
    if (hashed >= 0) requestAnimationFrame(() => window.scrollTo({ top: yOf(hashed), behavior: "instant" }));

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(rz);
      ro.disconnect();
      io.forEach((o) => o.disconnect());
      root.removeEventListener("click", onClick);
      root.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onWindow);
    };
  }, []);

  return (
    <section ref={ref} className="bab">
      <div className="bab__stage">
        {chapters.length > 1 && (
          <nav className="bab__toc" aria-label="Contents">
            <ol>
              {chapters.map((c, i) => (
                <li key={c.id}>
                  <a href={`#${c.id}`}>
                    <span>{pad(i + 1)}</span>
                    {c.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="bab__view">
          <div className="bab__track">
            {chapters.map((c) => (
              <article key={c.id} id={c.id} className="bab__panel" aria-labelledby={`${c.id}-t`}>
                <div className="bab__inner">
                  {c.meta && <div className="bab__meta">{c.meta}</div>}
                  <h2 id={`${c.id}-t`} className="bab__title">
                    {c.title}
                  </h2>
                  {c.body && <div className="mdx bab__text">{c.body}</div>}
                  {c.steps && c.steps.length > 0 && (
                    <ol className="bab__steps">
                      {c.steps.map((s, k) => (
                        <li key={k} className="bab__step">
                          <b className="bab__no" aria-hidden="true">
                            {pad(k + 1)}
                          </b>
                          {s.title && <h3>{s.title}</h3>}
                          {s.body && <div className="bab__desc">{s.body}</div>}
                        </li>
                      ))}
                    </ol>
                  )}
                  {c.after && <div className={`mdx bab__text${c.steps?.length ? " bab__after" : ""}`}>{c.after}</div>}
                </div>
                {c.mark && (
                  <span className="bab__mark" aria-hidden="true" style={{ "--len": c.mark.length } as CSSProperties}>
                    {c.mark}
                  </span>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
