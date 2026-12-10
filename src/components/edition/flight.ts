"use client";

/**
 * TIRAI — perpindahan kartu → halaman, dan sebaliknya.
 *
 * Alurnya meniru cara situs kartu koleksi bekerja:
 *   0. Kartu diklik: salinannya diangkat ke lapisan teratas, ditekan
 *      masuk lalu memantul keluar (seperti tombol yang dipencet).
 *   1. Tirai gelap naik dari bawah layar (1,2 detik), sementara kartu
 *      meluncur ke slot kiri atas di atas tirai. Isi tirai
 *      — "Membuka / <judul kartu> / kartu 03" — naik
 *      kata demi kata. Isi tirai bergerak berlawanan arah dengan tirainya,
 *      jadi tulisan terlihat diam sementara tirai "membuka" di atasnya.
 *   2. Saat tirai menutup penuh, router pindah halaman. Halaman tujuan
 *      menggambar kartu yang sama persis di slot (lihat --dock-transform).
 *   3. Begitu halaman baru siap (land()), tulisan keluar ke atas dan tirai
 *      terus naik meninggalkan layar. Setelah itu salinan kartu dilepas;
 *      kartu di slot halaman sudah ada tepat di bawahnya.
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
/** Dikirim ke window saat tirai sudah pergi dan salinan kartu dilepas. */
export const SETTLED = "tirai:selesai";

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

/**
 * Salinan kartu yang diklik, diletakkan persis di atas aslinya di lapisan
 * teratas. Kartu dirancang 280×400; di koleksi ia diperbesar (CSS
 * `scale`) dan slotnya dimiringkan, jadi posisinya dibangun ulang dari
 * pusat, kemiringan dan skala itu. Mengembalikan transform awalnya.
 */
function flyer(card: HTMLElement) {
  const r = card.getBoundingClientRect();
  if (!r.width) return null;
  const k = parseFloat(getComputedStyle(card).scale) || 1;
  const rot = Number(card.closest<HTMLElement>("[data-rot]")?.dataset.rot) || 0;
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const x = r.left + r.width / 2 - w / 2;
  const y = r.top + r.height / 2 - h / 2;
  const fly = card.cloneNode(true) as HTMLElement;
  fly.classList.add("flight__card");
  fly.classList.remove("is-locked");
  fly.removeAttribute("href");
  fly.removeAttribute("tabindex");
  fly.querySelector<HTMLElement>(".mcard__tilt")?.style.removeProperty("transform");
  const at = (s: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot}deg) scale(${(k * s).toFixed(4)})`;
  fly.style.transform = at(1);
  return { fly, at };
}

/** Ditekan masuk, memantul keluar, lalu kembali ke ukuran asal. */
function press(fly: HTMLElement, at: (s: number) => string) {
  return fly
    .animate(
      [
        { transform: at(1), easing: "cubic-bezier(.3,0,.2,1)" },
        { transform: at(0.86), offset: 0.32, easing: "cubic-bezier(.2,.8,.3,1.2)" },
        { transform: at(1.08), offset: 0.7, easing: "ease-in-out" },
        { transform: at(1) },
      ],
      { duration: 560, fill: "forwards" }
    )
    .finished.then(() => undefined);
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
function reveal(root: HTMLElement, done?: () => void) {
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
      done?.();
      active = false;
      window.dispatchEvent(new Event(SETTLED));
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
  before?: () => void,
  fly?: { el: HTMLElement; from: string }
) {
  const l = layer();
  if (!l) return false;
  active = true;
  const root = curtain(text, accent);
  l.insertBefore(root, fly?.el ?? null);
  const landed = new Promise<void>((res) => (landedResolve = res));
  if (fly) {
    // Kartu meluncur ke slot bersamaan dengan tirai yang naik.
    const to = getComputedStyle(document.documentElement).getPropertyValue("--dock-transform").trim();
    fly.el.animate([{ transform: fly.from }, { transform: to }], {
      duration: DUR - 100,
      delay: 100,
      easing: EXPO_IN_OUT,
      fill: "forwards",
    });
  }
  cover(root).then(() => {
    before?.();
    router.push(href);
    Promise.race([landed, new Promise((r) => setTimeout(r, 1600))]).then(() =>
      reveal(root, () => fly?.el.remove())
    );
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
  const accent = brightOr(card.dataset.color, "#c8f53a");
  const l = layer();
  const f = l ? flyer(card) : null;
  if (!l || !f) return travel(href, router, text, accent);

  active = true;
  l.append(f.fly);
  card.style.visibility = "hidden";
  press(f.fly, f.at).then(() => {
    travel(href, router, text, accent, () => card.style.removeProperty("visibility"), {
      el: f.fly,
      from: f.at(1),
    });
  });
  return true;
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
