import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { workFrontmatterSchema, type WorkFrontmatter } from "./schema";

/**
 * Pembaca case study dari content/work/*.mdx
 *
 * Sama seperti lib/content.ts: ini SATU-SATUNYA pintu antara file MDX dan UI.
 * Komponen tidak pernah membaca file MDX sendiri.
 */

const WORK_DIR = path.join(process.cwd(), "content", "work");

export type WorkEntry = {
  frontmatter: WorkFrontmatter;
  body: string;
};

/** File yang diawali "_" adalah template/arsip, bukan case study. */
function isCaseStudy(file: string) {
  return file.endsWith(".mdx") && !file.startsWith("_");
}

export function getAllWork(): WorkEntry[] {
  if (!fs.existsSync(WORK_DIR)) return [];

  const entries = fs
    .readdirSync(WORK_DIR)
    .filter(isCaseStudy)
    .map((file) => {
      const raw = fs.readFileSync(path.join(WORK_DIR, file), "utf8");
      const { data, content } = matter(raw);

      const parsed = workFrontmatterSchema.safeParse(data);
      if (!parsed.success) {
        const issues = parsed.error.issues
          .map((i) => `  • ${i.path.join(".") || "(root)"} — ${i.message}`)
          .join("\n");
        throw new Error(
          `[work] Frontmatter tidak valid di content/work/${file}\n${issues}`
        );
      }

      // Metrik yang nilainya kosong (atau masih TODO) tidak ditampilkan.
      // Lebih baik kartunya punya dua metrik terisi daripada tiga metrik
      // yang satu di antaranya kosong.
      const frontmatter = {
        ...parsed.data,
        metrics: parsed.data.metrics.filter(
          (m) => m.value.trim() !== "" && !/^TODO/i.test(m.value.trim())
        ),
      };

      return { frontmatter, body: content };
    });

  // Featured dulu, lalu urut berdasarkan `order`.
  return entries.sort((a, b) => {
    if (a.frontmatter.featured !== b.frontmatter.featured) {
      return a.frontmatter.featured ? -1 : 1;
    }
    return a.frontmatter.order - b.frontmatter.order;
  });
}

export function getWorkBySlug(slug: string): WorkEntry | undefined {
  return getAllWork().find((w) => w.frontmatter.slug === slug);
}

export const getFeaturedWork = () =>
  getAllWork().filter((w) => w.frontmatter.featured);

/**
 * Case study sesudahnya, berputar — yang terakhir menunjuk ke yang pertama.
 * Dipakai di kaki halaman case study supaya pembaca punya jalan lanjut
 * selain tombol kembali.
 */
export function getNextWork(slug: string): WorkEntry | null {
  const all = getAllWork();
  const i = all.findIndex((w) => w.frontmatter.slug === slug);
  if (i === -1 || all.length < 2) return null;
  return all[(i + 1) % all.length];
}

export type WorkHeading = { id: string; text: string };

/** "Pendekatan & Keputusan Teknis" → "pendekatan-dan-keputusan-teknis" */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // buang tanda diakritik hasil NFKD
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Judul bagian (`## ...`) dari isi MDX, untuk daftar isi case study.
 *
 * id-nya dibuat dengan slugifyHeading yang SAMA dengan komponen h2 di
 * halaman case study — kalau dua tempat itu memakai aturan berbeda,
 * tautan daftar isi diam-diam tidak mengarah ke mana pun.
 */
