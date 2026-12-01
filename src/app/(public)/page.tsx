import type { Metadata } from "next"
import Link from "next/link"
import Image, { getImageProps } from "next/image"
import { ArrowRight, Sparkles, Calendar, Flower2, Clock, MapPin, Palette } from "lucide-react"
import TestimonialSlider from "@/components/TestimonialSlider"
import FaqAccordion from "@/components/FaqAccordion"
import MobileStickyCta from "@/components/MobileStickyCta"
import ServiceImage from "@/components/ServiceImage"
import { FAQ_ITEMS } from "@/lib/faq"
import { prisma } from "@/lib/prisma"

// Rendu à la demande : la base n'est pas accessible pendant le build Docker
export const dynamic = "force-dynamic"

const SITE_URL = "https://fleurs-gourmandes54.fr"

export const metadata: Metadata = {
  title: "Fleurs Gourmandes 54 — Bouquets de Cupcakes Floraux à Nancy",
  description:
    "Bouquets de cupcakes floraux faits main à Nancy (54). Pâtisserie florale 100 % personnalisable pour mariages, anniversaires et cadeaux. Commande 48h à l'avance.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Fleurs Gourmandes 54 — Bouquets de Cupcakes Floraux à Nancy (54)",
    description:
      "Des bouquets de cupcakes pochés à la main pétale après pétale à Nancy. L'illusion parfaite des fleurs, la gourmandise en plus.",
    url: SITE_URL,
    siteName: "Fleurs Gourmandes 54",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/images/hero-desktop.jpg",
        width: 1024,
        height: 576,
        alt: "Bouquet de cupcakes floraux artisanaux Fleurs Gourmandes 54",
      },
    ],
  },
}

const TRUST_PILLARS = [
  {
    Icon: Flower2,
    shortLabel: "Fait main (54)",
    eyebrow: "Savoir-faire",
    title: "Fait main à Nancy (54)",
    subtitle: "Pochage floral pétale après pétale",
  },
  {
    Icon: Clock,
    shortLabel: "Commande 48h",
    eyebrow: "Fraîcheur",
    title: "Commande 48h à l'avance",
    subtitle: "Cuit et poché frais le jour même",
  },
  {
    Icon: MapPin,
    shortLabel: "RDV ou livraison",
    eyebrow: "Retrait et Livraison",
    title: "Sur rendez-vous",
    subtitle: "Grand Nancy · livraison sur devis",
  },
  {
    Icon: Palette,
    shortLabel: "100 % sur-mesure",
    eyebrow: "Sur-mesure",
    title: "100 % personnalisable",
    subtitle: "Parfums, nuances florales et message",
  },
]

const OCCASIONS = [
  {
    title: "Mariages",
    desc: "Une touche florale et gourmande pour célébrer votre union.",
    href: "/contact",
    cta: "Demander un devis",
  },
  {
    title: "Anniversaires",
    desc: "Une jolie façon de souffler ses bougies autrement.",
    href: "/prestations",
    cta: "Voir la collection",
  },
  {
    title: "Fête des Mères",
    desc: "Toute la tendresse d'un bouquet pour lui dire combien elle compte.",
    href: "/prestations",
    cta: "Voir la collection",
  },
  {
    title: "Événements professionnels",
    desc: "Une attention raffinée pour remercier ou célébrer vos collaborateurs.",
    href: "/contact",
    cta: "Demander un devis",
  },
  {
    title: "Saint-Valentin",
    desc: "Une déclaration d'amour à savourer à deux.",
    href: "/prestations",
    cta: "Voir la collection",
  },
  {
    title: "Fêtes de fin d'année",
    desc: "Une note de gourmandise au cœur de vos moments de partage.",
    href: "/prestations",
    cta: "Voir la collection",
  },
  {
    title: "Baby Shower",
    desc: "Un bouquet tout en douceur pour célébrer une nouvelle vie.",
    href: "/prestations",
    cta: "Voir la collection",
  },
  {
    title: "Juste pour le plaisir",
    desc: "Parce que les plus belles attentions n'ont pas toujours besoin d'une occasion.",
    href: "/prestations",
    cta: "Voir la collection",
  },
]

