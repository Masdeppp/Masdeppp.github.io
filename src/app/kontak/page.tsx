import type { Metadata } from "next";
import { getProfile } from "@/lib/content";
import { getCard } from "@/lib/edition";
import { ProjectPage } from "@/components/edition/project-page";

export const metadata: Metadata = {
  title: "Kartu emas",
  description: "Kontak langsung.",
};

const STATUS: Record<string, string> = {
  open: "Terbuka untuk tawaran",
  selective: "Selektif",
  closed: "Sedang tidak mencari",
};

/** Teks konten yang masih placeholder ("TODO ...") tidak ditampilkan. */
const filled = (s: string | undefined) => !!s && !/TODO/i.test(s);

/** Halaman kartu emas — hadiah untuk yang mengumpulkan semua kartu. */
export default function Kontak() {
  const p = getProfile();
  const card = getCard("emas")!;
  const links: Array<[string, string]> = [
    ["GitHub", p.links.github],
    ["LinkedIn", p.links.linkedin],
  ];

  return (
    <ProjectPage
      card={card}
      eyebrow="(LANGKA) — SEMUA KARTU TERKUMPUL"
      heading="Kontak langsung"
      facts={[
        ["Email", p.links.email],
        ["Status", STATUS[p.availability.status]],
        ["Lokasi", `${p.location.city}, ${p.location.country}`],
        ["Bahasa", p.languages.map((l) => l.name).join(", ")],
      ]}
    >
      <p className="proj__tagline">
        Terima kasih sudah mengoleksi semua kartu. Cara tercepat menghubungiku adalah lewat email.
      </p>
      {filled(p.availability.note) && <p className="proj__note">{p.availability.note}</p>}
      {filled(p.seeking) && <p className="proj__note">{p.seeking}</p>}
      <div className="proj__links">
        <a className="btn-e btn-e--solid" href={`mailto:${p.links.email}`}>
          Kirim email ↗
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
