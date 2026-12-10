"use client";

/**
 * PENERBANGAN KARTU — animasi kartu → halaman proyek, dan sebaliknya.
 *
 * Cara kerjanya mirip "shared element transition", tanpa library:
 *   1. Kartu yang diklik digandakan ke lapisan #flight-layer (posisi fixed,
 *      di atas seluruh halaman). Kartu aslinya disembunyikan.
 *   2. Gandaan itu terbang ke slot di pojok kiri atas, sementara panel
 *      berwarna kartu meluas dari posisi kartu sampai memenuhi layar.
 *   3. Di tengah jalan, router pindah ke halaman proyek. Halaman itu
 *      digambar dengan warna dan kartu-di-slot yang SAMA persis, jadi
 *      saat lapisan dibuang tidak ada yang berkedip.
 *
 * #flight-layer ada di layout, sehingga tetap hidup selama navigasi
 * client-side. Kalau JavaScript mati atau pengguna minta gerak
 * dikurangi, kartu tetap tautan biasa.
 */

type Router = { push: (href: string, opts?: { scroll?: boolean }) => void };

const EASE = "cubic-bezier(.65,0,.25,1)";
const FULL = "inset(0px 0px 0px 0px round 0px)";
const RETURN_KEY = "flight:return";

let landedResolve: (() => void) | null = null;
let active = false;

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function layer(): HTMLElement | null {
  return document.getElementById("flight-layer");
}

/** Transformasi kartu yang sedang "parkir" di slot — dibaca dari CSS,
 *  supaya posisi slot cukup diatur di satu tempat (edition.css). */
function dockTransform(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--dock-transform").trim();
}

function cardSize(el: HTMLElement) {
  return { w: el.offsetWidth, h: el.offsetHeight };
}

/** Pembesaran kartu (properti CSS `scale`). Di koleksi kartu
 *  diperbesar mengikuti layar; di tempat lain nilainya 1. */
function scaleOf(el: HTMLElement): number {
  const k = parseFloat(getComputedStyle(el).scale);
  return Number.isFinite(k) && k > 0 ? k : 1;
}

/** Posisi kartu di layar sebagai transformasi untuk gandaannya. */
function placeOf(el: HTMLElement, rot = 0) {
  const r = el.getBoundingClientRect();
  const { w, h } = cardSize(el);
  const k = scaleOf(el);
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const sw = (w * k) / 2;
  const sh = (h * k) / 2;
  return {
    transform: `translate(${cx - w / 2}px, ${cy - h / 2}px) rotate(${rot}deg) scale(${k})`,
    lift: `translate(${cx - w / 2}px, ${cy - h / 2 - 26}px) rotate(0deg) scale(${k * 1.05})`,
    clip: `inset(${Math.max(0, cy - sh)}px ${Math.max(0, innerWidth - cx - sw)}px ${Math.max(0, innerHeight - cy - sh)}px ${Math.max(0, cx - sw)}px round ${Math.round(18 * k)}px)`,
  };
}

function rotationOf(el: HTMLElement): number {
  const host = el.closest<HTMLElement>("[data-rot]");
  return host ? Number(host.dataset.rot) || 0 : 0;
}

function makeFlyer(source: HTMLElement): HTMLElement {
  const f = source.cloneNode(true) as HTMLElement;
  f.classList.add("is-open", "flight__card");
  f.classList.remove("is-locked", "is-dock", "is-tossed");
  f.removeAttribute("href");
  f.setAttribute("aria-hidden", "true");
  const tilt = f.querySelector<HTMLElement>(".mcard__tilt");
  if (tilt) tilt.style.transform = "";
  f.style.width = `${source.offsetWidth}px`;
  f.style.height = `${source.offsetHeight}px`;
  return f;
}

function makePanel(color: string): HTMLElement {
  const p = document.createElement("div");
  p.className = "flight__panel";
  p.style.background = color;
  return p;
}

function cleanup(fade = true) {
  const l = layer();
  if (!l) return;
  const kids = [...l.children] as HTMLElement[];
  if (!fade || reducedMotion()) {
    kids.forEach((k) => k.remove());
  } else {
    kids.forEach((k) =>
      k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished.then(() => k.remove())
    );
  }
  active = false;
}

