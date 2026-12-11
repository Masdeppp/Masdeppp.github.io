import type { Metadata } from "next";
import { getProfile } from "@/lib/content";
import { getCard } from "@/lib/edition";
import { ProjectPage } from "@/components/edition/project-page";

export const metadata: Metadata = {
  title: "Gold card",
  description: "Direct contact.",
};

const STATUS: Record<string, string> = {
  open: "Open to offers",
  selective: "Selective",
  closed: "Not looking right now",
};

/** Teks konten yang masih placeholder ("TODO ...") tidak ditampilkan. */
const filled = (s: string | undefined) => !!s && !/TODO/i.test(s);

/** Halaman kartu emas — hadiah untuk yang mengumpulkan semua kartu. */
export default function Contact() {
  const p = getProfile();
  const card = getCard("emas")!;
  const links: Array<[string, string]> = [
    ["GitHub", p.links.github],
    ["LinkedIn", p.links.linkedin],
  ];

  return (
    <ProjectPage
      card={card}
      heading="Direct contact"
      facts={[
        ["Email", p.links.email],
        ["Status", STATUS[p.availability.status]],
        ["Location", `${p.location.city}, ${p.location.country}`],
        ["Languages", p.languages.map((l) => l.name).join(", ")],
      ]}
    >
      <p className="proj__tagline">
        Thanks for collecting every card. The fastest way to reach me is by email.
      </p>
      {filled(p.availability.note) && <p className="proj__note">{p.availability.note}</p>}
      {filled(p.seeking) && <p className="proj__note">{p.seeking}</p>}
      <div className="proj__links">
        <a className="btn-e btn-e--solid" href={`mailto:${p.links.email}`}>
          Send an email ↗
        </a>
        {links
          .filter(([, href]) => href.startsWith("http"))
          .map(([label, href]) => (
            <a key={label} className="btn-e" href={href} target="_blank" rel="noreferrer">
              {label} ↗
            </a>
          ))}
      </div>
    </ProjectPage>
  );
}
