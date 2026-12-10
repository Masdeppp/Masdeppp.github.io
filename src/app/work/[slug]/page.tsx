import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { getAllWork, getWorkBySlug, getHeadings, slugifyHeading, formatPeriod, STATUS_LABEL } from "@/lib/work";
import { getCard, getNextCard } from "@/lib/edition";
import { ProjectPage } from "@/components/edition/project-page";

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

const DOMAIN_WORD: Record<string, string> = { ml: "ML", nlp: "NLP", research: "RISET", web: "WEB", backend: "BACKEND" };

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = getWorkBySlug(slug);
  const card = getCard(slug);
  if (!entry || !card) notFound();

  const { frontmatter: f, body } = entry;
  const headings = getHeadings(body);
  const next = getNextCard(slug);
  const period = /^TODO/i.test(f.period.start) ? STATUS_LABEL[f.status] : formatPeriod(f.period.start, f.period.end);

  // Link yang masih placeholder tidak ditampilkan sebagai tautan.
  const links = Object.entries(f.links).filter(
    ([, url]) => typeof url === "string" && url.startsWith("http")
  ) as Array<[string, string]>;

  return (
    <ProjectPage
      card={card}
      eyebrow={`(PROYEK ${String(card.no - 1).padStart(2, "0")}) — ${f.domain.map((d) => DOMAIN_WORD[d] ?? d.toUpperCase()).join(" · ")}`}
      heading={f.title}
      facts={[
        ["Periode", period],
        ["Peran", f.role.replace(/[.\s]+$/, "")],
        ["Tim", f.team],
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

      <div className="proj__case">
        {headings.length > 1 && (
          <aside className="proj__toc" aria-label="Daftar isi">
            <p className="eyebrow">ISI HALAMAN</p>
            <ol>
              {headings.map((h, i) => (
                <li key={h.id}>
                  <a href={`#${h.id}`}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </aside>
        )}
        <article className="mdx">
          <MDXRemote source={body} components={mdxComponents} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} />
        </article>
      </div>
    </ProjectPage>
  );
}
