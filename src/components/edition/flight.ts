"use client";

/**
 * KARTU TERBANG — perpindahan kartu → halaman, dan sebaliknya.
 *
 * Buka kartu:
 *   1. Salinan kartu diangkat ke lapisan teratas dan membesar ke tengah
 *      layar, sementara tirai sewarna kartunya naik di belakangnya.
 *   2. Saat tirai menutup penuh, router pindah halaman. Halaman tujuan
 *      menggambar kartu yang sama di slot kiri atas (--dock-transform),
 *      menyembunyikannya, lalu memanggil land(kartuSlot).
 *   3. Tirai naik meninggalkan layar sementara salinan kartu meluncur dari
 *      tengah ke slot. Begitu mendarat, salinan dilepas dan kartu slot
 *      ditampilkan lagi — posisinya sama persis, jadi tidak ada lompatan.
 *
 * Tutup (×, "← Koleksi", Esc, tombol back) adalah kebalikannya: kartu di slot membesar
 * ke tengah, tirai menutup, beranda digulir ke kartu itu, lalu kartu
 * kembali ke tempatnya di koleksi.
 *
 * #flight-layer ada di layout, jadi tirai dan salinan kartu tetap hidup
 * selama navigasi client-side. Tanpa JavaScript atau dengan gerak
 * dikurangi, kartu tetap tautan biasa.
 */

type Router = {
  push: (href: string, opts?: { scroll?: boolean }) => void;
  replace: (href: string, opts?: { scroll?: boolean }) => void;
};

const CURTAIN = 1200;
const FLY = 1000;
const EXPO_IN_OUT = "cubic-bezier(.87,0,.13,1)";
const RETURN_KEY = "flight:return";
/** Dikirim ke window saat tirai sudah pergi dan salinan kartu dilepas. */
export const SETTLED = "tirai:selesai";

let landedResolve: ((target: HTMLElement | null) => void) | null = null;
let active = false;

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const flightActive = () => active;

function layer(): HTMLElement | null {
  return document.getElementById("flight-layer");
}