export function getHeadings(body: string): WorkHeading[] {
  const headings: WorkHeading[] = [];
  let inFence = false;

  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const m = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) {
      const text = m[1].replace(/[*_`]/g, "").trim();
      headings.push({ id: slugifyHeading(text), text });
    }
  }

  return headings;
}

export type WorkSection = { id: string; title: string; body: string };
export type WorkStep = { title?: string; body: string };

/**
 * Isi MDX dipecah per bagian `## ...` untuk halaman kartu (satu bagian =
 * satu panel). Teks sebelum judul pertama (misalnya judul lengkap skripsi
 * atau kalimat konteks) ikut ke bagian "Context": digabung kalau bagian
 * pertama memang Context, atau menjadi bagian Context sendiri.
 */
export function getSections(body: string): WorkSection[] {
  const parts: Array<{ title: string; lines: string[] }> = [{ title: "", lines: [] }];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const m = inFence ? null : /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) parts.push({ title: m[1].replace(/[*_`]/g, "").trim(), lines: [] });
    else parts[parts.length - 1].lines.push(line);
  }
  const [lead, ...rest] = parts;
  const leadText = lead.lines.join("\n").trim();
  if (leadText) {
    if (rest[0] && /^context$/i.test(rest[0].title)) rest[0].lines.unshift(leadText, "");
    else rest.unshift({ title: "Context", lines: [leadText] });
  }
  return rest.map((p) => ({ id: slugifyHeading(p.title), title: p.title, body: p.lines.join("\n").trim() }));
}

/**
 * Daftar poin pertama di sebuah bagian dipisah jadi langkah-langkah
 * (kartu bersudut di bagian Approach). Poin "**Judul**: penjelasan"
 * menjadi judul + isi; poin tanpa huruf tebal di depan hanya punya isi.
 * Teks sebelum dan sesudah daftar itu dikembalikan apa adanya.
 */
export function splitSteps(md: string): { before: string; steps: WorkStep[]; after: string } {
  const lines = md.split(/\r?\n/);
  const start = lines.findIndex((l) => /^[-*]\s+/.test(l));
  if (start < 0) return { before: md, steps: [], after: "" };
  let end = start;
  const items: string[][] = [];
  while (end < lines.length) {
    const l = lines[end];
    if (/^[-*]\s+/.test(l)) items.push([l.replace(/^[-*]\s+/, "")]);
    else if (/^\s{2,}\S/.test(l) && items.length) items[items.length - 1].push(l.trim());
    else break;
    end++;
  }
  // Hanya poin berjudul tebal di awal daftar yang jadi kartu; poin
  // catatan sesudahnya (tanpa judul) jadi kalimat biasa di bawah kartu.
  const steps: WorkStep[] = [];
  let k = 0;
  for (; k < items.length; k++) {
    const m = /^\*\*(.+?)\*\*([\s\S]*)$/.exec(items[k].join(" "));
    if (!m) break;
    const body = m[2].replace(/^[\s,;:—–-]+/, "").trim();
    steps.push({ title: m[1].trim(), body: body.replace(/^[a-z]/, (c) => c.toUpperCase()) });
  }
  if (steps.length < 2) return { before: md, steps: [], after: "" };
  const rest = items
    .slice(k)
    .map((it) => it.join(" ").replace(/([^.!?])$/, "$1."))
    .join("\n\n");
  return {
    before: lines.slice(0, start).join("\n").trim(),
    steps,
    after: [rest, lines.slice(end).join("\n").trim()].filter(Boolean).join("\n\n"),
  };
}

/** "2024-10" → "Oct 2024". Nilai TODO dibiarkan apa adanya. */
export function formatMonth(value: string | null): string {
  if (!value) return "present";
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  if (!m) return value;
  const BULAN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${BULAN[Number(m[2]) - 1]} ${m[1]}`;
}

export function formatPeriod(start: string, end: string | null): string {
  return `${formatMonth(start)} — ${formatMonth(end)}`;
}

export const STATUS_LABEL: Record<WorkFrontmatter["status"], string> = {
  shipped: "Shipped",
  wip: "In progress",
  archived: "Archived",
};

/**
 * Memetakan domain proyek ke warna sistem.
 *
 * Ini yang membuat warna di situs ini punya arti: sian untuk machine
 * learning, terakota untuk web/backend, indigo untuk riset. Pengunjung
 * bisa memilah jenis proyek sekilas, tanpa membaca label satu per satu.
 *
 * Urutannya sengaja: ML diperiksa lebih dulu, karena proyek yang
 * menggabungkan ML dan web sebaiknya dibaca sebagai proyek ML.
 */
export type DomainTone = "ml" | "web" | "research";

export function domainTone(domain: string[]): DomainTone {
  if (domain.includes("research")) return "research";
  if (domain.includes("ml") || domain.includes("nlp")) return "ml";
  return "web";
}

/** Label stiker domain di pojok kartu — teks pendamping warnanya. */
export const TONE_LABEL: Record<DomainTone, string> = {
  ml: "Machine Learning",
  web: "Web & Backend",
  research: "Research & NLP",
};
