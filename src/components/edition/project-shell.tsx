"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { SETTLED, depart, flightActive, land, launch, pendingReturn, plainClick, reducedMotion } from "./flight";
import { markCollected } from "./collection";

/**
 * Bingkai halaman proyek (dan halaman lain yang dibuka dari kartu).
 *
 * Halaman ini dibuka di balik tirai (flight.ts) sementara kartu yang
 * diklik menunggu besar di tengah layar. Begitu tergambar, halaman
 * memberi tahu flight.ts (land) di mana kartu slotnya; tirai pergi, kartu
 * meluncur ke slot kiri atas, lalu judul naik huruf per huruf (.is-in).
 *
 * Tombol ×, "← Collection", Esc, dan tombol back membalik gerak itu: kartu membesar ke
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
    // Pulang lewat tombol back dari kartu "berikutnya" (misalnya DEVA →
    // IndoBERT → back): salinan kartu yang terbang mendarat di kartu itu
    // di bawah halaman ini, kebalikan dari saat kartu itu dibuka.
    const back = flightActive() ? pendingReturn() : null;
    const ret = back ? el.querySelector<HTMLElement>(`.proj__next .mcard[data-card="${back}"]`) : null;
    if (ret) {
      el.classList.add("is-in", "is-docked");
      const r = ret.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: "instant" });
      requestAnimationFrame(() => land(ret));
    } else if (flightActive()) {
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

    // Tombol back HP/peramban ke beranda: pakai gerak yang sama dengan ×.
    // Saat popstate datang, URL sudah mundur ke beranda tapi halaman belum
    // diganti. Penahan di layout (BACK_SCRIPT) memanggil fungsi ini sebelum
    // Next; kalau hasilnya true, Next ditahan, kartu membesar ke tengah,
    // tirai menutup, lalu router.replace memasang beranda di entri yang sama.
    // Kalau peramban sudah menganimasikan sendiri (geser-kembali di iOS),
    // atau tujuannya bukan beranda, biarkan Next bekerja seperti biasa.
    // Tepat setelah popstate, peramban memulihkan posisi gulir beranda
    // (misalnya 5.600px, tempat kartu tadi diklik) ke halaman kartu yang
    // masih tampil, sehingga halaman melompat ke bawah dan kartu
    // "berikutnya" sempat terlihat di balik tirai. Matikan pemulihan itu
    // untuk entri ini dan tahan posisi gulir sampai beranda dipasang;
    // beranda sendiri menggulir ke kartunya (collection.tsx).
    // Tujuan yang mendapat gerak kartu: beranda, atau halaman kartu lain
    // (yang membuka kartu ini lewat kartu "berikutnya"). Back ke alamat yang
    // sama (lompatan #bagian dari daftar isi) dan halaman lain dibiarkan biasa.
    const own = location.pathname;
    const CARD_PAGE = /^\/(?:journey|contact|work\/[^/]+)\/?$/;
    let hold: (() => void) | null = null;
    const pop = (e: PopStateEvent) => {
      if ((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition) return false;
      const to = location.pathname;
      if (to === own || (to !== "/" && !CARD_PAGE.test(to))) return false;
      if (flightActive() || reducedMotion()) return false;
      if (!el.querySelector(".mcard.is-dock")) return false;
      const y = window.scrollY;
      history.scrollRestoration = "manual";
      window.addEventListener(SETTLED, () => (history.scrollRestoration = "auto"), { once: true });
      hold = () => {
        if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
      };
      window.addEventListener("scroll", hold);
      depart(id, router, to + location.search + location.hash, { replace: true });
      return true;
    };
    const w = window as Window & { __kartuKembali?: (e: PopStateEvent) => boolean };
    w.__kartuKembali = pop;

    return () => {
      window.clearTimeout(t);
      document.body.classList.remove("has-dock");
      el.removeEventListener("click", next, true);
      window.removeEventListener("keydown", esc);
      if (w.__kartuKembali === pop) delete w.__kartuKembali;
      if (hold) window.removeEventListener("scroll", hold);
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
