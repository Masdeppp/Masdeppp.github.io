"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Roll } from "./hero";

/**
 * Menu atas untuk halaman biasa (Semua kartu, Prestasi, 404): logo di
 * kiri, tautan tebal di kanan, sama seperti menu di sampul beranda.
 * Tidak tampil di beranda (sampul punya menunya sendiri) dan di halaman
 * yang dibuka dari kartu (pojoknya dipakai slot kartu dan tombol kembali).
 */
export function TopNav({ first, email }: { first: string; email: string }) {
  const path = usePathname();
  if (path === "/") return null;

  return (
    <nav className="topnav" aria-label="Navigation">
      <Link href="/" className="topnav__logo">
        {first.toLowerCase()}
      </Link>
      <div className="topnav__links">
        <Link href="/#collection">
          <Roll>Collection</Roll>
        </Link>
        <Link href="/journey/">
          <Roll>Journey</Roll>
        </Link>
        <Link href="/achievements/">
          <Roll>Achievements</Roll>
        </Link>
        <a className="topnav__talk" href={`mailto:${email}`}>
          <Roll>Let’s talk↗</Roll>
        </a>
      </div>
    </nav>
  );
}
