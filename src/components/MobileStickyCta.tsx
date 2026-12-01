"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

interface MobileStickyCtaProps {
  minPrice?: number | null
}

export default function MobileStickyCta({ minPrice }: MobileStickyCtaProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const hero = document.getElementById("hero-section")

    if (hero && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          // Affiche la barre uniquement lorsque le Hero n'est plus majoritairement visible
          setVisible(!entry.isIntersecting)
        },
        { threshold: 0.15 }
      )
      observer.observe(hero)
      return () => observer.disconnect()
    }

    const onScroll = () => setVisible(window.scrollY > 520)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <div
      aria-hidden={!visible}
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 transition-all duration-300 ${
        visible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div className="bg-white/95 backdrop-blur-xl border-t border-pink-100 shadow-[0_-8px_30px_rgba(28,25,23,0.08)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-pink-600">
              Sur-mesure · 48h
            </p>
            <p className="font-serif text-base text-stone-900 truncate">
              {minPrice ? `Bouquets dès ${minPrice} €` : "Nos bouquets floraux"}
            </p>
          </div>
          <Link
            href="/prestations"
            tabIndex={visible ? 0 : -1}
            className="inline-flex items-center gap-2 bg-pink-600 hover:bg-pink-700 active:scale-[0.98] text-white rounded-full pl-5 pr-2.5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] shadow-md shadow-pink-600/20 flex-shrink-0 transition-all"
          >
            <span>Voir la carte</span>
            <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  )
}
