"use client"

import { useState } from "react"
import { X } from "lucide-react"

interface BannerProps {
  initialActive: boolean
  initialText: string
}

/**
 * Bannière d'annonce hydratée depuis le serveur (PublicLayout) pour éliminer tout CLS
 * et toute requête réseau client supplémentaire au chargement.
 */
export default function Banner({ initialActive, initialText }: BannerProps) {
  const [dismissed, setDismissed] = useState(false)

  if (!initialActive || !initialText || dismissed) return null

  return (
    <div
      role="region"
      aria-label="Annonce"
      className="bg-pink-100/90 backdrop-blur-sm border-b border-pink-200 py-3 relative flex items-center overflow-hidden transition-all duration-300"
    >
      <div className="flex w-max animate-marquee">
        {[1, 2].map((group) => (
          <div key={group} className="flex gap-8 pr-8 items-center">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex items-center gap-8">
                <span className="text-pink-900 text-sm font-bold uppercase tracking-[0.15em] whitespace-nowrap">
                  {initialText}
                </span>
                <span className="text-pink-500 text-xs" aria-hidden="true">
                  ✨
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute right-2 md:right-4 z-10 p-1.5 text-pink-700 hover:text-pink-900 bg-pink-100 hover:bg-pink-200 rounded-full transition-colors shadow-sm"
        aria-label="Fermer la bannière"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  )
}
