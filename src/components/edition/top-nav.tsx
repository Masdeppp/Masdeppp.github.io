"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { Roll } from "./hero";
import { Brand, useCompact } from "./brand";
import { plainClick, turn } from "./flight";

/**
 * Menu atas untuk halaman biasa (Semua kartu, Prestasi, 404): logo di
 * kiri, tautan tebal di kanan, sama seperti menu di sampul beranda.
 * Tidak tampil di beranda (sampul punya menunya sendiri) dan di halaman
 * yang dibuka dari kartu (pojoknya dipakai slot kartu dan tombol kembali).
 */
export function TopNav({ first, email, cards }: { first: string; email: string; cards: number }) {
  const path = usePathname();
  const router = useRouter();
  const compact = useCompact();
  if (path === "/") return null;

  // Pindah halaman lewat turn(): halaman tujuan naik menutupi halaman ini.
  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!plainClick(e.nativeEvent)) return;
    if (turn(href, router)) e.preventDefault();
  };

  return (
    <nav className="topnav" aria-label="Navigation">
      {/* Logo melayang: ikut saat digulir dan berganti jadi tanda d. */}
      <Link href="/" className={`float-logo topnav__logo${compact ? " is-compact" : ""}`} onClick={(e) => go(e, "/")}>
        <Brand name={first} />
      </Link>
      <div className="topnav__links">
        <Link href="/#collection" onClick={(e) => go(e, "/#collection")}>
          <Roll>Collection</Roll>
          {/* Jumlah kartu, sama dengan menu di sampul beranda. */}
          <sup aria-label={`${cards} cards`}>{cards}</sup>
        </Link>
        <Link href="/achievements/" onClick={(e) => go(e, "/achievements/")}>
          <Roll>Achievements</Roll>
        </Link>
        <a className="topnav__talk" href={`mailto:${email}`}>
          <Roll>Let’s talk↗</Roll>
        </a>
      </div>
    </nav>
  );
}