const place = (x: number, y: number, rot: number, s: number) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot}deg) scale(${s.toFixed(4)})`;

/**
 * Posisi kartu di layar, sebagai transform untuk salinan 280×400 yang
 * diletakkan di (0, 0) dengan titik putar di tengah: pusatnya dari
 * kotak di layar, skala dan kemiringannya dari kartu itu sendiri — kartu
 * slot memakai transform (--dock-transform), kartu koleksi memakai CSS
 * `scale` di dalam slot yang dimiringkan.
 */
function placeOf(card: HTMLElement): string | null {
  const r = card.getBoundingClientRect();
  if (!r.width) return null;
  let s: number;
  let rot: number;
  if (card.classList.contains("is-dock")) {
    const m = new DOMMatrix(getComputedStyle(card).transform);
    s = Math.hypot(m.a, m.b);
    rot = +((Math.atan2(m.b, m.a) * 180) / Math.PI).toFixed(3);
  } else {
    s = parseFloat(getComputedStyle(card).scale) || 1;
    rot = Number(card.closest<HTMLElement>("[data-rot]")?.dataset.rot) || 0;
  }
  return place(r.left + r.width / 2 - card.offsetWidth / 2, r.top + r.height / 2 - card.offsetHeight / 2, rot, s);
}

/** Tengah layar, tegak, setinggi ±72% layar (dibatasi lebar layar). */
function centre(w: number, h: number) {
  const s = Math.min((window.innerHeight * 0.72) / h, (window.innerWidth * 0.84) / w);
  return place(window.innerWidth / 2 - w / 2, window.innerHeight / 2 - h / 2, 0, s);
}

/** Salinan kartu di lapisan teratas, tepat di atas aslinya. */
function lift(card: HTMLElement, from: string, into: HTMLElement) {
  const fly = card.cloneNode(true) as HTMLElement;
  fly.classList.remove("is-dock", "is-locked");
  fly.classList.add("flight__card");
  fly.removeAttribute("href");
  fly.removeAttribute("tabindex");
  fly.style.removeProperty("visibility");
  fly.querySelector<HTMLElement>(".mcard__tilt")?.style.removeProperty("transform");
  fly.style.transform = from;
  into.append(fly);
  return fly;
}

/** Tirai berwarna dasar kartunya (data-color), sama dengan latar halaman
 *  kartu itu; tepian dan bayangan kartu menjaga bentuknya tetap terlihat. */
/** Warna #rrggbb yang gelap (kartu profil): tirainya dibuat sedikit lebih terang, bukan lebih gelap. */
function isDark(hex: string) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!m) return false;
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.25;
}

function curtain(tint?: string) {
  const root = document.createElement("div");
  root.className = "tirai";
  root.setAttribute("aria-hidden", "true");
  const wrap = document.createElement("div");
  wrap.className = "tirai__wrap";
  if (tint) {
    wrap.style.setProperty("--tirai", tint);
    wrap.dataset.tone = isDark(tint) ? "gelap" : "terang";
  }
  root.append(wrap);
  return { root, wrap };
}

const glide = (el: HTMLElement, from: string, to: string) =>
  el.animate([{ transform: from }, { transform: to }], { duration: FLY, easing: EXPO_IN_OUT, fill: "forwards" }).finished;

/**
 * Kartu ke tengah + tirai menutup → pindah halaman (`go`) → tirai pergi +
 * kartu ke tempat barunya. `card` boleh null (hanya tirai).
 */
function travel(card: HTMLElement | null, go: () => void, before?: () => void) {
  const l = layer();
  if (!l) return false;
  active = true;

  const { root, wrap } = curtain(card?.dataset.color);
  l.append(root);
  const from = card ? placeOf(card) : null;
  let fly: HTMLElement | null = null;
  let mid = "";
  if (card && from) {
    fly = lift(card, from, l);
    card.style.visibility = "hidden";
    mid = centre(card.offsetWidth, card.offsetHeight);
    glide(fly, from, mid);
  }

  const landed = new Promise<HTMLElement | null>((res) => (landedResolve = res));
  const timeout = new Promise<null>((res) => setTimeout(() => res(null), 1600 + CURTAIN));
  const opts = { duration: CURTAIN, easing: EXPO_IN_OUT, fill: "forwards" as const };

  wrap
    .animate([{ transform: "translateY(100%)" }, { transform: "translateY(0%)" }], opts)
    .finished.then(() => {
      before?.();
      go();
      return Promise.race([landed, timeout]);
    })
    .then((target) => {
      const steps: Array<Promise<unknown>> = [
        wrap.animate([{ transform: "translateY(0%)" }, { transform: "translateY(-100%)" }], opts).finished,
      ];
      if (fly) {
        const to = target ? placeOf(target) : null;
        if (target && to) {
          target.style.visibility = "hidden";
          steps.push(glide(fly, mid, to).then(() => target.style.removeProperty("visibility")));
        } else {
          steps.push(fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" }).finished);
        }
      }
      return Promise.all(steps);
    })
    .finally(() => {
      root.remove();
      fly?.remove();
      // Kartu asal yang tetap ada setelah pindah halaman (kipas di footer
      // hidup di layout) harus muncul lagi.
      card?.style.removeProperty("visibility");
      active = false;
      window.dispatchEvent(new Event(SETTLED));
    });
  return true;
}

/**
 * Halaman tujuan memanggil ini saat sudah tergambar, dengan kartu yang
 * menjadi tempat mendarat (kartu slot, atau kartu di koleksi).
 */
export function land(target?: HTMLElement | null) {
  landedResolve?.(target ?? null);
  landedResolve = null;
}

/**
 * Kartu → halaman. `card` adalah elemen .mcard yang diklik.
 * Mengembalikan false kalau animasi tidak dijalankan (biarkan tautan biasa).
 */
export function launch(card: HTMLElement, href: string, router: Router) {
  if (active || reducedMotion()) return false;
  return travel(card, () => router.push(href), undefined);
}

/**
 * Halaman → koleksi (tombol ×, "← Koleksi", Esc, dan tombol back).
 *
 * `replace`: dipakai tombol back HP/peramban. Saat itu riwayat sudah mundur
 * ke beranda, jadi entri itu ditimpa, bukan ditambah entri baru, dan
 * tombol forward tetap membuka kartu tadi.
 * `remember`: catat kartu ini supaya koleksi menggulir ke sana dan kartunya
 * mendarat di tempatnya.
 */
export function depart(
  id: string,
  router: Router,
  href = "/",
  { replace = false, remember = true }: { replace?: boolean; remember?: boolean } = {}
) {
  if (active) return;
  const note = () => {
    if (!remember) return;
    try {
      sessionStorage.setItem(RETURN_KEY, id);
    } catch {}
  };
  const go = () => (replace ? router.replace(href) : router.push(href));
  const dock = document.querySelector<HTMLElement>(".mcard.is-dock");
  if (reducedMotion() || !travel(dock, go, note)) go();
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

/**
 * Menu → halaman lain, tanpa layar kosong di tengah: halaman tujuan naik
 * dari bawah menutupi halaman lama, sementara halaman lama terdorong sedikit
 * ke atas dan meredup (CSS di edition.css, html.is-turning). Memakai View
 * Transitions API: browser memotret halaman lama, router pindah, lalu kedua
 * potret dianimasikan. Peramban tanpa API ini (atau gerak dikurangi) pindah
 * biasa. Mengembalikan false kalau animasi tidak dijalankan.
 */
export function turn(href: string, router: Router) {
  if (active || reducedMotion() || typeof document.startViewTransition !== "function") return false;
  // Tautan ke halaman yang sedang dibuka: tidak ada yang perlu dianimasikan.
  if (new URL(href, location.href).pathname === location.pathname) return false;
  active = true;
  const from = location.pathname;
  const html = document.documentElement;
  html.classList.add("is-turning");
  // Potret halaman baru diambil setelah janji ini selesai: tunggu alamat
  // berganti (halaman baru sudah dipasang), paling lama 3 detik. Jangan
  // menunggu requestAnimationFrame di sini: selama transisi menunggu,
  // browser tidak menggambar frame, jadi rAF tidak akan pernah datang.
  const vt = document.startViewTransition(
    () =>
      new Promise<void>((res) => {
        router.push(href);
        const t0 = performance.now();
        const tick = () => {
          if (location.pathname !== from || performance.now() - t0 > 3000) window.setTimeout(res, 0);
          else window.setTimeout(tick, 20);
        };
        tick();
      })
  );
  // Kalau transisi dibatalkan browser, halaman tetap pindah; cukup bereskan.
  vt.ready.catch(() => {});
  vt.finished
    .catch(() => {})
    .then(() => {
      html.classList.remove("is-turning");
      active = false;
      window.dispatchEvent(new Event(SETTLED));
    });
  return true;
}

let glideRaf = 0;

/**
 * Gulir halus ke sebuah elemen (atau angka Y) di halaman yang sama, dengan
 * kurva yang sama seperti tirai. Lamanya ikut jarak (0,7–1,4 detik). Roda
 * mouse, sentuhan, atau tombol panah membatalkannya supaya pengguna tidak
 * merasa "ditarik".
 */
export function glideTo(target: HTMLElement | number) {
  const y0 = window.scrollY;
  const y1 = Math.max(
    0,
    Math.min(
      typeof target === "number" ? target : target.getBoundingClientRect().top + y0,
      document.documentElement.scrollHeight - window.innerHeight
    )
  );
  cancelAnimationFrame(glideRaf);
  if (reducedMotion() || Math.abs(y1 - y0) < 2) {
    window.scrollTo({ top: y1, behavior: "instant" });
    return;
  }
  const dur = Math.min(1400, Math.max(700, Math.abs(y1 - y0) * 0.35));
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const stop = () => {
    cancelAnimationFrame(glideRaf);
    off();
  };
  const off = () => {
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  const t0 = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / dur);
    window.scrollTo({ top: y0 + (y1 - y0) * ease(t), behavior: "instant" });
    if (t < 1) glideRaf = requestAnimationFrame(step);
    else off();
  };
  glideRaf = requestAnimationFrame(step);
}

/** Klik biasa (bukan ctrl/cmd/tengah) yang boleh diambil alih animasi. */
export function plainClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}
