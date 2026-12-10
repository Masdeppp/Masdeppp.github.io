"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Roll } from "./hero";

/**
 * Menu mengambang. Di beranda baru muncul setelah sampul lewat (sampul
 * punya menunya sendiri); di halaman lain selalu ada. Di halaman yang
 * dibuka dari kartu, menu ini disembunyikan lewat body.has-dock karena
 * pojok kiri atas dipakai slot kartu dan kanan atas tombol kembali.
 */
export function FloatingNav({ first }: { first: string }) {
  const path = usePathname();
  const home = path === "/";
  const [show, setShow] = useState(!home);

  useEffect(() => {
    if (!home) {
      setShow(true);
      return;
    }
    const f = () => setShow(window.scrollY > window.innerHeight * 0.7);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [home]);

  return (
    <nav className={`fnav${show ? "" : " is-hidden"}`} aria-label="Navigasi">
      <Link href="/" className="fnav__logo">
        {first.toUpperCase()}/ML
      </Link>
      <Link href="/#koleksi"><Roll>Koleksi</Roll></Link>
      <Link href="/journey/"><Roll>Perjalanan</Roll></Link>
      <Link href="/achievements/"><Roll>Prestasi</Roll></Link>
    </nav>
  );
}
