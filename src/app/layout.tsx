import type { Metadata } from "next";
import { getProfile } from "@/lib/content";
import { getCollection } from "@/lib/edition";
import { vina, inter, mono } from "./fonts";
import { SiteFooter } from "@/components/site-chrome";
import { TopNav } from "@/components/edition/top-nav";
import "./globals.css";

/* Kelas .js dipasang sebelum halaman digambar. Efek yang menyembunyikan
   sesuatu di awal (kartu dari punggungnya, kata yang redup) hanya
   berlaku kalau kelas ini ada, jadi tanpa JavaScript semua isi tetap
   terbaca. */
const JS_SCRIPT = `document.documentElement.classList.add("js")`;

/* Penahan tombol back. Harus terdaftar sebelum pendengar popstate milik
   Next (peramban memanggil pendengar di window sesuai urutan daftar), jadi
   dipasang di sini, bukan di komponen. Halaman kartu mengisi
   window.__kartuKembali (project-shell.tsx); kalau ia mengembalikan true,
   Next ditahan dulu supaya kartu sempat pulang dengan animasinya. */
const BACK_SCRIPT = `addEventListener("popstate",function(e){var f=window.__kartuKembali;if(f&&f(e))e.stopImmediatePropagation()},true)`;

export function generateMetadata(): Metadata {
  const p = getProfile();
  return {
    title: { default: `${p.name} — ${p.headline}`, template: `%s — ${p.name}` },
    description: p.bio.short,
    openGraph: {
      title: `${p.name} — ${p.headline}`,
      description: p.bio.short,
      type: "profile",
      locale: "en_US",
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
      lang="en"
      className={`${vina.variable} ${inter.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: JS_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: BACK_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="sr-only">
          Skip to main content
        </a>
        <TopNav first={p.name.split(" ")[0]} email={p.links.email} cards={getCollection().length - 1} />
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
