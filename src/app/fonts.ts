import localFont from "next/font/local";

/* Font di-host sendiri dari src/fonts (lisensi OFL, lihat OFL.txt).
   Dulu memakai next/font/google, tapi itu mengunduh font saat build;
   dengan file lokal, build tetap jalan walau server font tidak bisa
   dijangkau, dan tidak ada permintaan ke Google saat halaman dibuka.

   Empat suara, masing-masing satu tugas:
   - Anton            judul condensed raksasa (nama, judul proyek, angka)
   - Inter Tight      semua teks biasa, variabel 100–900
   - Instrument Serif italik, aksen kecil ("model cards")
   - JetBrains Mono   label kecil berkurung: (PROYEK 01), nomor kartu */

export const anton = localFont({
  src: "../fonts/anton-400.woff2",
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});

export const interTight = localFont({
  src: "../fonts/inter-tight-var.woff2",
  weight: "100 900",
  variable: "--font-inter-tight",
  display: "swap",
});

export const serif = localFont({
  src: "../fonts/instrument-serif-400-italic.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-serif",
  display: "swap",
});

export const mono = localFont({
  src: [
    { path: "../fonts/jetbrains-mono-400.woff2", weight: "400" },
    { path: "../fonts/jetbrains-mono-500.woff2", weight: "500" },
  ],
  variable: "--font-mono-loaded",
  display: "swap",
});
