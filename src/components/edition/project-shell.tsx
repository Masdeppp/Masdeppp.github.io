"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { depart, flightActive, land, launch, plainClick } from "./flight";
import { markCollected } from "./collection";

/**
 * Bingkai halaman proyek (dan halaman lain yang dibuka dari kartu).
 *
 * Halaman ini digambar dalam keadaan yang sama dengan akhir animasi
 * kartu: latar warna kartu dan kartu "parkir" di slot kiri atas. Jadi
 * saat lapisan animasi dibuang, yang tersisa persis halaman ini. Setelah
 * itu judul naik huruf per huruf (kelas .is-in).
 *
 * Tombol × dan "← Koleksi" menerbangkan kartu kembali ke tempatnya di
 * beranda. Kartu "berikutnya" di bawah halaman memakai animasi yang sama
 * dengan kartu di beranda, sambil melempar kartu lama keluar dari slot.
 */
export function ProjectShell({
  id,
  bg,
  ink,
  position,
  collect = true,
  children,
}: {
  id: string;
  bg: string;
  ink: string;
  /** "02 / 06" */
  position: string;
  collect?: boolean;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    document.body.classList.add("has-dock");
    if (collect) markCollected(id);

    let t = 0;
    if (flightActive()) {
      // Biarkan lapisan animasi memudar dulu, baru judul naik.
      requestAnimationFrame(() => {
        land();
        t = window.setTimeout(() => el.classList.add("is-in"), 180);
      });
    } else {
      t = window.setTimeout(() => el.classList.add("is-in"), 60);
    }

    const next = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".proj__next .mcard");
      if (!card || !plainClick(e)) return;
      const href = card.getAttribute("href");
      const dock = el.querySelector<HTMLElement>(".mcard.is-dock");
      if (href && launch(card, href, router, { toss: dock })) {
        e.preventDefault();
        el.classList.remove("is-in");
      }
    };
    el.addEventListener("click", next, true);

    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") goBack();
    };
    window.addEventListener("keydown", esc);

    return () => {
      window.clearTimeout(t);
      document.body.classList.remove("has-dock");
      el.removeEventListener("click", next, true);
      window.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const goBack = (e?: { preventDefault: () => void }) => {
    const el = host.current;
    const dock = el?.querySelector<HTMLElement>(".mcard.is-dock");
    if (!el || !dock) return;
    e?.preventDefault();
    el.classList.remove("is-in");
    el.classList.add("is-leaving");
    depart(dock, id, bg, router, "/");
  };

  return (
    <div className="proj" ref={host} style={{ "--bg": bg, "--ink": ink } as CSSProperties}>
      <span className="proj__slot" aria-hidden="true" />
      <button type="button" className="proj__close" aria-label="Tutup, kembali ke koleksi" onClick={() => goBack()}>
        ×
      </button>
      <div className="proj__top">
        <span>{position}</span>
        <Link
          href="/"
          className="proj__back"
          onClick={(e) => {
            if (plainClick(e.nativeEvent)) goBack(e);
          }}
        >
          ← Koleksi
        </Link>
      </div>
      {children}
    </div>
  );
}
