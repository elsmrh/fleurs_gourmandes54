import Link from "next/link"
import Image from "next/image"
import { ArrowRight, MapPin, Clock } from "lucide-react"
import Banner from "@/components/Banner"
import PublicNavBar from "@/components/PublicNavBar"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Chargement SSR de la bannière : zéro CLS et zéro fetch client au montage
  let bannerActive = false
  let bannerText = ""
  try {
    const bannerSettings = await prisma.setting.findMany({
      where: {
        key: { in: ["public_banner_active", "public_banner_text"] },
      },
    })
    const map = new Map(bannerSettings.map((s) => [s.key, s.value]))
    bannerActive = map.get("public_banner_active") === "true"
    bannerText = map.get("public_banner_text") || ""
  } catch {
    // Repli silencieux si la base n'est pas joignable (ex. build Docker)
  }

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavBar />
      <Banner initialActive={bannerActive} initialText={bannerText} />

      <main className="flex-1">{children}</main>

      {/* ═══ Footer — Signature Maison Fleurs Gourmandes 54 ═══ */}
      <footer className="relative bg-gradient-to-b from-[#FDFBF9] to-[#FDF4F2] text-stone-600 border-t border-pink-100/80 mt-auto overflow-hidden">
        {/* Filet supérieur dégradé subtil */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-pink-300/70 to-transparent"
        />

        <div className="container mx-auto px-4 sm:px-6 md:px-10 max-w-7xl pt-10 pb-20 sm:pt-16 md:pt-20 md:pb-12">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-x-5 gap-y-8 md:gap-8 text-left">
            {/* Colonne 1 : Nouveau Logo + Baseline + Instagram */}
            <div className="col-span-2 md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
              <Link
                href="/"
                className="inline-block mb-3.5 sm:mb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-xl"
                aria-label="Fleurs Gourmandes 54 — Accueil"
              >
                <Image
                  src="/images/logo.png"
                  alt="Fleurs Gourmandes 54"
                  width={809}
                  height={225}
                  unoptimized
                  className="h-12 sm:h-14 w-auto object-contain"
                />
              </Link>
              <p className="text-xs sm:text-sm leading-relaxed max-w-sm font-light text-stone-600 mb-5 sm:mb-7">
                L&apos;art floral revisité en pâtisserie. Des bouquets de cupcakes façonnés pétale après pétale avec passion et minutie pour vos plus beaux événements.
              </p>
              <a
                href="https://www.instagram.com/fleurs_gourmandes54/"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-pink-100 text-stone-700 hover:bg-pink-600 hover:border-pink-600 hover:text-white text-xs font-medium tracking-wide shadow-xs transition-all duration-300"
                aria-label="Suivre Fleurs Gourmandes 54 sur Instagram"
              >
                <svg className="w-4 h-4 text-pink-600 group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
                <span>@fleurs_gourmandes54</span>
              </a>
            </div>

            {/* Colonne 2 : Navigation (<p> au lieu de <h4> pour éviter le saut h2 -> h4) */}
            <div className="col-span-1 md:col-span-3 flex flex-col items-start">
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-pink-600/85 mb-3.5 md:mb-6">
                Navigation
              </p>
              <nav aria-label="Navigation pied de page" className="flex flex-col space-y-2.5 md:space-y-3.5 text-xs sm:text-sm font-light">
                <Link href="/" className="text-stone-600 hover:text-pink-600 transition-colors">
                  Accueil
                </Link>
                <Link href="/prestations" className="text-stone-600 hover:text-pink-600 transition-colors">
                  La Carte
                </Link>
                <Link href="/commander" className="text-stone-600 hover:text-pink-600 transition-colors">
                  Commander
                </Link>
                <Link href="/a-propos" className="text-stone-600 hover:text-pink-600 transition-colors">
                  À propos
                </Link>
                <Link href="/contact" className="text-stone-600 hover:text-pink-600 transition-colors">
                  Contact
                </Link>
              </nav>
            </div>

            {/* Colonne 3 : L'Atelier & Informations */}
            <div className="col-span-1 md:col-span-4 flex flex-col items-start md:items-end md:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-pink-600/85 mb-3.5 md:mb-6">
                L&apos;Atelier
              </p>
              <div className="flex flex-col items-start md:items-end space-y-2.5 md:space-y-3.5 text-xs sm:text-sm font-light text-stone-600">
                <p className="inline-flex items-start md:items-center gap-1.5 sm:gap-2">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-pink-500 flex-shrink-0 mt-0.5 md:mt-0" aria-hidden="true" />
                  <span>Nancy et alentours (54)</span>
                </p>
                <p className="inline-flex items-start md:items-center gap-1.5 sm:gap-2">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-pink-500 flex-shrink-0 mt-0.5 md:mt-0" aria-hidden="true" />
                  <span>Retrait sur rendez-vous · 48h à l&apos;avance</span>
                </p>
                <div className="pt-1.5 md:pt-3">
                  <Link
                    href="/contact"
                    className="group inline-flex items-center gap-2 sm:gap-2.5 bg-white hover:bg-pink-600 text-stone-800 hover:text-white border border-pink-200/80 hover:border-pink-600 rounded-full pl-3.5 pr-1.5 py-1.5 sm:pl-5 sm:pr-2.5 sm:py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] shadow-xs transition-all duration-300"
                  >
                    <span>Nous écrire</span>
                    <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-pink-50 group-hover:bg-white/20 text-pink-600 group-hover:text-white flex items-center justify-center transition-colors">
                      <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Barre inférieure : Copyright, Crédits & Légal */}
          <div className="mt-10 md:mt-16 pt-5 md:pt-7 border-t border-pink-200/50 flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4 text-[11px] font-light text-stone-500 uppercase tracking-[0.14em]">
            <p>© {new Date().getFullYear()} Fleurs Gourmandes 54.</p>

            <div className="flex items-center gap-1.5">
              <span>Développé par</span>
              <a
                href="https://homika-studio.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-800 font-medium hover:text-pink-600 transition-colors"
              >
                HOMIKA Studio
              </a>
            </div>

            <div className="flex items-center gap-5">
              <Link href="/mentions-legales" className="hover:text-pink-600 transition-colors">
                Mentions légales
              </Link>
              <span className="text-pink-300" aria-hidden="true">·</span>
              <Link href="/cgv" className="hover:text-pink-600 transition-colors">
                C.G.V
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