export default async function Home() {
  // Requêtes Prisma parallélisées pour minimiser le TTFB
  const [flavors, topServices, addressSetting] = await Promise.all([
    prisma.flavor.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
    }),
    prisma.service.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      take: 3,
    }),
    prisma.setting
      .findUnique({ where: { key: "business_address" } })
      .catch(() => null),
  ])

  const minPrice =
    topServices.length > 0
      ? Math.min(...topServices.map((service) => service.price))
      : null

  // Art direction Next.js : une seule image Hero téléchargée selon le viewport (LCP optimisé)
  const heroAlt =
    "Bouquet de cupcakes floraux faits main par Fleurs Gourmandes 54 à Nancy"
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    alt: heroAlt,
    width: 1024,
    height: 576,
    quality: 85,
    sizes: "100vw",
    src: "/images/hero-desktop.jpg",
  })
  const {
    props: { srcSet: mobileSrcSet, ...mobileImgProps },
  } = getImageProps({
    alt: heroAlt,
    width: 743,
    height: 1024,
    quality: 85,
    sizes: "100vw",
    src: "/images/hero-mobile.jpg",
  })

  // Données structurées JSON-LD (WebSite, Bakery/LocalBusiness, ItemList/Product, FAQPage)
  const configuredAddress = addressSetting?.value?.trim()
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Fleurs Gourmandes 54",
        inLanguage: "fr-FR",
        description:
          "Bouquets de cupcakes floraux faits main à Nancy (Meurthe-et-Moselle).",
      },
      {
        "@type": "Bakery",
        "@id": `${SITE_URL}/#bakery`,
        name: "Fleurs Gourmandes 54",
        url: SITE_URL,
        image: `${SITE_URL}/images/hero-desktop.jpg`,
        logo: `${SITE_URL}/images/logo.png`,
        email: "contact@fleurs-gourmandes54.fr",
        priceRange: "€€",
        servesCuisine: "Pâtisserie florale artisanale, bouquets de cupcakes",
        address: {
          "@type": "PostalAddress",
          ...(configuredAddress ? { streetAddress: configuredAddress } : {}),
          addressLocality: "Nancy",
          postalCode: "54000",
          addressRegion: "Grand Est",
          addressCountry: "FR",
        },
        areaServed: [
          { "@type": "City", name: "Nancy" },
          { "@type": "AdministrativeArea", name: "Meurthe-et-Moselle" },
        ],
        sameAs: ["https://www.instagram.com/fleurs_gourmandes54/"],
      },
      ...(topServices.length > 0
        ? [
            {
              "@type": "ItemList",
              "@id": `${SITE_URL}/#collection`,
              name: "Collection de bouquets de cupcakes floraux",
              itemListElement: topServices.map((product, index) => ({
                "@type": "ListItem",
                position: index + 1,
                item: {
                  "@type": "Product",
                  name: product.name,
                  description:
                    product.description ||
                    "Bouquet de cupcakes floraux façonné à la main à Nancy.",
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
              })),
            },
          ]
        : []),
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Données structurées Schema.org */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ═══════════════════════════════════════════════════════════
          1. HERO — Éditorial Atelier Clair (mobile) / Plein écran (desktop)
      ═══════════════════════════════════════════════════════════ */}
      <section
        id="hero-section"
        className="relative w-full min-h-[calc(100svh-73px)] flex flex-col bg-[#FDFBF9] md:min-h-[88vh] md:flex-row md:items-center md:justify-start md:bg-[#FCEAE6] overflow-hidden"
      >
        {/* Visuel via <picture> + getImageProps : une seule image chargée par viewport */}
        <div className="relative w-full flex-1 min-h-[46svh] overflow-hidden md:flex-none md:absolute md:inset-0 md:h-full md:min-h-0">
          <picture className="block absolute inset-0 w-full h-full">
            <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="100vw" />
            <source media="(max-width: 767px)" srcSet={mobileSrcSet} sizes="100vw" />
            <img
              {...mobileImgProps}
              alt={heroAlt}
              fetchPriority="high"
              loading="eager"
              decoding="sync"
              className="w-full h-full object-cover object-[center_30%] md:object-right"
            />
          </picture>
          {/* Transition ultra-douce tout en bas sur mobile (zéro voile sombre sur l'image) */}
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#FDFBF9]/50 to-transparent"
          />
          {/* Léger fondu poudré à gauche sur PC */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#FCEAE6]/95 via-[#FCEAE6]/75 via-45% to-transparent"
          />
        </div>

        {/* Panneau éditorial clair ancré en bas sur mobile / contenu gauche sur desktop */}
        <div className="relative z-10 shrink-0 -mt-7 rounded-t-[2rem] bg-[#FDFBF9] px-5 pt-6 pb-8 shadow-[0_-12px_32px_-16px_rgba(24,16,20,0.12)] md:mt-0 md:shrink md:rounded-none md:bg-transparent md:shadow-none md:container md:px-10 lg:px-16 md:max-w-7xl md:mx-auto md:py-16">
          <div className="flex flex-col items-center text-center md:items-start md:text-left md:max-w-[56%] lg:max-w-[52%]">
            {/* Eyebrow éditorial sobre sur mobile */}
            <div className="md:hidden inline-flex items-center justify-center gap-2.5">
              <span aria-hidden="true" className="w-5 h-px bg-pink-200/90" />
              <span className="text-[11px] uppercase tracking-[0.16em] text-pink-600/90 font-medium">
                Pâtisserie florale · Nancy
              </span>
              <span aria-hidden="true" className="w-5 h-px bg-pink-200/90" />
            </div>

            {/* Badge localisation sur desktop */}
            <span className="hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/85 backdrop-blur-md rounded-full text-pink-700 font-medium text-sm mb-5 border border-pink-200/80 shadow-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nancy et Meurthe-et-Moselle</span>
            </span>

            {/* H1 unique sémantique : accroche poétique + sous-ligne claire */}
            <h1 className="mt-2.5 mb-0 md:mt-0 md:mb-5">
              <span className="block text-balance text-[1.85rem] md:text-5xl lg:text-6xl xl:text-[4.25rem] font-semibold md:font-bold text-stone-900 font-serif leading-[1.15] md:leading-[1.08] tracking-tight">
                Et si les fleurs se dégustaient&nbsp;?
              </span>
              <span className="block mt-2 md:mt-2.5 font-sans text-[14.5px] md:text-lg font-normal md:font-medium leading-relaxed text-[#6B5B5E] md:text-pink-700 md:tracking-wide max-w-[32ch] md:max-w-none mx-auto md:mx-0">
                Bouquets de cupcakes floraux façonnés à la main à Nancy.
              </span>
            </h1>

            {/* Bloc texte éditorial détaillé (desktop uniquement pour garder le Hero mobile aéré) */}
            <div className="hidden md:block max-w-xl mb-6 bg-white/75 backdrop-blur-md border border-pink-200/60 rounded-2xl px-6 py-5 space-y-2 shadow-xs">
              <p className="font-serif italic text-lg text-pink-700 tracking-wide">
                L&apos;élégance de l&apos;art floral rencontre la douceur de la pâtisserie.
              </p>
              <p className="text-[15px] text-stone-700 font-normal leading-relaxed">
                Je façonne à la main de délicats bouquets de cupcakes, où chaque fleur prend vie pétale après pétale, avec passion et délicatesse.
              </p>
              <p className="text-[15px] text-stone-600 font-normal leading-relaxed">
                Pensées comme de véritables compositions florales gourmandes, mes créations allient raffinement, créativité et gourmandise pour émerveiller les regards autant que les papilles.
              </p>
            </div>

            <div className="hidden md:block mb-7 max-w-xl border-l-2 border-pink-400/80 pl-4">
              <p className="font-serif italic text-base lg:text-lg text-pink-700 leading-snug tracking-wide">
                Des fleurs à offrir, des émotions à partager, des souvenirs à savourer.
              </p>
            </div>

            {/* Hiérarchie CTA : pilule primaire + lien éditorial discret sur mobile / double CTA desktop */}
            <div className="mt-5 md:mt-0 flex flex-col md:flex-row items-center gap-3 md:gap-4 w-full md:w-auto">
              <Link
                href="/prestations"
                className="group w-full max-w-[320px] md:w-auto md:max-w-none inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-3 text-xs md:text-[13px] font-semibold uppercase tracking-[0.15em] shadow-lg md:shadow-xl shadow-pink-600/25 hover:shadow-pink-600/35 hover:-translate-y-0.5 transition-all duration-300"
              >
                <span>Composez votre bouquet</span>
                <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href="/a-propos"
                className="text-xs uppercase tracking-[0.14em] font-medium text-stone-700 hover:text-pink-600 underline underline-offset-4 decoration-pink-300 py-1.5 md:no-underline md:w-auto md:inline-flex md:items-center md:justify-center md:px-6 md:py-3.5 md:rounded-full md:text-[13px] md:hover:text-pink-700 md:border md:border-pink-200/80 md:bg-white/65 md:hover:bg-white md:backdrop-blur-sm transition-all duration-300"
              >
                Découvrir l&apos;atelier
              </Link>
            </div>

            {minPrice && (
              <>
                <p className="md:hidden mt-4 text-xs text-[#7A6B6E] font-normal whitespace-nowrap">
                  Dès <strong className="font-semibold text-stone-800">{minPrice} €</strong> · Sur-mesure · Devis sous 24 à 48h
                </p>
                <p className="hidden md:block mt-4 text-xs text-stone-500 font-light tracking-wide">
                  Bouquets sur-mesure dès <strong className="font-semibold text-stone-800">{minPrice} €</strong> · Devis personnalisé sous 24 à 48h
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          2. BARRE DE RÉASSURANCE — Rail 1 ligne mobile / 4 piliers desktop
      ═══════════════════════════════════════════════════════════ */}
      <section
        aria-label="Engagements Fleurs Gourmandes 54"
        className="w-full bg-[#FDF7F6] border-y border-pink-200/60 py-2.5 md:py-10 overflow-x-clip"
      >
        <div className="container mx-auto px-4 max-w-7xl">
          {/* Mobile (< md) : rail horizontal scrollable en 1 ligne */}
          <div
            className="flex md:hidden flex-nowrap items-center gap-2.5 overflow-x-auto -mx-4 px-4 py-0.5 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {TRUST_PILLARS.map((pillar) => (
              <div
                key={pillar.shortLabel}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-pink-100/90 px-3 py-1.5 text-[11.5px] font-medium text-stone-700 shadow-2xs"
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

          {/* Desktop (md+) : 4 piliers éditoriaux inchangés */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-y-7 lg:gap-y-0 lg:divide-x lg:divide-pink-200/70">
            {TRUST_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="flex flex-col items-center text-center px-3 sm:px-6"
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-pink-600/80 mb-2">
                  {pillar.eyebrow}
                </span>
                <p className="font-serif text-base sm:text-lg text-stone-900 leading-snug">
                  {pillar.title}
                </p>
                <p className="text-xs text-stone-500 font-light mt-1 leading-relaxed">
                  {pillar.subtitle}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          3. LA COLLECTION — Carrousel snap mobile / grille 3 col desktop
      ═══════════════════════════════════════════════════════════ */}
      <section id="collection" className="w-full py-10 sm:py-14 md:py-28 bg-[#FDFBF9] overflow-x-clip">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-6 sm:mb-10 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold">
              La collection
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-2.5 md:mt-5 leading-tight">
              Des bouquets à votre image
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
            <p className="text-stone-600 mt-3.5 md:mt-6 max-w-xl mx-auto text-sm md:text-base font-light leading-relaxed">
              Choisissez votre format, vos saveurs et vos nuances florales. Chaque création est façonnée sur commande.
            </p>
          </div>

          <div
            className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-2 [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:gap-7 lg:gap-9 md:mx-0 md:px-0 md:pb-0 md:overflow-visible"
            style={{ scrollbarWidth: "none" }}
          >
            {topServices.map((product) => (
              <Link
                href={`/commander?serviceId=${product.id}`}
                key={product.id}
                aria-label={`Commander ${product.name} — ${product.price} €`}
                className="group relative flex flex-col h-full w-[78vw] max-w-[300px] shrink-0 snap-center md:w-auto md:max-w-none overflow-hidden rounded-[1.5rem] md:rounded-[1.75rem] bg-gradient-to-b from-white via-white to-pink-50/25 border border-pink-100/80 shadow-[0_6px_28px_-14px_rgba(28,25,23,0.08)] hover:border-pink-200 md:hover:-translate-y-2 hover:shadow-[0_24px_50px_-16px_rgba(219,39,119,0.16)] transition-all duration-500"
              >
                {/* Visuel bord à bord */}
                <div className="relative aspect-square md:aspect-[4/5] w-full overflow-hidden bg-[#FDF7F6]">
                  <ServiceImage
                    src={product.imageUrl}
                    alt={`${product.name} — Bouquet de cupcakes floraux Fleurs Gourmandes 54`}
                    sizes="(max-width: 768px) 78vw, 33vw"
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  {product.badge && (
                    <div className="absolute top-3 left-3 md:top-4 md:left-4 bg-white/95 backdrop-blur-md px-3 py-1 md:px-3.5 md:py-1.5 rounded-full text-[9.5px] md:text-[10px] uppercase tracking-[0.16em] md:tracking-[0.18em] font-semibold text-pink-700 shadow-sm border border-pink-100">
                      {product.badge}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </div>

                {/* Contenu éditorial */}
                <div className="flex flex-col flex-1 p-3.5 md:p-6 lg:p-7 text-left">
                  <div className="flex items-baseline justify-between gap-3 md:gap-4 mb-1.5 md:mb-2">
                    <h3 className="font-serif text-lg md:text-2xl text-stone-900 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                      {product.name}
                    </h3>
                    <span className="font-serif text-lg md:text-2xl text-pink-600 font-medium whitespace-nowrap">
                      {product.price} €
                    </span>
                  </div>

                  <p className="text-stone-500 font-light text-xs md:text-sm leading-relaxed mb-3.5 md:mb-6 flex-1 line-clamp-2 md:line-clamp-none">
                    {product.description}
                  </p>

                  <div className="pt-3 md:pt-4 border-t border-pink-100/70 flex items-center justify-between">
                    <span className="text-[10.5px] md:text-[11px] font-semibold uppercase tracking-[0.18em] md:tracking-[0.2em] text-stone-700 group-hover:text-pink-600 transition-colors duration-300">
                      Composer ce bouquet
                    </span>
                    <span className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-pink-50 border border-pink-100 text-pink-600 group-hover:bg-pink-600 group-hover:border-pink-600 group-hover:text-white flex items-center justify-center transition-all duration-300">
                      <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Discret indicateur de swipe sur mobile */}
          {topServices.length > 1 && (
            <div className="md:hidden flex items-center justify-center gap-1.5 mt-3 text-[11px] text-[#7A6B6E] font-light">
              <span>Glissez pour voir les créations</span>
              <ArrowRight className="w-3 h-3 text-pink-500" aria-hidden="true" />
            </div>
          )}

          <div className="text-center mt-6 md:mt-14">
            <Link
              href="/prestations"
              className="group inline-flex items-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 md:pl-8 md:pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
            >
              <span>Voir toute la collection</span>
              <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors duration-300">
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          4. MON SAVOIR-FAIRE — Timeline compacte mobile / 4 cartes desktop
      ═══════════════════════════════════════════════════════════ */}
      <section
        id="savoir-faire"
        className="w-full py-10 sm:py-14 md:py-28 bg-white border-t border-pink-100/60 relative"
      >
        <div className="container mx-auto px-4 max-w-7xl relative z-10">
          <div className="text-center mb-7 sm:mb-10 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold">
              Mon savoir-faire
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-2.5 md:mt-5 leading-tight">
              La Naissance d&apos;un bouquet
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
            <p className="text-stone-600 mt-3.5 md:mt-6 max-w-2xl mx-auto text-sm md:text-base font-light leading-relaxed">
              Pour célébrer un instant précieux, témoigner votre affection ou simplement faire plaisir, chaque bouquet est une invitation à vivre une expérience aussi belle que savoureuse.
            </p>
          </div>

          <div className="relative flex flex-col gap-5 pl-10 md:pl-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 lg:gap-7">
            {/* Filet vertical de timeline sur mobile uniquement */}
            <div
              aria-hidden="true"
              className="md:hidden absolute left-[13px] top-3 bottom-3 w-px bg-gradient-to-b from-pink-200 via-pink-200/80 to-pink-100"
            />
            {[
              {
                num: "01",
                title: "Le Moelleux du Cupcake",
                desc: "Tout commence par une base moelleuse, délicatement parfumée à la vanille. Un cupcake simple et gourmand pensé pour s'accorder harmonieusement avec la crème qui vient la sublimer.",
              },
              {
                num: "02",
                title: "La Gourmandise du Cœur",
                desc: "Au centre du cupcake se dévoile un insert gourmand, entièrement fait maison. Décliné en différentes saveurs selon vos envies, il apporte une touche de gourmandise supplémentaire et se révèle délicatement à chaque bouchée.",
              },
              {
                num: "03",
                title: "La Finesse du Pochage",
                desc: "Pétale après pétale, les fleurs prennent vie grâce à une crème au beurre à la texture soyeuse. Entièrement façonnées à la poche à douille, elles se parent des nuances de votre choix et de reliefs subtils, jusqu'à créer l'illusion de véritables fleurs.",
              },
              {
                num: "04",
                title: "L'Harmonie Florale",
                desc: "Les fleurs se rencontrent et s'entremêlent pour donner naissance à un bouquet unique. Les formes et les volumes s'équilibrent avec délicatesse, tandis qu'un joli papier fleuriste et un ruban apportent la touche finale à cette composition gourmande.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="group relative flex flex-col md:h-full md:overflow-hidden md:rounded-[1.75rem] md:bg-gradient-to-b md:from-white md:via-white md:to-pink-50/30 md:p-7 xl:p-8 md:border md:border-pink-100/80 md:shadow-[0_4px_24px_-12px_rgba(28,25,23,0.08)] md:hover:border-pink-200 md:hover:-translate-y-1.5 md:hover:shadow-[0_24px_48px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 text-left"
              >
                {/* Pastille numérotée timeline (mobile uniquement) */}
                <span
                  aria-hidden="true"
                  className="md:hidden absolute -left-10 top-0.5 w-7 h-7 rounded-full bg-[#FDF2F5] border border-pink-200/90 text-pink-700 font-serif text-xs font-semibold flex items-center justify-center shadow-2xs"
                >
                  {step.num}
                </span>

                <div className="hidden md:flex relative z-10 items-baseline justify-between mb-4">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-pink-600/80">
                    Étape {step.num}
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-serif italic text-5xl leading-none text-pink-100/80 group-hover:text-pink-200/90 transition-colors duration-500 select-none pointer-events-none"
                  >
                    {step.num}
                  </span>
                </div>

                <div className="relative z-10 flex flex-col flex-1">
                  <h3 className="text-base md:text-xl font-serif text-stone-900 mb-1 md:mb-3.5 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                    {step.title}
                  </h3>
                  <p className="text-xs md:text-sm text-stone-600 leading-relaxed font-light flex-1 line-clamp-2 md:line-clamp-none">
                    {step.desc}
                  </p>
                  <div className="hidden md:block mt-6 pt-1">
                    <div className="h-[2px] w-10 rounded-full bg-pink-200 group-hover:w-full group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-300 transition-all duration-500" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bandeau CTA Éditorial — L'effet de surprise */}
          <div className="mt-9 md:mt-20 relative overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-[#FDF2F0] border border-pink-200/70 shadow-[0_20px_60px_-24px_rgba(219,39,119,0.16)]">
            <div className="hidden md:block absolute inset-y-0 right-0 w-[42%] pointer-events-none">
              <Image
                src="/images/bouquet-champetre.jpg"
                alt=""
                aria-hidden="true"
                fill
                sizes="42vw"
                className="object-cover object-center opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#FDF2F0] via-[#FDF2F0]/75 to-transparent" />
            </div>

            <div
              aria-hidden="true"
              className="absolute inset-2.5 md:inset-3 rounded-[1.15rem] md:rounded-[1.5rem] border border-pink-200/50 pointer-events-none z-10"
            />

            <div className="relative z-20 flex flex-col md:flex-row items-center justify-between gap-5 md:gap-8 p-6 sm:p-8 md:px-16 md:py-14 text-center md:text-left">
              <div className="max-w-2xl">
                <span className="inline-block text-[10.5px] md:text-[11px] font-semibold uppercase tracking-[0.24em] md:tracking-[0.28em] text-pink-600 mb-2 md:mb-3">
                  L&apos;Effet de Surprise
                </span>
                <h3 className="text-2xl md:text-4xl font-serif italic text-stone-900 mb-2 md:mb-3.5 leading-tight">
                  &laquo; On dirait de vraies fleurs ! &raquo;
                </h3>
                <p className="text-stone-600 text-xs sm:text-sm md:text-lg font-light leading-relaxed">
                  L&apos;étonnement au premier regard, les sourires lorsque le secret se dévoile… C&apos;est aussi ce qui rend ces bouquets si particuliers.
                </p>
              </div>
              <div className="flex-shrink-0 w-full sm:w-auto">
                <Link
                  href="/prestations"
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 md:pl-8 md:pr-3 py-2.5 md:py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.15em] md:tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <span>Offrir un bouquet</span>
                  <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors duration-300">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          5. LES SAVEURS — Pilules compactes mobile / cartes couture desktop
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-10 sm:py-14 md:py-28 bg-[#FDF7F6]/70 border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-6 sm:mb-10 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold">
              Les Saveurs
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-2.5 md:mt-5 leading-tight">
              Une palette de gourmandise
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
            <p className="text-stone-600 mt-3.5 md:mt-6 max-w-xl mx-auto text-sm md:text-base font-light leading-relaxed">
              Entre préparations maison et saveurs incontournables, laissez-vous tenter par les différents inserts et composez votre bouquet selon vos envies.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 md:grid md:grid-cols-3 md:gap-6 md:mt-10">
            {flavors.length > 0 ? (
              flavors.map((flavor, i) => (
                <Link
                  key={flavor.id}
                  href="/prestations"
                  aria-label={`Choisir la saveur ${flavor.name} dans notre collection`}
                  className="group relative inline-flex items-center justify-center rounded-full bg-white px-4 py-2 border border-pink-200/80 shadow-2xs hover:border-pink-300 md:flex md:flex-col md:text-center md:overflow-hidden md:rounded-[1.5rem] md:bg-gradient-to-b md:from-white md:via-white md:to-pink-50/30 md:p-7 lg:p-9 md:min-h-[155px] md:border-pink-100/80 md:shadow-[0_4px_20px_-12px_rgba(28,25,23,0.07)] md:hover:border-pink-200 md:hover:-translate-y-1.5 md:hover:shadow-[0_20px_44px_-16px_rgba(219,39,119,0.14)] transition-all duration-500"
                >
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute inset-2.5 rounded-[1.1rem] border border-pink-100/60 group-hover:border-pink-200/90 transition-colors duration-500 pointer-events-none"
                  />

                  <div className="relative z-10 flex flex-col items-center justify-center w-full">
                    <span className="hidden md:block font-serif italic text-pink-500/80 group-hover:text-pink-600 text-sm tracking-wide mb-2 transition-colors duration-300">
                      N° {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="font-serif text-sm md:text-2xl text-stone-900 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                      {flavor.name}
                    </h3>
                    <div className="hidden md:block mt-3.5 h-[2px] w-7 rounded-full bg-pink-200 group-hover:w-14 group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-300 transition-all duration-500" />
                    <span className="hidden md:inline-flex mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 items-center gap-1">
                      Commander <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-8 md:py-10">
                <p className="text-stone-500 italic">Bientôt de nouveaux parfums...</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          6. LIVRE D'OR — Preuve sociale remontée avant la décision
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-10 sm:py-14 md:py-28 bg-white border-t border-pink-100/60 overflow-hidden">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-6 sm:mb-10 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold block mb-2.5 md:mb-4">
              Livre d&apos;Or
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-1 md:mt-4 leading-tight">
              Fleurs Gourmandes à travers vos mots.
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
            <p className="text-stone-600 mt-3.5 md:mt-6 max-w-xl mx-auto text-sm md:text-base font-light leading-relaxed">
              Retours de nos clients sur leurs bouquets et moments partagés autour de Nancy et en Meurthe-et-Moselle.
            </p>
          </div>

          <div className="w-full relative">
            <div className="hidden lg:block absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
            <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

            <TestimonialSlider />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          7. LES OCCASIONS — Grille compacte 2 col mobile / 4 col desktop
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-10 sm:py-14 md:py-28 bg-[#FDF7F6]/70 border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-6 sm:mb-10 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold">
              Les occasions
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-2.5 md:mt-5 leading-tight">
              Pour les petits et grands moments
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
            <p className="text-stone-600 mt-3.5 md:mt-6 max-w-2xl mx-auto text-sm md:text-base font-light leading-relaxed">
              Bien plus qu&apos;un bouquet, une attention qui touche le cœur et ravit les papilles.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-4 md:gap-6">
            {OCCASIONS.map((occ, i) => (
              <Link
                key={occ.title}
                href={occ.href}
                className="group relative flex flex-col h-full overflow-hidden rounded-2xl md:rounded-[1.5rem] bg-gradient-to-b from-white via-white to-pink-50/30 p-3.5 md:p-6 lg:p-7 border border-pink-100/80 shadow-[0_4px_20px_-12px_rgba(28,25,23,0.07)] hover:border-pink-200 md:hover:-translate-y-1.5 hover:shadow-[0_20px_44px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 text-left"
              >
                <div className="hidden md:flex items-baseline justify-between mb-3">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-pink-600/75">
                    Occasion
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-serif italic text-3xl leading-none text-pink-100/90 group-hover:text-pink-200 transition-colors duration-500 select-none"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="font-serif text-[15px] md:text-xl text-stone-900 mb-1 md:mb-2.5 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                  {occ.title}
                </h3>

                <p className="text-stone-600 text-xs md:text-sm font-light leading-relaxed flex-1 line-clamp-2 md:line-clamp-none">
                  {occ.desc}
                </p>

                <div className="mt-2.5 pt-2 md:mt-5 md:pt-3 border-t border-pink-100/60 flex items-center justify-between gap-1">
                  <span className="md:hidden text-[10px] font-semibold uppercase tracking-[0.12em] text-pink-700">
                    {occ.href === "/contact" ? "Devis" : "Découvrir"}
                  </span>
                  <span className="hidden md:inline text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500 group-hover:text-pink-600 transition-colors">
                    {occ.cta}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-pink-400 group-hover:text-pink-600 group-hover:translate-x-1 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          8. SUR MESURE — Timeline compacte mobile / 6 cartes desktop
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-10 sm:py-14 md:py-28 bg-white border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-7 sm:mb-10 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold">
              Sur mesure
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-2.5 md:mt-5 leading-tight">
              Composez le bouquet qui vous ressemble
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
          </div>

          <div className="relative flex flex-col gap-4 pl-10 md:pl-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-7 md:mt-10">
            {/* Filet vertical de timeline sur mobile uniquement */}
            <div
              aria-hidden="true"
              className="md:hidden absolute left-[13px] top-3 bottom-3 w-px bg-gradient-to-b from-pink-200 via-pink-200/80 to-pink-100"
            />
            {[
              {
                step: "01",
                title: "L'Occasion",
                desc: "Précisez l'occasion à laquelle votre bouquet est destiné, afin d'imaginer une composition en accord avec votre événement.",
              },
              {
                step: "02",
                title: "La Date",
                desc: "Indiquez la date et l'heure souhaitées pour récupérer votre création, selon les disponibilités.",
              },
              {
                step: "03",
                title: "Le Format",
                desc: "Choisissez le nombre de cupcakes souhaité ainsi que leur présentation : le charme d’un bouquet floral ou l’élégance d’un coffret gourmand.",
              },
              {
                step: "04",
                title: "L'Univers floral",
                desc: "Sélectionnez les variétés de fleurs et les nuances qui composeront votre création, en harmonie avec vos envies et le thème de votre événement.",
              },
              {
                step: "05",
                title: "Les Saveurs",
                desc: "Choisissez les saveurs des inserts qui garniront vos cupcakes, selon vos préférences et le format sélectionné.",
              },
              {
                step: "06",
                title: "Le Retrait",
                desc: "Récupérez votre création à la date et à l’heure convenues. Une livraison est également possible sur devis, selon la destination et sous réserve d’un montant minimum de commande.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="group relative flex flex-col md:h-full md:overflow-hidden md:rounded-[1.75rem] md:bg-gradient-to-b md:from-white md:via-white md:to-pink-50/30 md:p-7 lg:p-8 md:border md:border-pink-100/80 md:shadow-[0_4px_24px_-12px_rgba(28,25,23,0.08)] md:hover:border-pink-200 md:hover:-translate-y-1.5 md:hover:shadow-[0_24px_48px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 text-left"
              >
                {/* Pastille numérotée timeline (mobile uniquement) */}
                <span
                  aria-hidden="true"
                  className="md:hidden absolute -left-10 top-0.5 w-7 h-7 rounded-full bg-[#FDF2F5] border border-pink-200/90 text-pink-700 font-serif text-xs font-semibold flex items-center justify-center shadow-2xs"
                >
                  {item.step}
                </span>

                <div className="hidden md:flex relative z-10 items-baseline justify-between mb-4">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-pink-600/80">
                    Étape {item.step}
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-serif italic text-5xl leading-none text-pink-100/80 group-hover:text-pink-200/90 transition-colors duration-500 select-none pointer-events-none"
                  >
                    {item.step}
                  </span>
                </div>

                <div className="relative z-10 flex flex-col flex-1">
                  <h3 className="font-serif text-base md:text-2xl text-stone-900 mb-1 md:mb-3 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                    {item.title}
                  </h3>
                  <p className="text-stone-600 font-light text-xs md:text-sm leading-relaxed flex-1 line-clamp-2 md:line-clamp-none">
                    {item.desc}
                  </p>
                  <div className="hidden md:block mt-6 pt-1">
                    <div className="h-[2px] w-10 rounded-full bg-pink-200 group-hover:w-full group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-300 transition-all duration-500" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-7 md:mt-14">
            <Link
              href="/prestations"
              className="group inline-flex items-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 md:pl-8 md:pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
            >
              <Calendar className="w-4 h-4 text-pink-100" aria-hidden="true" />
              <span>Réserver ma date</span>
              <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors duration-300">
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          9. FAQ — Réponses aux questions clés avant commande
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-10 sm:py-14 md:py-28 bg-[#FDF7F6]/70 border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-6 sm:mb-10 md:mb-14">
            <span className="text-pink-600/85 uppercase tracking-[0.35em] md:tracking-[0.4em] text-[11px] md:text-xs font-bold">
              Questions fréquentes
            </span>
            <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mt-2.5 md:mt-5 leading-tight">
              Tout savoir avant de commander
            </h2>
            <div className="w-16 md:w-24 h-px bg-pink-300 mx-auto mt-4 md:mt-7" />
          </div>

          <FaqAccordion />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          10. FINAL CTA — Bandeau d'appel à l'action
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-10 sm:py-14 md:py-28 bg-white border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="relative overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-gradient-to-br from-[#FDF2F0] via-[#FFF9F8] to-[#FDF2F0] border border-pink-200/70 shadow-[0_24px_60px_-24px_rgba(219,39,119,0.14)] px-5 py-8 sm:px-8 sm:py-12 md:px-12 md:py-24 text-center">
            <div
              aria-hidden="true"
              className="absolute inset-2.5 sm:inset-5 rounded-[1.15rem] sm:rounded-[1.5rem] border border-pink-200/50 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[520px] bg-pink-200/25 rounded-full blur-3xl pointer-events-none"
            />

            <div className="relative z-10 max-w-3xl mx-auto">
              <span className="text-pink-600/85 uppercase tracking-[0.3em] md:tracking-[0.35em] text-[11px] md:text-xs font-bold block mb-3 md:mb-5">
                Créons ensemble
              </span>
              <h2 className="text-2xl sm:text-4xl md:text-6xl font-serif text-stone-900 mb-4 md:mb-6 leading-tight">
                Et si la prochaine création était la vôtre ?
              </h2>

              <div className="w-16 md:w-20 h-px bg-pink-300 mx-auto mb-4 md:mb-7" />

              <p className="text-stone-600 font-light text-sm sm:text-base md:text-lg max-w-xl mx-auto mb-6 md:mb-11 leading-relaxed">
                Une occasion, une inspiration, quelques envies… Il suffit parfois de peu pour donner naissance à une belle composition.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center">
                <Link
                  href="/prestations"
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 md:pl-8 md:pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.15em] md:tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <span>Découvrir la carte</span>
                  <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors duration-300">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </Link>

                <Link
                  href="/contact"
                  className="w-full sm:w-auto inline-flex items-center justify-center bg-white/90 hover:bg-white text-stone-800 hover:text-pink-700 border border-pink-200/80 hover:border-pink-300 rounded-full px-7 md:px-8 py-3 md:py-4 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.15em] md:tracking-[0.16em] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                >
                  Parlons de votre projet
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Barre CTA sticky discrète uniquement sur mobile après le Hero */}
      <MobileStickyCta minPrice={minPrice} />
    </div>
  )
}
