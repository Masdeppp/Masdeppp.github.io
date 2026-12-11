import localFont from "next/font/local";

/* Font di-host sendiri dari src/fonts (lisensi OFL, lihat OFL.txt).
   File lokal: build tetap jalan walau server font tidak bisa dijangkau,
   dan tidak ada permintaan ke Google saat halaman dibuka.

   Tiga suara, masing-masing satu tugas:
   - Vina Sans       judul condensed raksasa. Huruf kecilnya punya bentuk
                     unik (d, e, a, g), jadi judul sengaja ditulis
                     campur besar-kecil: "Deva", "Obye".
   - Inter (opsz)    semua teks lain. Sumbu optical size membuat teks
                     besar otomatis memakai potongan "Display" yang lebih
                     rapat, teks kecil tetap potongan "Text".
   - JetBrains Mono  label kecil berkurung: (PROYEK 01), nomor kartu */

export const vina = localFont({
  src: "../fonts/vina-sans-400.woff2",
  weight: "400",
  variable: "--font-vina",
  display: "swap",
});

export const inter = localFont({
  src: "../fonts/inter-opsz-var.woff2",
  weight: "100 900",
  variable: "--font-inter",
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
