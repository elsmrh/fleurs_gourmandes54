"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Menu, X, ArrowRight } from "lucide-react"
import { useState, useEffect } from "react"

const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/prestations", label: "La Carte" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
]

export default function PublicNavBar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Ferme automatiquement le menu mobile lors d'un changement de page
  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname?.startsWith(href)
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "bg-white/95 backdrop-blur-xl border-b border-pink-100/80 shadow-[0_8px_30px_rgba(219,39,119,0.06)]"
          : "bg-[#FDFBF9]/90 backdrop-blur-md border-b border-pink-100/50"
      }`}
    >
      <div className="container mx-auto max-w-7xl flex h-[72px] md:h-[84px] items-center justify-between px-4 sm:px-6 md:px-10">
        {/* Nouveau Logo Fleurs Gourmandes */}
        <Link
          href="/"
          className="group flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-xl py-1"
          aria-label="Fleurs Gourmandes 54 — Retour à l'accueil"
        >
          <Image
            src="/images/logo.png"
            alt="Fleurs Gourmandes 54"
            width={809}
            height={225}
            unoptimized
            priority
            className="h-12 md:h-14 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-8 lg:gap-10"
        >
          <div className="flex items-center gap-7 lg:gap-9">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 text-[13px] uppercase tracking-[0.14em] transition-colors duration-200 ${
                    active
                      ? "text-pink-600 font-semibold"
                      : "text-stone-600 font-medium hover:text-pink-600"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-pink-400 via-pink-600 to-rose-400 transition-all duration-300 origin-center ${
                      active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    }`}
                  />
                </Link>
              )
            })}
          </div>

          <div className="h-5 w-px bg-pink-200/70" aria-hidden="true" />

          <Link
            href="/prestations"
            className="inline-flex items-center justify-center bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full text-[13px] font-semibold uppercase tracking-[0.12em] shadow-md shadow-pink-600/20 hover:shadow-lg hover:shadow-pink-600/30 hover:-translate-y-0.5 transition-all duration-300"
          >
            Commander
          </Link>
        </nav>

        {/* Mobile Nav Toggle (WCAG 4.1.2) */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-pink-100 bg-white/80 text-stone-700 hover:text-pink-600 hover:border-pink-200 hover:bg-pink-50/50 transition-all shadow-xs"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Fermer le menu de navigation" : "Ouvrir le menu de navigation"}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
        >
          {isOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Nav Menu */}
      {isOpen && (
        <div
          id="mobile-navigation"
          className="md:hidden bg-white/98 backdrop-blur-xl border-t border-pink-100 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <nav aria-label="Menu mobile" className="flex flex-col px-6 py-6 space-y-2">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center justify-between px-4 py-3.5 rounded-2xl text-base transition-all ${
                    active
                      ? "bg-pink-50 text-pink-700 font-semibold"
                      : "text-stone-700 font-medium hover:bg-stone-50 hover:text-pink-600"
                  }`}
                >
                  <span>{link.label}</span>
                  {active && <span className="w-2 h-2 rounded-full bg-pink-500" aria-hidden="true" />}
                </Link>
              )
            })}

            <div className="pt-4 mt-2 border-t border-pink-100/70">
              <Link
                href="/prestations"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center gap-2 w-full bg-pink-600 hover:bg-pink-700 text-white px-6 py-3.5 rounded-full text-sm font-semibold uppercase tracking-[0.12em] shadow-lg shadow-pink-600/20 transition-all"
              >
                <span>Commander un bouquet</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
