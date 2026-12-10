"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { SETTLED, depart, flightActive, land, launch, plainClick } from "./flight";
import { markCollected } from "./collection";

/**
 * Bingkai halaman proyek (dan halaman lain yang dibuka dari kartu).
 *
 * Halaman ini dibuka di balik tirai (flight.ts) sementara kartu yang
 * diklik menunggu besar di tengah layar. Begitu tergambar, halaman
 * memberi tahu flight.ts (land) di mana kartu slotnya; tirai pergi, kartu
 * meluncur ke slot kiri atas, lalu judul naik huruf per huruf (.is-in).
 *
 * Tombol ×, "← Collection", dan Esc membalik gerak itu: kartu membesar ke
 * tengah lalu kembali ke tempatnya di koleksi. Kartu "berikutnya" di
 * bawah halaman membuka dengan gerak yang sama seperti dari koleksi.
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
    // Tombol × baru muncul setelah salinan kartu yang terbang dilepas,
    // supaya tidak tertutup kartu itu lalu muncul mendadak.
    const docked = () => el.classList.add("is-docked");
    if (flightActive()) {
      window.addEventListener(SETTLED, docked, { once: true });
      // Tirai mulai naik; judul ikut naik saat tirai setengah jalan.
      requestAnimationFrame(() => {
        land(el.querySelector<HTMLElement>(".mcard.is-dock"));
        t = window.setTimeout(() => el.classList.add("is-in"), 450);
      });
    } else {
      t = window.setTimeout(() => el.classList.add("is-in", "is-docked"), 60);
    }

    const next = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".proj__next .mcard");
      if (!card || !plainClick(e)) return;
      const href = card.getAttribute("href");
      if (href && launch(card, href, router)) e.preventDefault();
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
      window.removeEventListener(SETTLED, docked);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const goBack = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    depart(id, router, "/");
  };

  return (
    <div className="proj" ref={host} style={{ "--bg": bg, "--ink": ink } as CSSProperties}>
      <span className="proj__slot" aria-hidden="true" />
      <button type="button" className="proj__close" aria-label="Close, back to the collection" onClick={() => goBack()}>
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
          ← Collection
        </Link>
      </div>
      {children}
    </div>
  );
}
