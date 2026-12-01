import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ChevronRight } from "lucide-react"

const SITE_URL = "https://fleurs-gourmandes54.fr"

// Titre final avec template "%s | Fleurs Gourmandes 54" = 56 caractères (<= 60 car.)
export const metadata: Metadata = {
  title: "Mon Histoire — Pâtisserie florale",
  description:
    "Découvrez l'histoire de Kamélia, pâtissière diplômée et fondatrice de Fleurs Gourmandes 54 : des bouquets de cupcakes floraux façonnés à la main à Nancy (54).",
  alternates: {
    canonical: "/a-propos",
  },
  openGraph: {
    title: "Mon Histoire — Pâtisserie florale | Fleurs Gourmandes 54",
    description:
      "L'histoire de Kamélia, pâtissière diplômée et fondatrice de Fleurs Gourmandes 54 à Nancy.",
    url: `${SITE_URL}/a-propos`,
    siteName: "Fleurs Gourmandes 54",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/images/hero-mobile.jpg",
        alt: "Création florale artisanale par Kamélia — Fleurs Gourmandes 54",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mon Histoire — Pâtisserie florale | Fleurs Gourmandes 54",
    description:
      "L'histoire de Kamélia, pâtissière diplômée et fondatrice de Fleurs Gourmandes 54 à Nancy.",
    images: ["/images/hero-mobile.jpg"],
  },
}

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${SITE_URL}/a-propos#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Accueil",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Mon Histoire",
        item: `${SITE_URL}/a-propos`,
      },
    ],
  }

  return (
    <div className="flex flex-col bg-[#FDFBF9] selection:bg-pink-200">
      {/* Données structurées BreadcrumbList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ═══════════════════════════════════════════════════════════
          1. EN-TÊTE ÉDITORIAL ÉPURÉ
      ═══════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden w-full bg-gradient-to-b from-[#FDF5F3] via-[#FDFBF9] to-[#FDFBF9] pt-4 pb-8 sm:pt-5 sm:pb-10 md:pt-6 md:pb-12">
        {/* Halo radial rose poudré ultra-subtil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-64 max-w-3xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(236,72,153,0.10)_0%,rgba(253,245,243,0.04)_55%,transparent_75%)] blur-2xl"
        />

        <div className="container relative z-10 mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          {/* Fil d'Ariane conforme WAI-ARIA */}
          <nav aria-label="Fil d'Ariane">
            <ol className="flex items-center gap-1.5 text-xs text-stone-500">
              <li>
                <Link href="/" className="hover:text-pink-600 transition-colors">
                  Accueil
                </Link>
              </li>
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="w-3.5 h-3.5 text-pink-300/90" />
              </li>
              <li>
                <span className="text-stone-800 font-medium" aria-current="page">
                  Mon Histoire
                </span>
              </li>
            </ol>
          </nav>

          {/* Titre centré + chapeau d'introduction */}
          <div className="mt-5 sm:mt-6 max-w-2xl mx-auto text-center">
            <div className="inline-flex items-center justify-center gap-3 mb-3">
              <span aria-hidden="true" className="w-5 sm:w-7 h-px bg-pink-200/90" />
              <span className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#B84A6F]">
                Mon Histoire
              </span>
              <span aria-hidden="true" className="w-5 sm:w-7 h-px bg-pink-200/90" />
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl md:text-[3.25rem] tracking-tight text-stone-900 leading-[1.12]">
              Derrière chaque pétale
              <span className="block italic text-[#B84A6F] mt-1">Une passion</span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#6B5B5E] font-light leading-relaxed max-w-xl mx-auto">
              Laissez-moi vous raconter comment l&apos;amour de l&apos;art et la passion de la pâtisserie se sont rencontrés pour donner naissance à ce projet floral unique.
            </p>

            <div
              aria-hidden="true"
              className="w-16 h-px bg-gradient-to-r from-transparent via-pink-300/80 to-transparent mx-auto mt-7"
            />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          2. CORPS DE L'HISTOIRE — MISE EN PAGE MAGAZINE 2 COLONNES
      ═══════════════════════════════════════════════════════════ */}
      <article className="w-full pb-16 sm:pb-20 md:pb-24">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* Colonne gauche : Visuel en arche sticky */}
            <figure className="lg:col-span-5 lg:sticky lg:top-28">
              <div className="relative max-w-sm sm:max-w-md lg:max-w-none mx-auto">
                <div className="relative p-2.5 bg-white rounded-t-full rounded-b-3xl shadow-[0_20px_50px_-20px_rgba(190,24,93,0.15)] border border-pink-100/80">
                  <div className="relative aspect-[4/5] w-full rounded-t-full rounded-b-[1.25rem] overflow-hidden bg-[#FDF7F6] ring-1 ring-pink-100/70">
                    <Image
                      src="/images/hero-mobile.jpg"
                      alt="Création florale artisanale par Kamélia — Fleurs Gourmandes 54"
                      fill
                      priority
                      sizes="(max-width: 1024px) 90vw, 420px"
                      className="object-cover"
                    />
                  </div>
                </div>

                {/* Badge signature */}
                <div className="absolute -bottom-4 right-3 sm:right-4 bg-white/95 backdrop-blur-sm px-5 py-2.5 rounded-full shadow-[0_12px_30px_-10px_rgba(190,24,93,0.18)] border border-pink-100/90">
                  <span className="font-serif italic text-lg sm:text-xl text-[#B84A6F]">
                    Kamélia, 25 ans
                  </span>
                </div>
              </div>

              <figcaption className="text-xs text-stone-500 text-center mt-7 font-light">
                Création florale artisanale par Kamélia — Fleurs Gourmandes 54
              </figcaption>
            </figure>

            {/* Colonne droite : Récit aéré et rythmé */}
            <div className="lg:col-span-7 lg:pt-2">
              <h2 className="font-serif text-2xl sm:text-3xl leading-snug text-stone-900 mb-6">
                Une passionnée au service de vos plus beaux événements.
              </h2>

              <div className="text-[15.5px] sm:text-base leading-[1.85] text-[#4A3F42] font-light space-y-5">
                <p>
                  Je suis Kamélia, pâtissière diplômée et fondatrice de Fleurs Gourmandes. Depuis mon enfance, la création occupe une place essentielle dans ma vie. Le dessin, la peinture, les couleurs et les matières ont toujours nourri mon imagination, jusqu&apos;à me conduire vers des études en design d&apos;espace.
                </p>

                <p>
                  Puis, la pâtisserie est entrée dans mon univers. D&apos;abord à travers des créations destinées à mes proches, puis dans le monde du cake design, où j&apos;ai pu exprimer ma créativité à travers des réalisations sur mesure. Animée par l&apos;envie d&apos;en faire mon métier, j&apos;ai obtenu mon CAP Pâtissier et enrichi mon savoir-faire durant trois années d&apos;expérience au sein de différentes pâtisseries.
                </p>

                <h3 className="pt-3 flex items-center gap-3 font-serif text-xl sm:text-[1.35rem] font-normal text-stone-900 leading-snug">
                  <span aria-hidden="true" className="w-6 h-px bg-pink-300 flex-shrink-0" />
                  <span>Quand l&apos;art rencontre la gourmandise</span>
                </h3>

                <p>
                  De l&apos;envie de réunir mes deux passions est née Fleurs Gourmandes. Je me suis alors formée et spécialisée dans la pâtisserie florale, un univers où chaque pétale devient une expression de ma créativité.
                </p>

                <p>
                  Aujourd&apos;hui, j&apos;imagine et confectionne des compositions florales entièrement gourmandes, où chaque fleur est minutieusement pochée à la main. Les couleurs, les textures et les harmonies sont pensées avec soin pour donner naissance à des créations singulières et raffinées.
                </p>
              </div>

              {/* Citation de signature */}
              <blockquote className="mt-8 pl-5 border-l-2 border-pink-300/80 italic font-serif text-lg text-stone-800 leading-relaxed">
                &laquo; À travers Fleurs Gourmandes, mon ambition est de vous offrir bien plus qu&apos;une pâtisserie : une émotion, une surprise, un souvenir à partager. Bienvenue dans mon univers, où les fleurs se contemplent autant qu&apos;elles se dégustent. &raquo;
              </blockquote>

              {/* Sortie naturelle discrète vers La Carte */}
              <div className="mt-8">
                <Link
                  href="/prestations"
                  className="group inline-flex items-center gap-3 bg-white hover:bg-pink-600 text-stone-800 hover:text-white border border-pink-200/90 hover:border-pink-600 rounded-full pl-6 pr-2.5 py-2.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.15em] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                >
                  <span>Découvrir la carte</span>
                  <span className="w-8 h-8 rounded-full bg-pink-50 group-hover:bg-white/20 text-pink-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <ArrowRight
                      className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
