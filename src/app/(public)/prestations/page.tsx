import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Flower2, Clock, MapPin, Palette } from "lucide-react"
import { prisma } from "@/lib/prisma"
import PageHeader from "@/components/PageHeader"
import PrestationsCatalog, { type CategoryKey } from "@/components/PrestationsCatalog"

const SITE_URL = "https://fleurs-gourmandes54.fr"

// Titre final avec template "%s | Fleurs Gourmandes 54" = 58 caractères (optimal <= 60 car.)
export const metadata: Metadata = {
  title: "La Carte et Tarifs — Cupcakes Nancy",
  description:
    "Découvrez nos bouquets et écrins de cupcakes floraux faits main à Nancy (54). Formats, tarifs et saveurs : réservez votre date en ligne.",
  alternates: {
    canonical: "/prestations",
  },
  openGraph: {
    title: "La Carte et Tarifs | Fleurs Gourmandes 54",
    description:
      "Bouquets et écrins de cupcakes floraux pochés à la main à Nancy. Consultez les formats, tarifs et saveurs puis réservez votre date.",
    url: `${SITE_URL}/prestations`,
    siteName: "Fleurs Gourmandes 54",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/images/hero-desktop.jpg",
        width: 1024,
        height: 576,
        alt: "La Carte des bouquets et écrins de cupcakes floraux Fleurs Gourmandes 54",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "La Carte et Tarifs | Fleurs Gourmandes 54",
    description:
      "Bouquets et écrins de cupcakes floraux faits main à Nancy (54).",
    images: ["/images/hero-desktop.jpg"],
  },
}

// Rendu à la demande : données temps réel depuis l'admin et build Docker sans base
export const dynamic = "force-dynamic"

function isCoffretProduct(name: string, description: string | null): boolean {
  const text = `${name} ${description || ""}`.toLowerCase()
  return (
    text.includes("écrin") ||
    text.includes("ecrin") ||
    text.includes("box") ||
    text.includes("coffret") ||
    text.includes("boîte") ||
    text.includes("boite")
  )
}

function resolveInitialCategory(raw: string | undefined): CategoryKey {
  if (raw === "bouquets" || raw === "coffrets" || raw === "sur-mesure") {
    return raw
  }
  return "all"
}

