import Link from "next/link";
import type { Metadata } from "next";
import { getProfile, getTimeline } from "@/lib/content";
import { formatPeriod } from "@/lib/work";
import { getCard, getNextCard } from "@/lib/edition";
import { ProjectPage } from "@/components/edition/project-page";

export const metadata: Metadata = {
  title: "Perjalanan",
  description: "Perjalanan pendidikan, program, dan pengalaman kerja.",
};

const TYPE_LABEL: Record<string, string> = {
  education: "Pendidikan",
  work: "Kerja",
  internship: "Magang",
  organization: "Organisasi",
  freelance: "Freelance",
  milestone: "Titik balik",
};

/** Halaman kartu profil: siapa, dari mana, dan perjalanannya. */
export default function Journey() {
  const p = getProfile();
  const { entries } = getTimeline();
  const card = getCard("profil")!;

  return (
    <ProjectPage
      card={card}
      eyebrow="(PROFIL) — PERJALANAN"
      heading={p.name}
      facts={[
        ["Peran", p.headline],
        ["Kuliah", `${p.education.degree}, ${p.education.institution}`],
        ["Fokus", p.education.focus],
        ["Asal", `${p.location.city}, ${p.location.region ?? p.location.country}`],
      ]}
      next={getNextCard("profil")}
    >
      <p className="proj__tagline">{p.bio.short}</p>

      <ol className="jalan">
        {entries.map((e) => (
          <li key={e.id} className="jalan__item">
            <div className="jalan__meta">
              <span>{formatPeriod(e.startDate, e.endDate)}</span>
              <span>{TYPE_LABEL[e.type] ?? e.type}</span>
              {e.endDate === null && <span className="jalan__live">berjalan</span>}
            </div>
            <div>
              <h2>{e.title}</h2>
              <p className="jalan__org">
                {e.organization}
                {e.location && ` · ${e.location}`}
              </p>
              <p>{e.summary}</p>
              {e.highlights.length > 0 && (
                <ul>
                  {e.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
              {e.stack.length > 0 && <p className="jalan__stack">{e.stack.join(" · ")}</p>}
              {(e.relatedWork || e.link?.startsWith("http")) && (
                <div className="jalan__links">
                  {e.relatedWork && (
                    <Link href={`/work/${e.relatedWork}/`} className="btn-e">
                      Lihat kartunya →
                    </Link>
                  )}
                  {e.link?.startsWith("http") && (
                    <a href={e.link} target="_blank" rel="noreferrer" className="btn-e">
                      Repositori ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </ProjectPage>
  );
}
