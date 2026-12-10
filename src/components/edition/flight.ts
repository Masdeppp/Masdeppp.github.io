"use client";

/**
 * TIRAI — perpindahan kartu → halaman, dan sebaliknya.
 *
 * Alurnya meniru cara situs kartu koleksi bekerja:
 *   1. Kartu diklik. Tirai gelap naik dari bawah layar (1,2 detik),
 *      sementara isinya — "Membuka / <judul kartu> / kartu 03" — naik
 *      kata demi kata. Isi tirai bergerak berlawanan arah dengan tirainya,
 *      jadi tulisan terlihat diam sementara tirai "membuka" di atasnya.
 *   2. Saat tirai menutup penuh, router pindah halaman. Halaman tujuan
 *      sudah digambar dengan kartu terpasang miring di slot kiri atas.
 *   3. Begitu halaman baru siap (land()), tulisan keluar ke atas dan tirai
 *      terus naik meninggalkan layar, memperlihatkan halaman baru.
 *
 * #flight-layer ada di layout, jadi tirai tetap hidup selama navigasi
 * client-side. Kalau JavaScript mati atau pengguna minta gerak
 * dikurangi, kartu tetap tautan biasa.
 */

type Router = { push: (href: string, opts?: { scroll?: boolean }) => void };

const DUR = 1200;
const EXPO_IN_OUT = "cubic-bezier(.87,0,.13,1)";
const EXPO_OUT = "cubic-bezier(.16,1,.3,1)";
const RETURN_KEY = "flight:return";

let landedResolve: (() => void) | null = null;
let active = false;

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const flightActive = () => active;

function layer(): HTMLElement | null {
  return document.getElementById("flight-layer");
}

/** Satu baris tirai: tiap kata dibungkus topeng supaya bisa naik masuk. */
function curtain(words: Array<{ text: string; title?: boolean }>, accent: string): HTMLElement {
  const root = document.createElement("div");
  root.className = "tirai";
  root.setAttribute("aria-hidden", "true");
  root.style.setProperty("--tirai-accent", accent);
  const wrap = document.createElement("div");
  wrap.className = "tirai__wrap";
  const inner = document.createElement("div");
  inner.className = "tirai__inner";
  const line = document.createElement("p");
  line.className = "tirai__text";
  words.forEach((w) => {
    const mask = document.createElement("span");
    mask.className = `tirai__mask${w.title ? " tirai__mask--title" : ""}`;
    const word = document.createElement("span");
    word.textContent = w.text;
    mask.append(word);
    line.append(mask);
  });
  inner.append(line);
  wrap.append(inner);
  root.append(wrap);
  return root;
}

function words(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>(".tirai__mask > span")];
}

/** Tirai naik sampai menutup layar. Selesai saat layar tertutup penuh. */
function cover(root: HTMLElement): Promise<void> {
  const wrap = root.querySelector<HTMLElement>(".tirai__wrap")!;
  const inner = root.querySelector<HTMLElement>(".tirai__inner")!;
  const opts = { duration: DUR, easing: EXPO_IN_OUT, fill: "forwards" as const };
  const a = wrap.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0%)" }], opts);
  inner.animate([{ transform: "translateY(-100%)" }, { transform: "translateY(0%)" }], opts);
  words(root).forEach((w, i) =>
    w.animate([{ transform: "translateY(105%)" }, { transform: "translateY(0%)" }], {
      duration: 800,
      delay: 300 + i * 60,
      easing: EXPO_OUT,
      fill: "both",
    })
  );
  return a.finished.then(() => undefined);
}

/** Tulisan keluar ke atas, tirai terus naik meninggalkan layar. */
function reveal(root: HTMLElement) {
  const wrap = root.querySelector<HTMLElement>(".tirai__wrap")!;
  const inner = root.querySelector<HTMLElement>(".tirai__inner")!;
  words(root)
    .reverse()
    .forEach((w, i) =>
      w.animate([{ transform: "translateY(0%)" }, { transform: "translateY(-105%)" }], {
        duration: 800,
        delay: i * 60,
        easing: EXPO_OUT,
        fill: "forwards",
      })
    );
  const opts = { duration: DUR, easing: EXPO_IN_OUT, fill: "forwards" as const };
  inner.animate([{ transform: "translateY(0%)" }, { transform: "translateY(100%)" }], opts);
  wrap
    .animate([{ transform: "translateY(0%)" }, { transform: "translateY(-100%)" }], opts)
    .finished.then(() => {
      root.remove();
      active = false;
    });
}

/**
 * Tutup layar dengan tirai, pindah ke `href`, lalu buka tirai setelah
 * halaman tujuan memanggil land() (atau paling lambat 1,6 detik kemudian).
 */
function travel(
  href: string,
  router: Router,
  text: Array<{ text: string; title?: boolean }>,
  accent: string,
  before?: () => void
) {
  const l = layer();
  if (!l) return false;
  active = true;
  const root = curtain(text, accent);
  l.append(root);
  const landed = new Promise<void>((res) => (landedResolve = res));
  cover(root).then(() => {
    before?.();
    router.push(href);
    Promise.race([landed, new Promise((r) => setTimeout(r, 1600))]).then(() => reveal(root));
  });
  return true;
}

/** Warna kartu sebagai aksen tirai gelap — kecuali kartunya sendiri
 *  gelap (kartu profil), yang akan hilang di atas tirai. */
function brightOr(hex: string | undefined, fallback: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "");
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum < 90 ? fallback : `#${m[1]}`;
}

/** Halaman tujuan memanggil ini saat sudah tergambar. */
export function land() {
  landedResolve?.();
  landedResolve = null;
}

/**
 * Kartu → halaman. `card` adalah elemen .mcard yang diklik.
 * Mengembalikan false kalau animasi tidak dijalankan (biarkan tautan biasa).
 */
export function launch(card: HTMLElement, href: string, router: Router) {
  if (active || reducedMotion()) return false;
  const no = card.dataset.no ?? "";
  const title = card.dataset.title ?? "";
  const text =
    no === "emas"
      ? [{ text: "Membuka" }, { text: "kartu emas", title: true }]
      : [{ text: "Membuka" }, { text: title, title: true }, { text: `kartu ${no}` }];
  return travel(href, router, text, brightOr(card.dataset.color, "#c8f53a"));
}

/** Halaman → koleksi (tombol ×, "← Koleksi", Esc). */
export function depart(id: string, router: Router, href = "/") {
  if (active) return;
  if (reducedMotion()) {
    router.push(href);
    return;
  }
  travel(href, router, [{ text: "Kembali ke" }, { text: "koleksi", title: true }], "#c8f53a", () => {
    try {
      sessionStorage.setItem(RETURN_KEY, id);
    } catch {}
  });
}

/** Id kartu yang baru ditinggalkan, kalau beranda dibuka lewat tirai. */
export function pendingReturn(): string | null {
  try {
    const id = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return id;
  } catch {
    return null;
  }
}

/** Klik biasa (bukan ctrl/cmd/tengah) yang boleh diambil alih animasi. */
export function plainClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}