export const flightActive = () => active;

/** Halaman tujuan memanggil ini saat sudah tergambar. */
export function land() {
  landedResolve?.();
  landedResolve = null;
}

/**
 * Kartu → halaman. `card` adalah elemen .mcard yang diklik.
 * Mengembalikan false kalau animasi tidak dijalankan (biarkan tautan biasa).
 */
export function launch(card: HTMLElement, href: string, router: Router, opts: { toss?: HTMLElement | null } = {}) {
  const l = layer();
  if (!l || active || reducedMotion()) return false;
  active = true;

  const color = card.dataset.color || getComputedStyle(card).getPropertyValue("--bg");
  const start = placeOf(card, rotationOf(card));
  const flyer = makeFlyer(card);
  const panel = makePanel(color);
  l.append(panel, flyer);
  card.style.visibility = "hidden";

  if (opts.toss) {
    opts.toss.animate(
      [
        { transform: dockTransform(), opacity: 1 },
        { transform: "translate(-360px, -40px) rotate(-28deg) scale(.4)", opacity: 0 },
      ],
      { duration: 520, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }
    );
  }

  const dur = 950;
  const a1 = flyer.animate(
    [{ transform: start.transform }, { transform: start.lift, offset: 0.22 }, { transform: dockTransform() }],
    { duration: dur, easing: EASE, fill: "forwards" }
  );
  const a2 = panel.animate([{ clipPath: start.clip }, { clipPath: start.clip, offset: 0.18 }, { clipPath: FULL }], {
    duration: dur,
    easing: EASE,
    fill: "forwards",
  });

  const landed = new Promise<void>((res) => (landedResolve = res));
  window.setTimeout(() => router.push(href), 520);

  Promise.all([a1.finished, a2.finished]).then(() =>
    Promise.race([landed, new Promise((r) => setTimeout(r, 1600))]).then(() => {
      card.style.visibility = "";
      cleanup();
    })
  );
  return true;
}

/**
 * Halaman → koleksi. Dipanggil tombol × di halaman proyek: lapisan
 * menutupi layar dengan warna halaman dan kartu di slot, lalu router
 * kembali ke beranda. Koleksi memanggil `returnTo` setelah tergambar.
 */
export function depart(dockCard: HTMLElement, id: string, color: string, router: Router, href = "/") {
  const l = layer();
  if (!l || active || reducedMotion()) {
    router.push(href);
    return;
  }
  active = true;
  const flyer = makeFlyer(dockCard);
  flyer.style.transform = dockTransform();
  const panel = makePanel(color);
  l.append(panel, flyer);
  try {
    sessionStorage.setItem(RETURN_KEY, id);
  } catch {}
  router.push(href);
  // Kalau beranda tidak mengambil alih (misalnya pindah ke halaman lain),
  // lapisan tetap dibuang.
  window.setTimeout(() => {
    if (active && layer()?.querySelector(".flight__panel") === panel && !panel.dataset.taken) cleanup();
  }, 2500);
}

/** Id kartu yang sedang pulang ke koleksi, kalau ada. */
export function pendingReturn(): string | null {
  try {
    const id = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return id;
  } catch {
    return null;
  }
}

export function returnTo(card: HTMLElement) {
  const l = layer();
  const panel = l?.querySelector<HTMLElement>(".flight__panel");
  const flyer = l?.querySelector<HTMLElement>(".flight__card");
  if (!l || !panel || !flyer) {
    cleanup(false);
    return;
  }
  panel.dataset.taken = "1";
  const end = placeOf(card, rotationOf(card));
  card.style.visibility = "hidden";
  const a1 = flyer.animate(
    [{ transform: dockTransform() }, { transform: end.lift, offset: 0.78 }, { transform: end.transform }],
    { duration: 900, easing: EASE, fill: "forwards" }
  );
  panel.animate([{ clipPath: FULL }, { clipPath: end.clip }], {
    duration: 760,
    delay: 120,
    easing: EASE,
    fill: "forwards",
  });
  a1.finished.then(() => {
    card.style.visibility = "";
    cleanup(false);
  });
}

/** Klik biasa (bukan ctrl/cmd/tengah) yang boleh diambil alih animasi. */
export function plainClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}
