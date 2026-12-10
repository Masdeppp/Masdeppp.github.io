import { getProfile, getTimeline, getAchievements } from "./content";
import { getAllWork, STATUS_LABEL, type WorkEntry } from "./work";

/**
 * EDISI KOLEKTOR — data untuk kartu koleksi di beranda dan halaman proyek.
 *
 * Kartu tidak punya file konten sendiri. Semuanya diturunkan dari konten
 * yang sudah ada (profile.json, work/*.mdx, timeline.json,
 * achievements.json), supaya menambah proyek tetap cukup dengan menambah
 * satu file MDX: kartunya ikut muncul, lengkap dengan warna dan visual.
 */

/**
 * bg/ink: warna kartu dan halamannya. tirai: latar saat kartu terbang —
 * warna lain dari palet yang kontras dengan kartunya (bukan hitam, bukan
 * warna kartu itu sendiri), supaya perpindahan abu → tirai → halaman
 * terasa sebagai satu rangkaian warna.
 */
export const CARD_COLORS = {
  lime: { bg: "#c8f53a", ink: "#10140a", tirai: "#ff8fc2" },
  orange: { bg: "#ff8a3d", ink: "#1d0d02", tirai: "#6f8cff" },
  pink: { bg: "#ff8fc2", ink: "#1d0b15", tirai: "#c8f53a" },
  blue: { bg: "#6f8cff", ink: "#060a22", tirai: "#ff8a3d" },
  cream: { bg: "#efe8da", ink: "#1a1712", tirai: "#6f8cff" },
  night: { bg: "#121212", ink: "#f2f2ee", tirai: "#c8f53a" },
  gold: { bg: "#d7a331", ink: "#2a1c00", tirai: "#6f8cff" },
} as const;

export type CardColor = keyof typeof CARD_COLORS;
export type CardVisual = "face" | "graph" | "matrix" | "radial" | "bars" | "bids" | "star";

/** Urutan warna untuk proyek yang tidak memilih warnanya sendiri. */
export const COLOR_CYCLE: CardColor[] = ["lime", "orange", "pink", "blue", "cream"];

export type ModelCard = {
  id: string;
  kind: "profile" | "work" | "gold";
  href: string;
  /** Nomor urut di koleksi, mulai 1. */
  no: number;
  label: string;
  type: string;
  title: string;
  color: CardColor;
  facts: Array<[string, string]>;
  stat: string;
  visual: CardVisual;
  rarity: number;
};

const DOMAIN_LABEL: Record<string, string> = {
  ml: "ML",
  nlp: "NLP",
  research: "RISET",
  web: "WEB",
  backend: "BACKEND",
  mobile: "MOBILE",
  data: "DATA",
};

function typeLabel(domain: string[]): string {
  return domain
    .map((d) => DOMAIN_LABEL[d] ?? d.toUpperCase())
    .slice(0, 2)
    .join(" · ");
}

/** "SiMiJu - Sistem Deteksi ..." → "SiMiJu". */
export function shortTitle(entry: WorkEntry): string {
  const f = entry.frontmatter;
  if (f.card?.title) return f.card.title;
  return f.title.split(/\s+[-–—:]\s+/)[0].trim();
}

function yearRange(start: string, end: string | null): string | null {
  const a = /^(\d{4})/.exec(start)?.[1];
  if (!a) return null;
  const b = end ? /^(\d{4})/.exec(end)?.[1] : null;
  return !b || b === a ? a : `${a}–${b}`;
}

function workVisual(domain: string[], seen: Set<CardVisual>): CardVisual {
  const want: CardVisual = domain.includes("research")
    ? "graph"
    : domain.includes("nlp")
      ? "matrix"
      : domain.includes("ml")
        ? "radial"
        : seen.has("bars")
          ? "bids"
          : "bars";
  seen.add(want);
  return want;
}

