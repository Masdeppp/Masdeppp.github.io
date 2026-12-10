/**
 * Pemeriksa token CSS.
 *
 * Jalankan: npm run css:check
 *
 * Menemukan var(--token) yang dipakai di CSS tapi tidak pernah
 * didefinisikan di tokens.css. CSS tidak pernah error untuk kasus ini —
 * nilainya cuma jadi kosong diam-diam, dan warnanya hilang tanpa
 * pemberitahuan apa pun. Justru itu yang membuatnya berbahaya.
 *
 * Script ini dibuat setelah 4 token tertinggal saat palet dirombak.
 */

import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "src", "app");
const FILES = ["tokens.css", "globals.css", "components.css", "edition.css"];

// Token yang memang berasal dari luar tokens.css.
const EXTERNAL = new Set([
  // Dari next/font (src/app/fonts.ts).
  "--font-vina",
  "--font-inter",
  "--font-mono-loaded",
  // Di-set per elemen oleh komponen (inline style atau JavaScript).
  "--p",    // progres scroll sampul, hero.tsx
  "--mx",   // posisi kursor (sampul & kilau kartu)
  "--my",
  "--py",   // geser parallax kartu, collection.tsx
  "--rot",  // kemiringan kartu di koleksi, page.tsx
  "--x",    // posisi mendatar kartu di koleksi, page.tsx
  "--k",    // pembesaran kartu di koleksi, collection.tsx
  "--sw",   // lebar slot kartu, di-set pada .koleksi__stage
  "--pita-dur", // lama satu putaran pita toolbox, page.tsx
  "--len",  // panjang judul kartu, untuk menyesuaikan ukuran huruf
  "--side", // ruang kiri-kanan judul raksasa, di-set pada .proj__hero
  "--rim-top",    // tepian kartu (atas), di-set pada .mcard__face
  "--rim-bottom", // tepian kartu (bawah), di-set pada .mcard__face
  "--tirai",      // warna dasar kartu untuk tirai, di-set flight.ts
  "--ks",         // skala kartu di kipas footer, di-set pada .kipas
  "--r",          // kemiringan tiap kartu di kipas, site-chrome.tsx
  "--i",          // urutan huruf logo "deva", brand.tsx
]);

const tokensCss = fs.readFileSync(path.join(DIR, "tokens.css"), "utf8");
const defined = new Set(
  [...tokensCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1])
);

const missing = new Map<string, Set<string>>();

for (const file of FILES) {
  const text = fs.readFileSync(path.join(DIR, file), "utf8");
  for (const m of text.matchAll(/var\((--[a-z0-9-]+)/g)) {
    const token = m[1];
    if (defined.has(token) || EXTERNAL.has(token)) continue;
    missing.set(token, (missing.get(token) ?? new Set()).add(file));
  }
}

if (missing.size === 0) {
  console.log(`\n  ✓ ${defined.size} token terdefinisi, semua referensi valid.\n`);
  process.exit(0);
}

console.log(`\n  ${missing.size} token dipakai tapi tidak terdefinisi:\n`);
for (const [token, files] of [...missing].sort()) {
  console.log(`    ${token.padEnd(22)} → ${[...files].sort().join(", ")}`);
}
console.log("\n  Perbaiki di src/app/tokens.css, atau ganti nama yang dipakai.\n");
process.exit(1);
