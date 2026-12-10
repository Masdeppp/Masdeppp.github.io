import { getProfile } from "@/lib/content";

/** Teks konten yang masih placeholder ("TODO ...") tidak ditampilkan. */
const filled = (s: string | undefined) => !!s && !/TODO/i.test(s);

/**
 * Penutup semua halaman: ajakan menghubungi dalam huruf raksasa.
 * Tautan yang masih placeholder tidak ditampilkan — lebih baik tidak
 * ada daripada mengarah ke tempat yang salah.
 */
export function SiteFooter() {
  const p = getProfile();
  const links: Array<[string, string]> = [
    ["GitHub", p.links.github],
    ["LinkedIn", p.links.linkedin],
  ];

  return (
    <footer className="ajak" id="kontak">
      <p className="eyebrow">(KONTAK)</p>
      <p className="ajak__big" aria-hidden="true">
        AYO
        <br />
        NGOBROL
      </p>
      <h2 className="sr-only">Kontak</h2>
      {filled(p.seeking) && <p className="ajak__note">{p.seeking}</p>}
      <div className="ajak__cta">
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
      <div className="ajak__base">
        <span>
          ©{new Date().getFullYear()} {p.name}
        </span>
        <span>
          {p.location.city}, {p.location.country}
        </span>
      </div>
    </footer>
  );
}