/** Angka-angka besar di bagian perkenalan, semuanya dihitung dari konten. */
export function getHeadlineStats(): Array<{ value: string; label: string }> {
  const stats: Array<{ value: string; label: string }> = [];
  const p = getProfile();

  const edu = getTimeline().entries.find((e) => e.type === "education");
  const ipk = edu?.highlights
    .map((h) => /IPK\s*([\d.,]+)/i.exec(h)?.[1])
    .find(Boolean);
  if (ipk) stats.push({ value: ipk, label: `IPK, ${p.education.degree.replace(/^Sarjana\s*/, "")}` });

  const certs = getAchievements().items.reduce(
    (n, a) => n + (a.children ?? []).reduce((m, c) => m + c.courses.length, 0),
    0
  );
  if (certs > 0) stats.push({ value: String(certs), label: "sertifikat kursus" });

  const work = getAllWork();
  stats.push({ value: String(work.length), label: "proyek di koleksi" });
  return stats;
}

function workCard(entry: WorkEntry, i: number, seen: Set<CardVisual>): Omit<ModelCard, "no"> {
  const f = entry.frontmatter;
  const years = /^TODO/i.test(f.period.start) ? null : yearRange(f.period.start, f.period.end);
  const m = f.metrics[0];
  return {
    id: f.slug,
    kind: "work",
    href: `/work/${f.slug}/`,
    label: "(proyek)",
    type: typeLabel(f.domain),
    title: shortTitle(entry),
    color: f.card?.color ?? COLOR_CYCLE[i % COLOR_CYCLE.length],
    facts: [
      years ? ["tahun", years] : ["status", STATUS_LABEL[f.status]],
      ["peran", f.role.replace(/[.\s]+$/, "")],
    ],
    stat: m ? `${m.value} — ${m.label}` : f.stack.slice(0, 3).join(" · "),
    visual: f.card?.visual ?? workVisual(f.domain, seen),
    rarity: f.featured ? 3 : 2,
  };
}

/** Seluruh koleksi: kartu profil, kartu proyek, lalu kartu emas. */
export function getCollection(): ModelCard[] {
  const p = getProfile();
  const [first, ...rest] = p.name.split(" ");
  const edu = getTimeline().entries.find((e) => e.type === "education");
  const ipk = edu?.highlights.map((h) => /IPK\s*([\d.,]+)/i.exec(h)?.[1]).find(Boolean);
  const seen = new Set<CardVisual>();

  const cards: Array<Omit<ModelCard, "no">> = [
    {
      id: "profil",
      kind: "profile",
      href: "/journey/",
      label: "(profil)",
      type: "ML · WEB",
      title: first.toUpperCase(),
      color: "night",
      facts: [
        ["nama", rest.join(" ")],
        ["asal", p.location.city],
      ],
      stat: [ipk ? `IPK ${ipk}` : null, p.education.institution].filter(Boolean).join(" · "),
      visual: "face",
      rarity: 3,
    },
    ...getAllWork().map((w, i) => workCard(w, i, seen)),
  ];

  const total = cards.length;
  cards.push({
    id: "emas",
    kind: "gold",
    href: "/kontak/",
    label: "(langka)",
    type: "EMAS",
    title: "KARTU EMAS",
    color: "gold",
    facts: [
      ["isi", "kontak langsung"],
      ["syarat", `${total} / ${total} kartu`],
    ],
    stat: "terima kasih sudah mengoleksi",
    visual: "star",
    rarity: 4,
  });

  return cards.map((c, i) => ({ ...c, no: i + 1 }));
}

export function getCard(id: string): ModelCard | undefined {
  return getCollection().find((c) => c.id === id);
}

/** Kartu sesudahnya di halaman proyek. Kartu emas tidak ikut berputar. */
export function getNextCard(id: string): ModelCard {
  const list = getCollection().filter((c) => c.kind !== "gold");
  const i = list.findIndex((c) => c.id === id);
  return list[(i + 1) % list.length];
}
