import fs from "node:fs";
import path from "node:path";
import { getProfile, getTimeline, getAchievements } from "./content";
import { getAllWork, type WorkEntry } from "./work";

/**
 * EDISI KOLEKTOR — data untuk kartu koleksi di beranda dan halaman proyek.
 *
 * Kartu tidak punya file konten sendiri. Semuanya diturunkan dari konten
 * yang sudah ada (profile.json, work/*.mdx, timeline.json,
 * achievements.json), supaya menambah proyek tetap cukup dengan menambah
 * satu file MDX: kartunya ikut muncul, lengkap dengan warna dan visual.
 */

/** bg/ink: warna kartu dan halamannya (juga latar saat kartu terbang). */
export const CARD_COLORS = {
  lime: { bg: "#c8f53a", ink: "#10140a" },
  orange: { bg: "#ff8a3d", ink: "#1d0d02" },
  pink: { bg: "#ff8fc2", ink: "#1d0b15" },
  blue: { bg: "#6f8cff", ink: "#060a22" },
  cream: { bg: "#efe8da", ink: "#1a1712" },
  // Hijau brand Moneytoring sendiri (brand/300 dan brand/950 di DESIGN.md-nya).
  mint: { bg: "#5fd8ae", ink: "#04281f" },
  night: { bg: "#121212", ink: "#f2f2ee" },
  gold: { bg: "#d7a331", ink: "#2a1c00" },
} as const;

export type CardColor = keyof typeof CARD_COLORS;
export type CardVisual = "face" | "graph" | "matrix" | "radial" | "bars" | "bids" | "gauge" | "star";

/** Urutan warna untuk proyek yang tidak memilih warnanya sendiri. */
export const COLOR_CYCLE: CardColor[] = ["lime", "orange", "pink", "blue", "cream"];

export type ModelCard = {
  id: string;
  kind: "profile" | "work" | "gold";
  href: string;
  /** Nomor urut di koleksi, mulai 1. */
  no: number;
  type: string;
  title: string;
  color: CardColor;
  visual: CardVisual;
  /** Gambar proyek (frontmatter `cover`); kalau ada, menggantikan visual. */
  image?: string;
  rarity: number;
};

const DOMAIN_LABEL: Record<string, string> = {
  ml: "ML",
  nlp: "NLP",
  research: "RESEARCH",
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
    .map((h) => /(?:GPA|IPK)\s*([\d.,]+)/i.exec(h)?.[1])
    .find(Boolean);
  if (ipk) stats.push({ value: ipk, label: `GPA, ${p.education.degree.replace(/^(?:Sarjana|Bachelor(?:'s)?(?:\s+(?:of|in))?)\s*/i, "")}` });

  const certs = getAchievements().items.reduce(
    (n, a) => n + (a.children ?? []).reduce((m, c) => m + c.courses.length, 0),
    0
  );
  if (certs > 0) stats.push({ value: String(certs), label: "course certificates" });

  const work = getAllWork();
  stats.push({ value: String(work.length), label: "projects in the collection" });
  return stats;
}

function workCard(entry: WorkEntry, i: number, seen: Set<CardVisual>): Omit<ModelCard, "no"> {
  const f = entry.frontmatter;
  return {
    id: f.slug,
    kind: "work",
    href: `/work/${f.slug}/`,
    type: typeLabel(f.domain),
    title: shortTitle(entry),
    color: f.card?.color ?? COLOR_CYCLE[i % COLOR_CYCLE.length],
    visual: f.card?.visual ?? workVisual(f.domain, seen),
    image: coverImage(f.cover),
    rarity: f.featured ? 3 : 2,
  };
}

/**
 * Sampul proyek dipakai hanya kalau berkasnya benar-benar ada di public/,
 * jadi proyek yang belum punya gambar tetap memakai visual bawaannya.
 */
function coverImage(cover: string | undefined): string | undefined {
  if (!cover?.startsWith("/")) return undefined;
  return fs.existsSync(path.join(process.cwd(), "public", cover)) ? cover : undefined;
}

/** Seluruh koleksi: kartu profil, kartu proyek, lalu kartu emas. */
export function getCollection(): ModelCard[] {
  const p = getProfile();
  const [first] = p.name.split(" ");
  const seen = new Set<CardVisual>();

  const cards: Array<Omit<ModelCard, "no">> = [
    {
      id: "profil",
      kind: "profile",
      href: "/journey/",
      type: "ML · WEB",
      title: first.toUpperCase(),
      color: "night",
      visual: "face",
      rarity: 3,
    },
    ...getAllWork().map((w, i) => workCard(w, i, seen)),
  ];

  cards.push({
    id: "emas",
    kind: "gold",
    href: "/contact/",
    type: "GOLD",
    title: "GOLD CARD",
    color: "gold",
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