export default async function PrestationsPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>
}) {
  const resolvedParams = await searchParams
  const initialCategory = resolveInitialCategory(resolvedParams?.categorie)

  // Parallélisation des requêtes Prisma pour un TTFB optimal
  const [products, flavors, noticeSettings] = await Promise.all([
    prisma.service.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        imageUrl: true,
        badge: true,
      },
    }),
    prisma.flavor.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        name: true,
      },
    }),
    prisma.setting
      .findMany({
        where: { key: { in: ["MIN_NOTICE_HOURS", "min_notice_hours"] } },
      })
      .catch(() => []),
  ])

  const noticeMap = new Map(noticeSettings.map((s) => [s.key, s.value?.trim()]))
  const rawNotice = noticeMap.get("MIN_NOTICE_HOURS") || noticeMap.get("min_notice_hours")
  const parsedNotice = rawNotice ? parseInt(rawNotice, 10) : 48
  const minNoticeHours = !Number.isNaN(parsedNotice) && parsedNotice > 0 ? parsedNotice : 48

  const trustPillars = [
    {
      Icon: Flower2,
      title: "Fait main à Nancy",
      shortLabel: "Fait main (54)",
      detail: "Atelier artisanal (54)",
    },
    {
      Icon: Clock,
      title: `Préavis ${minNoticeHours}h minimum`,
      shortLabel: `Préavis ${minNoticeHours}h`,
      detail: "Poché frais le jour même",
    },
    {
      Icon: MapPin,
      title: "Retrait ou livraison",
      shortLabel: "RDV ou livraison",
      detail: "Sur RDV · livraison sur devis",
    },
    {
      Icon: Palette,
      title: "100 % personnalisable",
      shortLabel: "100 % sur-mesure",
      detail: "Parfums, nuances et message",
    },
  ]

  // Données structurées JSON-LD (BreadcrumbList + ItemList/Product avec tarifs réels)
  const pricedProducts = products.filter((p) => p.price > 0)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_URL}/prestations#breadcrumb`,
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
            name: "La Carte",
            item: `${SITE_URL}/prestations`,
          },
        ],
      },
      ...(pricedProducts.length > 0
        ? [
            {
              "@type": "ItemList",
              "@id": `${SITE_URL}/prestations#catalog`,
              name: "La Carte — Bouquets et écrins de cupcakes floraux Fleurs Gourmandes 54",
              numberOfItems: pricedProducts.length,
              itemListElement: pricedProducts.map((product, index) => {
                const isCoffret = isCoffretProduct(product.name, product.description)
                const fallbackDesc = isCoffret
                  ? "Écrin de cupcakes floraux façonné à la main à Nancy."
                  : "Bouquet de cupcakes floraux façonné à la main à Nancy."

                return {
                  "@type": "ListItem",
                  position: index + 1,
                  item: {
                    "@type": "Product",
                    name: product.name,
                    description: product.description
                      ? `${product.description} — ${fallbackDesc}`
                      : fallbackDesc,
                    image: `${SITE_URL}${product.imageUrl || "/images/bouquet-classique.jpg"}`,
                    brand: {
                      "@type": "Brand",
                      name: "Fleurs Gourmandes 54",
                    },
                    offers: {
                      "@type": "Offer",
                      url: `${SITE_URL}/commander?serviceId=${product.id}`,
                      priceCurrency: "EUR",
                      price: product.price,
                      availability: "https://schema.org/PreOrder",
                    },
                  },
                }
              }),
            },
          ]
        : []),
    ],
  }

  return (
    <div className="flex flex-col bg-[#FDFBF9]">
      {/* Données structurées Schema.org */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ═══════════════════════════════════════════════════════════
          1. EN-TÊTE ÉDITORIAL CENTRÉ (PageHeader partagé)
      ═══════════════════════════════════════════════════════════ */}
      <PageHeader
        breadcrumbs={[
          { label: "Accueil", href: "/" },
          { label: "La Carte" },
        ]}
        eyebrow="Nancy (54) · Fait main"
        title="Nos Créations Gourmandes"
        subtitle="Bouquets et écrins de cupcakes floraux façonnés à la main sur commande — choisissez votre format, personnalisez vos parfums et réservez votre date."
        showBottomBorder={false}
        compactMobile={true}
      />

      {/* ═══════════════════════════════════════════════════════════
          2. BARRE DE RÉASSURANCE (rail 1 ligne mobile / carte éditoriale md+)
      ═══════════════════════════════════════════════════════════ */}
      <section
        aria-label="Engagements Fleurs Gourmandes 54"
        className="w-full bg-[#FDFBF9] pt-0 pb-1 md:pt-1 md:pb-2"
      >
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          {/* Mobile (< md) : rail horizontal scrollable 1 seule ligne */}
          <div
            className="flex md:hidden flex-nowrap items-center gap-2.5 overflow-x-auto py-2 -mx-4 px-4 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {trustPillars.map((pillar) => (
              <div
                key={pillar.shortLabel}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-[#FDF7F6] border border-pink-100/90 px-3 py-1.5 text-[11.5px] font-medium text-stone-700"
              >
                <pillar.Icon
                  className="w-3.5 h-3.5 text-[#B84A6F] shrink-0"
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <span>{pillar.shortLabel}</span>
              </div>
            ))}
          </div>

          {/* Desktop (md+) : carte éditoriale 4 colonnes inchangée */}
          <div className="hidden md:block max-w-6xl mx-auto rounded-2xl bg-[#FDF7F6]/85 border border-pink-100/90 shadow-[0_8px_28px_-18px_rgba(184,74,111,0.18)] px-4 py-4 sm:px-6 sm:py-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-4 lg:gap-0 lg:divide-x lg:divide-pink-200/60">
              {trustPillars.map((pillar) => (
                <div
                  key={pillar.title}
                  className="flex items-center gap-3 lg:justify-center lg:px-5 first:lg:pl-1 last:lg:pr-1"
                >
                  <span className="w-9 h-9 rounded-full bg-white border border-pink-100/90 shadow-2xs flex items-center justify-center shrink-0">
                    <pillar.Icon
                      className="w-4 h-4 text-[#B84A6F]"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="font-serif text-[14px] sm:text-[15px] text-stone-900 leading-tight">
                      {pillar.title}
                    </p>
                    <p className="text-[11.5px] text-[#6B5B5E] font-light leading-snug mt-0.5">
                      {pillar.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          3. CATALOGUE DES PRESTATIONS (2 col mobile / grille desktop inchangée)
      ═══════════════════════════════════════════════════════════ */}
      <section id="collection" className="w-full pt-4 pb-8 sm:pt-8 sm:pb-10 md:pt-11 md:pb-14 bg-[#FDFBF9]">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          <PrestationsCatalog products={products} initialCategory={initialCategory} />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          4. LES SAVEURS — Pilules compactes mobile / cartes couture md+
      ═══════════════════════════════════════════════════════════ */}
      {flavors.length > 0 && (
        <section
          id="saveurs"
          className="w-full py-10 sm:py-16 md:py-24 bg-[#FDF7F6]/80 border-t border-pink-100/80"
        >
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
            <div className="text-center mb-6 sm:mb-12 md:mb-14">
              <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold block mb-2.5 md:mb-4">
                Inclus dans votre composition
              </span>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif text-stone-900 leading-tight">
                Les saveurs à choisir à l&apos;étape suivante
              </h2>
              <div className="w-16 md:w-20 h-px bg-pink-300 mx-auto mt-4 md:mt-6" />
              <p className="text-stone-600 mt-3.5 md:mt-6 max-w-xl mx-auto text-xs sm:text-base font-light leading-relaxed">
                Sélectionnez vos inserts gourmands faits maison lors de la personnalisation de votre bouquet ou de votre écrin.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2 md:grid md:grid-cols-3 md:gap-6 md:items-stretch">
              {flavors.map((flavor, i) => (
                <div
                  key={flavor.id}
                  className="relative inline-flex items-center justify-center rounded-full bg-white px-4 py-2 border border-pink-200/80 shadow-2xs md:flex md:flex-col md:text-center md:h-full md:min-h-[155px] md:overflow-hidden md:rounded-[1.5rem] md:bg-gradient-to-b md:from-white md:via-white md:to-pink-50/30 md:p-8 md:border-pink-100/90 md:shadow-[0_4px_20px_-12px_rgba(28,25,23,0.07)]"
                >
                  {/* Cadre intérieur fin arrondi façon maison (desktop uniquement) */}
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute inset-2.5 rounded-[1.1rem] border border-pink-100/70 pointer-events-none"
                  />

                  <div className="relative z-10 flex flex-col items-center justify-center w-full">
                    <span className="hidden md:block font-serif italic text-pink-600/85 text-sm tracking-wide mb-2.5">
                      N° {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-sm md:text-2xl text-stone-900 leading-snug">
                      {flavor.name}
                    </span>
                    <div className="hidden md:block mt-3.5 h-[2px] w-8 rounded-full bg-pink-200" aria-hidden="true" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════
          5. SECTION FINALE UNIFIÉE — Livre d'Or + Bloc Sur-mesure / XXL
      ═══════════════════════════════════════════════════════════ */}
      <section
        id="sur-mesure"
        className="w-full py-10 sm:py-16 md:py-24 bg-white border-t border-pink-100/70"
      >
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          {/* Extrait authentique du Livre d'Or intégré comme prélude éditorial */}
          <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-12 md:mb-14">
            <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-pink-600/85 block mb-2.5 sm:mb-3">
              Extrait du Livre d&apos;Or
            </span>
            <blockquote className="font-serif italic text-base sm:text-xl md:text-2xl text-stone-800 leading-relaxed">
              &laquo; Un immense merci pour ce magnifique bouquet de cupcakes fleuris réalisé pour notre mariage ! Les invités ont adoré la beauté de la présentation et les parfums. &raquo;
            </blockquote>
            <p className="mt-3 sm:mt-3.5 text-xs uppercase tracking-[0.18em] text-stone-500 font-medium">
              Sophie et Mickaël <span className="text-pink-400 mx-1.5" aria-hidden="true">·</span> Mariage
            </p>
            <div className="w-16 h-px bg-pink-200 mx-auto mt-5 sm:mt-8" aria-hidden="true" />
          </div>

          {/* Écrin papeterie Sur-mesure / Mariages / XXL */}
          <div className="relative overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] bg-gradient-to-br from-[#FDF2F0] via-[#FFF9F8] to-[#FDF2F0] border border-pink-200/70 shadow-[0_24px_60px_-24px_rgba(219,39,119,0.14)] px-5 py-8 sm:px-12 sm:py-12 md:py-16 text-center">
            <div
              aria-hidden="true"
              className="absolute inset-2.5 sm:inset-5 rounded-[1.15rem] sm:rounded-[1.5rem] border border-pink-200/50 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -top-24 left-1/2 -translate-x-1/2 w-[480px] h-[480px] bg-pink-200/25 rounded-full blur-3xl pointer-events-none"
            />

            <div className="relative z-10 max-w-2xl mx-auto">
              <span className="text-pink-600/85 uppercase tracking-[0.3em] sm:tracking-[0.35em] text-[11px] sm:text-xs font-bold block mb-3 sm:mb-4">
                Mariages · Événements · XXL
              </span>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif text-stone-900 mb-4 sm:mb-5 leading-tight">
                Besoin d&apos;une création sur-mesure ou de plus de 50 cupcakes ?
              </h2>

              <div className="w-16 sm:w-20 h-px bg-pink-300 mx-auto mb-4 sm:mb-6" />

              <p className="text-stone-600 font-light text-xs sm:text-base md:text-lg max-w-xl mx-auto mb-6 sm:mb-9 leading-relaxed">
                Mariage, baptême, baby shower ou réception d&apos;entreprise : imaginons ensemble une pièce maîtresse florale sur devis personnalisé, avec option livraison.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link
                  href="/contact?subject=sur_mesure"
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-8 pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <span>Demander un devis sur-mesure</span>
                  <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors duration-300">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </Link>

                <Link
                  href="/a-propos"
                  className="w-full sm:w-auto inline-flex items-center justify-center bg-white/90 hover:bg-white text-stone-800 hover:text-pink-700 border border-pink-200/80 hover:border-pink-300 rounded-full px-7 py-4 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                >
                  Découvrir l&apos;atelier
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
