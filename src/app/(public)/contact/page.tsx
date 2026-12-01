import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { MapPin, Clock, Mail, ArrowRight } from "lucide-react"
import PageHeader from "@/components/PageHeader"
import ContactForm from "@/components/ContactForm"

const SITE_URL = "https://fleurs-gourmandes54.fr"

// Titre final avec template "%s | Fleurs Gourmandes 54" = 49 caractères (<= 60 car.)
export const metadata: Metadata = {
  title: "Contact et Devis sur-mesure",
  description:
    "Contactez Fleurs Gourmandes 54 à Nancy (54) : devis sur-mesure, mariages, événements et questions sur nos bouquets de cupcakes floraux.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Contact et Devis sur-mesure | Fleurs Gourmandes 54",
    description:
      "Écrivez à l'atelier Fleurs Gourmandes 54 à Nancy pour vos créations sur-mesure, mariages et événements. Réponse sous 24 à 48h.",
    url: `${SITE_URL}/contact`,
    siteName: "Fleurs Gourmandes 54",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/images/hero-desktop.jpg",
        width: 1024,
        height: 576,
        alt: "Contacter Fleurs Gourmandes 54 — Atelier de pâtisserie florale à Nancy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact et Devis sur-mesure | Fleurs Gourmandes 54",
    description:
      "Écrivez à Fleurs Gourmandes 54 à Nancy pour un devis sur-mesure ou toute question.",
    images: ["/images/hero-desktop.jpg"],
  },
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>
}) {
  const resolvedParams = await searchParams
  const initialSubject = resolvedParams?.subject || ""

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_URL}/contact#breadcrumb`,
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
            name: "Contact",
            item: `${SITE_URL}/contact`,
          },
        ],
      },
      {
        "@type": "ContactPage",
        "@id": `${SITE_URL}/contact#page`,
        name: "Contact — Fleurs Gourmandes 54",
        url: `${SITE_URL}/contact`,
        mainEntity: {
          "@type": "Organization",
          name: "Fleurs Gourmandes 54",
          email: "contact@fleurs-gourmandes54.fr",
          sameAs: ["https://www.instagram.com/fleurs_gourmandes54/"],
          areaServed: ["Nancy", "Metz", "Grand-Est", "Luxembourg"],
        },
      },
    ],
  }

  return (
    <div className="flex flex-col bg-[#FDFBF9] selection:bg-pink-200">
      {/* Données structurées BreadcrumbList + ContactPage */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ═══════════════════════════════════════════════════════════
          1. EN-TÊTE ÉDITORIAL UNIFIÉ (PageHeader partagé)
      ═══════════════════════════════════════════════════════════ */}
      <PageHeader
        breadcrumbs={[
          { label: "Accueil", href: "/" },
          { label: "Contact" },
        ]}
        eyebrow="Contact · Nancy (54)"
        title="Parlons de votre projet"
        subtitle="Une question, un mariage ou une création sur-mesure à imaginer ? Écrivez à l'atelier, Kamélia vous répond personnellement sous 24 à 48h."
        showBottomBorder={true}
      />

      {/* ═══════════════════════════════════════════════════════════
          2. SECTION CENTRALE 2 COLONNES (Atelier & Formulaire)
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-8 sm:py-12 pb-16 sm:pb-20 md:pb-24">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Colonne gauche (PC) / dessous (mobile) : Informations de l'atelier & Réassurance */}
            <aside className="lg:col-span-5 order-2 lg:order-1">
              <div className="bg-[#FDF7F6]/70 border border-pink-100/80 rounded-3xl p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-serif text-2xl text-stone-900 leading-snug">
                    L&apos;atelier à votre écoute
                  </h2>
                  <p className="text-sm text-[#6B5B5E] font-light leading-relaxed mt-2">
                    Une envie particulière, un bouquet XXL ou un événement à fleurir ? Partagez vos inspirations, je vous accompagne avec plaisir.
                  </p>
                </div>

                <div className="space-y-5 pt-1">
                  {/* Zone géographique & Retrait */}
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white border border-pink-100/90 shadow-2xs flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-pink-600" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <div className="text-sm leading-relaxed">
                      <h3 className="font-serif text-base text-stone-900 mb-0.5">
                        Atelier et secteur
                      </h3>
                      <p className="text-[#4A3F42] font-normal">
                        Nancy et alentours (54)
                      </p>
                      <p className="text-xs text-[#6B5B5E] font-light mt-1">
                        Grand-Est — Nancy, Metz et alentours, ainsi que le Luxembourg. Retrait sur rendez-vous · livraison possible sur devis (sous réserve d&apos;un minimum de commande).
                      </p>
                    </div>
                  </div>

                  {/* Délai de réponse */}
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white border border-pink-100/90 shadow-2xs flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4 text-pink-600" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <div className="text-sm leading-relaxed">
                      <h3 className="font-serif text-base text-stone-900 mb-0.5">
                        Délai de réponse
                      </h3>
                      <p className="text-xs text-[#6B5B5E] font-light">
                        Réponse et devis personnalisés sous <strong className="font-medium text-stone-800">24 à 48h</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white border border-pink-100/90 shadow-2xs flex items-center justify-center flex-shrink-0">
                      <Mail className="w-4 h-4 text-pink-600" strokeWidth={1.7} aria-hidden="true" />
                    </div>
                    <div className="text-sm leading-relaxed min-w-0">
                      <h3 className="font-serif text-base text-stone-900 mb-0.5">E-mail</h3>
                      <a
                        href="mailto:contact@fleurs-gourmandes54.fr"
                        className="text-pink-700 hover:text-pink-600 font-medium text-sm break-all transition-colors"
                      >
                        contact@fleurs-gourmandes54.fr
                      </a>
                    </div>
                  </div>

                  {/* Instagram */}
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white border border-pink-100/90 shadow-2xs flex items-center justify-center flex-shrink-0">
                      <svg
                        className="w-4 h-4 text-pink-600"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                      </svg>
                    </div>
                    <div className="text-sm leading-relaxed">
                      <h3 className="font-serif text-base text-stone-900 mb-0.5">Instagram</h3>
                      <p className="text-xs text-[#6B5B5E] font-light mb-1">
                        Découvrez les dernières créations, les nouveautés et les coulisses de la réalisation.
                      </p>
                      <a
                        href="https://www.instagram.com/fleurs_gourmandes54/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-pink-700 hover:text-pink-600 font-medium text-sm transition-colors"
                      >
                        @fleurs_gourmandes54
                      </a>
                    </div>
                  </div>
                </div>

                {/* Passerelle discrète vers La Carte / Commander */}
                <div className="border-t border-pink-100/80 pt-5 space-y-3">
                  <p className="text-xs text-[#4A3F42] font-medium leading-relaxed">
                    Vous souhaitez commander un bouquet ou un écrin de la carte ?
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/prestations"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-pink-600 text-stone-800 hover:text-white border border-pink-200/90 hover:border-pink-600 px-4 py-2 text-xs font-semibold transition-all shadow-2xs"
                    >
                      <span>Voir la carte</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/commander"
                      className="text-xs font-medium text-pink-700 hover:text-pink-600 underline underline-offset-4 transition-colors"
                    >
                      Commander en ligne
                    </Link>
                  </div>
                </div>
              </div>
            </aside>

            {/* Colonne droite (PC) / en premier (mobile) : Formulaire */}
            <div className="lg:col-span-7 order-1 lg:order-2">
              <Suspense
                fallback={
                  <div className="bg-white rounded-3xl border border-pink-100/80 p-8 h-[480px] animate-pulse" />
                }
              >
                <ContactForm initialSubject={initialSubject} />
              </Suspense>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
