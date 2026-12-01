import type { Metadata } from "next"
import Link from "next/link"
import Image, { getImageProps } from "next/image"
import { ArrowRight, Sparkles, Calendar } from "lucide-react"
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
    eyebrow: "Savoir-faire",
    title: "Fait main à Nancy (54)",
    subtitle: "Pochage floral pétale après pétale",
  },
  {
    eyebrow: "Fraîcheur",
    title: "Commande 48h à l'avance",
    subtitle: "Cuit et poché frais le jour même",
  },
  {
    eyebrow: "Retrait et Livraison",
    title: "Sur rendez-vous",
    subtitle: "Grand Nancy · livraison sur devis",
  },
  {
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
          1. HERO — Promesse claire & CTA visible above-the-fold
      ═══════════════════════════════════════════════════════════ */}
      <section
        id="hero-section"
        className="relative w-full min-h-[calc(100svh-72px)] md:min-h-[88vh] flex items-center justify-center md:justify-start overflow-hidden bg-[#FCEAE6]"
      >
        {/* Background via <picture> + getImageProps : une seule image chargée par viewport */}
        <div className="absolute inset-0">
          <picture className="block w-full h-full">
            <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="100vw" />
            <source media="(max-width: 767px)" srcSet={mobileSrcSet} sizes="100vw" />
            <img
              {...mobileImgProps}
              alt={heroAlt}
              fetchPriority="high"
              loading="eager"
              decoding="sync"
              className="w-full h-full object-cover object-top md:object-right"
            />
          </picture>
          {/* Voile sombre sur mobile ; léger fondu poudré à gauche sur PC */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/70 md:hidden" />
          <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#FCEAE6]/95 via-[#FCEAE6]/75 via-45% to-transparent" />
        </div>

        <div className="relative z-10 container px-4 md:px-10 lg:px-16 max-w-7xl mx-auto py-10 md:py-16">
          <div className="flex flex-col items-center text-center md:items-start md:text-left md:max-w-[56%] lg:max-w-[52%]">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/15 md:bg-white/85 backdrop-blur-md rounded-full text-pink-100 md:text-pink-700 font-medium text-xs sm:text-sm mb-4 md:mb-5 border border-white/25 md:border-pink-200/80 shadow-md md:shadow-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nancy et Meurthe-et-Moselle</span>
            </span>

            {/* H1 unique : accroche poétique + promesse claire SEO */}
            <h1 className="mb-4 md:mb-5">
              <span className="block text-4xl sm:text-5xl md:text-5xl lg:text-6xl xl:text-[4.25rem] font-bold text-white md:text-stone-900 font-serif leading-[1.08] drop-shadow-lg md:drop-shadow-none">
                Et si les fleurs se dégustaient ?
              </span>
              <span className="block mt-2.5 text-sm sm:text-base md:text-lg font-sans font-medium text-pink-100 md:text-pink-700 tracking-wide drop-shadow md:drop-shadow-none">
                Bouquets de cupcakes floraux faits main à Nancy (54)
              </span>
            </h1>

            {/* Bloc texte allégé sur mobile pour garder le CTA primaire above-the-fold (390×844) */}
            <div className="max-w-xl mb-5 md:mb-6 bg-black/40 md:bg-white/75 backdrop-blur-md border border-white/15 md:border-pink-200/60 rounded-2xl px-4 py-3.5 sm:px-6 sm:py-5 space-y-2 shadow-xl md:shadow-xs">
              <p className="font-serif italic text-sm sm:text-base md:text-lg text-pink-200 md:text-pink-700 tracking-wide">
                L&apos;élégance de l&apos;art floral rencontre la douceur de la pâtisserie.
              </p>
              <p className="text-xs sm:text-sm md:text-[15px] text-white md:text-stone-700 font-normal leading-relaxed">
                Je façonne à la main de délicats bouquets de cupcakes, où chaque fleur prend vie pétale après pétale, avec passion et délicatesse.
              </p>
              <p className="hidden md:block text-sm md:text-[15px] text-stone-600 font-normal leading-relaxed">
                Pensées comme de véritables compositions florales gourmandes, mes créations allient raffinement, créativité et gourmandise pour émerveiller les regards autant que les papilles.
              </p>
            </div>

            <div className="hidden sm:block mb-6 md:mb-7 max-w-xl md:border-l-2 md:border-pink-400/80 md:pl-4">
              <p className="font-serif italic text-base lg:text-lg text-pink-100 md:text-pink-700 leading-snug tracking-wide drop-shadow-md md:drop-shadow-none">
                Des fleurs à offrir, des émotions à partager, des souvenirs à savourer.
              </p>
            </div>

            {/* Double CTA distinct : Primaire (/prestations) + Secondaire discret (/a-propos) */}
            <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <Link
                href="/prestations"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.15em] shadow-xl shadow-pink-600/25 hover:shadow-pink-600/35 hover:-translate-y-0.5 transition-all duration-300"
              >
                <span>Composez votre bouquet</span>
                <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href="/a-propos"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-full text-xs sm:text-[13px] font-medium uppercase tracking-[0.14em] text-white/95 md:text-stone-700 hover:text-white md:hover:text-pink-700 border border-white/40 md:border-pink-200/80 bg-white/10 md:bg-white/65 hover:bg-white/20 md:hover:bg-white backdrop-blur-sm transition-all duration-300"
              >
                Découvrir l&apos;atelier
              </Link>
            </div>

            {minPrice && (
              <p className="mt-4 text-xs text-white/80 md:text-stone-500 font-light tracking-wide">
                Bouquets sur-mesure dès <strong className="font-semibold text-white md:text-stone-800">{minPrice} €</strong> · Devis personnalisé sous 24–48h
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          2. BARRE DE RÉASSURANCE — 4 piliers éditoriaux
      ═══════════════════════════════════════════════════════════ */}
      <section
        aria-label="Engagements Fleurs Gourmandes 54"
        className="w-full bg-[#FDF7F6] border-y border-pink-200/60 py-8 md:py-10"
      >
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-7 lg:gap-y-0 lg:divide-x lg:divide-pink-200/70">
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
          3. LA COLLECTION — Produits phares dès le 1er scroll
      ═══════════════════════════════════════════════════════════ */}
      <section id="collection" className="w-full py-20 md:py-28 bg-[#FDFBF9]">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-14 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold">
              La collection
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-5 leading-tight">
              Des bouquets à votre image
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
            <p className="text-stone-600 mt-6 max-w-xl mx-auto font-light leading-relaxed">
              Choisissez votre format, vos saveurs et vos nuances florales. Chaque création est façonnée sur commande.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-9">
            {topServices.map((product) => (
              <Link
                href={`/commander?serviceId=${product.id}`}
                key={product.id}
                aria-label={`Commander ${product.name} — ${product.price} €`}
                className="group relative flex flex-col h-full overflow-hidden rounded-[1.75rem] bg-gradient-to-b from-white via-white to-pink-50/25 border border-pink-100/80 shadow-[0_6px_28px_-14px_rgba(28,25,23,0.08)] hover:border-pink-200 hover:-translate-y-2 hover:shadow-[0_24px_50px_-16px_rgba(219,39,119,0.16)] transition-all duration-500"
              >
                {/* Visuel bord à bord */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#FDF7F6]">
                  <ServiceImage
                    src={product.imageUrl}
                    alt={`${product.name} — Bouquet de cupcakes floraux Fleurs Gourmandes 54`}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  {product.badge && (
                    <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.18em] font-semibold text-pink-700 shadow-sm border border-pink-100">
                      {product.badge}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </div>

                {/* Contenu éditorial */}
                <div className="flex flex-col flex-1 p-6 sm:p-7 text-left">
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h3 className="font-serif text-2xl text-stone-900 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                      {product.name}
                    </h3>
                    <span className="font-serif text-xl sm:text-2xl text-pink-600 font-medium whitespace-nowrap">
                      {product.price} €
                    </span>
                  </div>

                  <p className="text-stone-500 font-light text-sm leading-relaxed mb-6 flex-1">
                    {product.description}
                  </p>

                  <div className="pt-4 border-t border-pink-100/70 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-700 group-hover:text-pink-600 transition-colors duration-300">
                      Composer ce bouquet
                    </span>
                    <span className="w-9 h-9 rounded-full bg-pink-50 border border-pink-100 text-pink-600 group-hover:bg-pink-600 group-hover:border-pink-600 group-hover:text-white flex items-center justify-center transition-all duration-300">
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link
              href="/prestations"
              className="group inline-flex items-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-8 pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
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
          4. MON SAVOIR-FAIRE — 4 étapes + Bandeau éditorial
      ═══════════════════════════════════════════════════════════ */}
      <section
        id="savoir-faire"
        className="w-full py-20 md:py-28 bg-white border-t border-pink-100/60 relative"
      >
        <div className="container mx-auto px-4 max-w-7xl relative z-10">
          <div className="text-center mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold">
              Mon savoir-faire
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-5 leading-tight">
              La Naissance d&apos;un bouquet
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
            <p className="text-stone-600 mt-6 max-w-2xl mx-auto font-light leading-relaxed">
              Pour célébrer un instant précieux, témoigner votre affection ou simplement faire plaisir, chaque bouquet est une invitation à vivre une expérience aussi belle que savoureuse.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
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
                className="group relative flex flex-col h-full overflow-hidden rounded-[1.75rem] bg-gradient-to-b from-white via-white to-pink-50/30 p-7 xl:p-8 border border-pink-100/80 shadow-[0_4px_24px_-12px_rgba(28,25,23,0.08)] hover:border-pink-200 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 text-left"
              >
                <div className="relative z-10 flex items-baseline justify-between mb-4">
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
                  <h3 className="text-xl font-serif text-stone-900 mb-3.5 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                    {step.title}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed font-light flex-1">
                    {step.desc}
                  </p>
                  <div className="mt-6 pt-1">
                    <div className="h-[2px] w-10 rounded-full bg-pink-200 group-hover:w-full group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-300 transition-all duration-500" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bandeau CTA Éditorial — L'effet de surprise */}
          <div className="mt-16 md:mt-20 relative overflow-hidden rounded-[2rem] bg-[#FDF2F0] border border-pink-200/70 shadow-[0_20px_60px_-24px_rgba(219,39,119,0.16)]">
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
              className="absolute inset-3 rounded-[1.5rem] border border-pink-200/50 pointer-events-none z-10"
            />

            <div className="relative z-20 flex flex-col md:flex-row items-center justify-between gap-8 p-9 sm:p-12 md:px-16 md:py-14 text-center md:text-left">
              <div className="max-w-2xl">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.28em] text-pink-600 mb-3">
                  L&apos;Effet de Surprise
                </span>
                <h3 className="text-3xl md:text-4xl font-serif italic text-stone-900 mb-3.5 leading-tight">
                  &laquo; On dirait de vraies fleurs ! &raquo;
                </h3>
                <p className="text-stone-600 text-base md:text-lg font-light leading-relaxed">
                  L&apos;étonnement au premier regard, les sourires lorsque le secret se dévoile… C&apos;est aussi ce qui rend ces bouquets si particuliers.
                </p>
              </div>
              <div className="flex-shrink-0">
                <Link
                  href="/prestations"
                  className="group inline-flex items-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-8 pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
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
          5. LES SAVEURS — Cartes cliquables vers la carte
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-20 md:py-28 bg-[#FDF7F6]/70 border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-14 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold">
              Les Saveurs
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-5 leading-tight">
              Une palette de gourmandise
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
            <p className="text-stone-600 mt-6 max-w-xl mx-auto font-light leading-relaxed">
              Entre préparations maison et saveurs incontournables, laissez-vous tenter par les différents inserts et composez votre bouquet selon vos envies.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 mt-10">
            {flavors.length > 0 ? (
              flavors.map((flavor, i) => (
                <Link
                  key={flavor.id}
                  href="/prestations"
                  aria-label={`Choisir la saveur ${flavor.name} dans notre collection`}
                  className="group relative flex flex-col items-center justify-center text-center overflow-hidden rounded-[1.5rem] bg-gradient-to-b from-white via-white to-pink-50/30 p-7 sm:p-9 min-h-[155px] border border-pink-100/80 shadow-[0_4px_20px_-12px_rgba(28,25,23,0.07)] hover:border-pink-200 hover:-translate-y-1.5 hover:shadow-[0_20px_44px_-16px_rgba(219,39,119,0.14)] transition-all duration-500"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-2.5 rounded-[1.1rem] border border-pink-100/60 group-hover:border-pink-200/90 transition-colors duration-500 pointer-events-none"
                  />

                  <div className="relative z-10 flex flex-col items-center justify-center w-full">
                    <span className="font-serif italic text-pink-500/80 group-hover:text-pink-600 text-xs sm:text-sm tracking-wide mb-2 transition-colors duration-300">
                      N° {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="font-serif text-lg sm:text-2xl text-stone-900 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                      {flavor.name}
                    </h3>
                    <div className="mt-3.5 h-[2px] w-7 rounded-full bg-pink-200 group-hover:w-14 group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-300 transition-all duration-500" />
                    <span className="mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 inline-flex items-center gap-1">
                      Commander <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-10">
                <p className="text-stone-500 italic">Bientôt de nouveaux parfums...</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          6. LIVRE D'OR — Preuve sociale remontée avant la décision
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-20 md:py-28 bg-white border-t border-pink-100/60 overflow-hidden">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-14 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold block mb-4">
              Livre d&apos;Or
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-4 leading-tight">
              Fleurs Gourmandes à travers vos mots.
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
            <p className="text-stone-600 mt-6 max-w-xl mx-auto font-light leading-relaxed">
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
          7. LES OCCASIONS — 8 cartes cliquables (/contact ou /prestations)
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-20 md:py-28 bg-[#FDF7F6]/70 border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-14 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold">
              Les occasions
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-5 leading-tight">
              Pour les petits et grands moments
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
            <p className="text-stone-600 mt-6 max-w-2xl mx-auto font-light leading-relaxed">
              Bien plus qu&apos;un bouquet, une attention qui touche le cœur et ravit les papilles.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6">
            {OCCASIONS.map((occ, i) => (
              <Link
                key={occ.title}
                href={occ.href}
                className="group relative flex flex-col h-full overflow-hidden rounded-[1.5rem] bg-gradient-to-b from-white via-white to-pink-50/30 p-6 sm:p-7 border border-pink-100/80 shadow-[0_4px_20px_-12px_rgba(28,25,23,0.07)] hover:border-pink-200 hover:-translate-y-1.5 hover:shadow-[0_20px_44px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 text-left"
              >
                <div className="flex items-baseline justify-between mb-3">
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

                <h3 className="font-serif text-lg sm:text-xl text-stone-900 mb-2.5 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                  {occ.title}
                </h3>

                <p className="text-stone-600 text-sm font-light leading-relaxed flex-1">
                  {occ.desc}
                </p>

                <div className="mt-5 pt-3 border-t border-pink-100/60 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500 group-hover:text-pink-600 transition-colors">
                    {occ.cta}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-pink-400 group-hover:text-pink-600 group-hover:translate-x-1 transition-all"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          8. SUR MESURE — Comment passer commande (6 étapes)
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-20 md:py-28 bg-white border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-14 md:mb-16">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold">
              Sur mesure
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-5 leading-tight">
              Composez le bouquet qui vous ressemble
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-7 mt-10">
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
                className="group relative flex flex-col h-full overflow-hidden rounded-[1.75rem] bg-gradient-to-b from-white via-white to-pink-50/30 p-7 sm:p-8 border border-pink-100/80 shadow-[0_4px_24px_-12px_rgba(28,25,23,0.08)] hover:border-pink-200 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 text-left"
              >
                <div className="relative z-10 flex items-baseline justify-between mb-4">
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
                  <h3 className="font-serif text-2xl text-stone-900 mb-3 leading-snug group-hover:text-pink-700 transition-colors duration-300">
                    {item.title}
                  </h3>
                  <p className="text-stone-600 font-light text-sm leading-relaxed flex-1">
                    {item.desc}
                  </p>
                  <div className="mt-6 pt-1">
                    <div className="h-[2px] w-10 rounded-full bg-pink-200 group-hover:w-full group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-300 transition-all duration-500" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link
              href="/prestations"
              className="group inline-flex items-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-8 pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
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
      <section className="w-full py-20 md:py-28 bg-[#FDF7F6]/70 border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-14">
            <span className="text-pink-600/85 uppercase tracking-[0.4em] text-xs font-bold">
              Questions fréquentes
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-900 mt-5 leading-tight">
              Tout savoir avant de commander
            </h2>
            <div className="w-24 h-px bg-pink-300 mx-auto mt-7" />
          </div>

          <FaqAccordion />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          10. FINAL CTA — Bandeau d'appel à l'action
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-20 md:py-28 bg-white border-t border-pink-100/60">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#FDF2F0] via-[#FFF9F8] to-[#FDF2F0] border border-pink-200/70 shadow-[0_24px_60px_-24px_rgba(219,39,119,0.14)] px-6 py-16 sm:px-12 md:py-24 text-center">
            <div
              aria-hidden="true"
              className="absolute inset-3.5 sm:inset-5 rounded-[1.5rem] border border-pink-200/50 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[520px] bg-pink-200/25 rounded-full blur-3xl pointer-events-none"
            />

            <div className="relative z-10 max-w-3xl mx-auto">
              <span className="text-pink-600/85 uppercase tracking-[0.35em] text-xs font-bold block mb-5">
                Créons ensemble
              </span>
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-serif text-stone-900 mb-6 leading-tight">
                Et si la prochaine création était la vôtre ?
              </h2>

              <div className="w-20 h-px bg-pink-300 mx-auto mb-7" />

              <p className="text-stone-600 font-light text-base sm:text-lg max-w-xl mx-auto mb-11 leading-relaxed">
                Une occasion, une inspiration, quelques envies… Il suffit parfois de peu pour donner naissance à une belle composition.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link
                  href="/prestations"
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-8 pr-3 py-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <span>Découvrir la carte</span>
                  <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors duration-300">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </Link>

                <Link
                  href="/contact"
                  className="w-full sm:w-auto inline-flex items-center justify-center bg-white/90 hover:bg-white text-stone-800 hover:text-pink-700 border border-pink-200/80 hover:border-pink-300 rounded-full px-8 py-4 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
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
