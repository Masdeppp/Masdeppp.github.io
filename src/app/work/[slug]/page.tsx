import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { getAllWork, getWorkBySlug, getSections, splitSteps, slugifyHeading, formatPeriod, STATUS_LABEL } from "@/lib/work";
import { getCard, getNextCard } from "@/lib/edition";
import { ProjectPage } from "@/components/edition/project-page";
import { Chapters, type Chapter } from "@/components/edition/chapters";

/** Semua case study dirender statis saat build — tidak ada kerja di runtime. */
export function generateStaticParams() {
  return getAllWork().map((w) => ({ slug: w.frontmatter.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = getWorkBySlug(slug);
  if (!entry) return {};
  return { title: entry.frontmatter.title, description: entry.frontmatter.tagline };
}

/** Teks polos dari children React — judul MDX bisa berisi <strong>/<code>. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

/* h2 di tulisan diberi id supaya daftar isi bisa menunjuk ke sana.
   Aturan id-nya slugifyHeading — sama persis dengan getHeadings. */
const mdxComponents = {
  h2: ({ children, ...rest }: ComponentPropsWithoutRef<"h2">) => (
    <h2 {...rest} id={slugifyHeading(textOf(children))}>
      {children}
    </h2>
  ),
};

const mdxOptions = { mdxOptions: { remarkPlugins: [remarkGfm] } };
const md = (source: string) =>
  source ? <MDXRemote source={source} components={mdxComponents} options={mdxOptions} /> : undefined;

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = getWorkBySlug(slug);
  const card = getCard(slug);
  if (!entry || !card) notFound();

  const { frontmatter: f, body } = entry;
  // Tiap "## Bagian" jadi satu bab. Daftar poin pertama di bagian Approach
  // jadi kartu langkah; bagian lain memakai nomor babnya sebagai hiasan.
  const chapters: Chapter[] = getSections(body).map((s, i) => {
    const base = { id: s.id, label: s.title, title: s.title };
    if (/^approach/i.test(s.title)) {
      const { before, steps, after } = splitSteps(s.body);
      if (steps.length) {
        return {
          ...base,
          body: md(before),
          steps: steps.map((st) => ({ title: st.title?.replace(/`/g, ""), body: md(st.body) })),
          after: md(after),
        };
      }
    }
    return { ...base, mark: String(i + 1).padStart(2, "0"), body: md(s.body) };
  });
  const next = getNextCard(slug);
  const period = /^TODO/i.test(f.period.start) ? STATUS_LABEL[f.status] : formatPeriod(f.period.start, f.period.end);

  // Link yang masih placeholder tidak ditampilkan sebagai tautan.
  const links = Object.entries(f.links).filter(
    ([, url]) => typeof url === "string" && url.startsWith("http")
  ) as Array<[string, string]>;

  return (
    <ProjectPage
      card={card}
      heading={f.title}
      facts={[
        ["Period", period],
        ["Role", f.role.replace(/[.\s]+$/, "")],
        ["Team", f.team],
        ["Stack", f.stack.join(", ")],
      ]}
      next={next}
    >
      <p className="proj__tagline">{f.tagline}</p>

      {f.metrics.length > 0 && (
        <ul className="proj__metrics">
          {f.metrics.map((m) => (
            <li key={m.label}>
              <b>{m.value}</b>
              <span>{m.label}</span>
              {m.note && <small>{m.note}</small>}
            </li>
          ))}
        </ul>
      )}

      {links.length > 0 && (
        <div className="proj__links">
          {links.map(([label, url]) => (
            <a key={label} className="btn-e" href={url} target="_blank" rel="noreferrer">
              {label} ↗
            </a>
          ))}
        </div>
      )}

      <Chapters chapters={chapters} />
    </ProjectPage>
  );
}
