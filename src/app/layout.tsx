import type { Metadata } from "next";
import { getProfile } from "@/lib/content";
import { anton, interTight, serif, mono } from "./fonts";
import { SiteFooter } from "@/components/site-chrome";
import { FloatingNav } from "@/components/edition/floating-nav";
import "./globals.css";

/* Kelas .js dipasang sebelum halaman digambar. Efek yang menyembunyikan
   sesuatu di awal (kartu dari punggungnya, kata yang redup) hanya
   berlaku kalau kelas ini ada, jadi tanpa JavaScript semua isi tetap
   terbaca. */
const JS_SCRIPT = `document.documentElement.classList.add("js")`;

export function generateMetadata(): Metadata {
  const p = getProfile();
  return {
    title: { default: `${p.name} — ${p.headline}`, template: `%s — ${p.name}` },
    description: p.bio.short,
    openGraph: {
      title: `${p.name} — ${p.headline}`,
      description: p.bio.short,
      type: "profile",
      locale: "id_ID",
    },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const p = getProfile();

  /* JSON-LD schema Person — membantu Google memahami bahwa halaman ini
     tentang seseorang, bukan sekadar dokumen. */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    jobTitle: p.headline,
    email: p.links.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: p.location.city,
      addressCountry: p.location.country,
    },
    alumniOf: { "@type": "EducationalOrganization", name: p.education.institution },
    sameAs: [p.links.linkedin, p.links.github].filter((u) => u && u.startsWith("http")),
  };

  return (
    <html
      lang="id"
      className={`${anton.variable} ${interTight.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: JS_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="sr-only">
          Lompat ke konten utama
        </a>
        <FloatingNav first={p.name.split(" ")[0]} />
        {children}
        <SiteFooter />
        {/* Lapisan animasi kartu. Hidup di layout supaya tidak hilang
            saat pindah halaman — lihat components/edition/flight.ts. */}
        <div id="flight-layer" aria-hidden="true" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
