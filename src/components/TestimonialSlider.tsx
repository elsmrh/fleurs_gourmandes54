"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

const REVIEWS = [
  {
    name: "Sophie et Mickaël",
    event: "Mariage",
    text: "Un immense merci pour ce magnifique bouquet de cupcakes fleuris réalisé pour notre mariage ! Les invités ont adoré la beauté de la présentation et les parfums. Un vrai coup de cœur gourmand qui a fait son effet tout au long de la soirée. Nous recommandons à 100% sans hésitation.",
  },
  {
    name: "Marie L.",
    event: "Anniversaire",
    text: "Bonjour, je tiens à vous remercier pour les cupcakes aussi beaux que bons. Mes invités étaient émerveillés de voir de si beaux cupcakes qui font vraiment un beau bouquet à mettre sur la table. Très bon travail et minutieux, je vous referai confiance pour d'autres événements !",
  },
  {
    name: "Chloé D.",
    event: "Fête des mères",
    text: "J'ai offert le bouquet pétale à ma maman pour la fête des mères, elle a pleuré de joie ! C'est d'un réalisme époustouflant, les fleurs en crème au beurre sont de véritables œuvres d'art. Et le goût Mangue Passion... un délice absolu !",
  },
  {
    name: "Amélie et Thomas",
    event: "Baptême",
    text: "Nous avions commandé le bouquet Harmonie (24 cupcakes) pour le baptême de notre fille avec des teintes pastel sur-mesure. Le résultat était au-delà de nos espérances. Non seulement c'est somptueux, mais la génoise est ultra moelleuse. Merci infiniment !",
  },
  {
    name: "Juliette V.",
    event: "Cadeau",
    text: "On ose à peine les manger tellement c'est beau ! J'ai choisi les parfums Bueno et Caramel beurre salé, une tuerie. La présentation dans l'écrin transparent avec le ruban fait vraiment très luxe. C'est devenu mon cadeau signature pour mes proches.",
  },
]

export default function TestimonialSlider() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const dragState = useRef({ active: false, startX: 0, startScrollLeft: 0 })

  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  // Détection de la préférence système prefers-reduced-motion (WCAG 2.2.2)
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    setPrefersReducedMotion(mediaQuery.matches)

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches)
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [])

  useEffect(() => {
    if (isHovered || isFocused || isDragging || prefersReducedMotion) return

    const interval = setInterval(() => {
      if (scrollRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
        if (scrollLeft + clientWidth >= scrollWidth - 20) {
          scrollRef.current.scrollTo({ left: 0, behavior: "smooth" })
        } else {
          const scrollAmount = clientWidth > 768 ? 430 + 24 : clientWidth * 0.85 + 24
          scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" })
        }
      }
    }, 3500)

    return () => clearInterval(interval)
  }, [isHovered, isFocused, isDragging, prefersReducedMotion])

  const handleScroll = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    const maxScrollLeft = scrollWidth - clientWidth
    if (maxScrollLeft <= 0) return

    const index = Math.round((scrollLeft / maxScrollLeft) * (REVIEWS.length - 1))
    setActiveIndex(Math.min(Math.max(index, 0), REVIEWS.length - 1))
  }

  const scrollByDirection = (direction: "prev" | "next") => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    const behavior = prefersReducedMotion ? "auto" : "smooth"
    const step = clientWidth > 768 ? 454 : clientWidth * 0.85 + 24

    if (direction === "next") {
      if (scrollLeft + clientWidth >= scrollWidth - 20) {
        scrollRef.current.scrollTo({ left: 0, behavior })
      } else {
        scrollRef.current.scrollBy({ left: step, behavior })
      }
    } else {
      if (scrollLeft <= 20) {
        scrollRef.current.scrollTo({ left: scrollWidth, behavior })
      } else {
        scrollRef.current.scrollBy({ left: -step, behavior })
      }
    }
  }

  // Clic-glisser à la souris pour faire défiler sur PC
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollRef.current) return
    dragState.current = {
      active: true,
      startX: e.pageX - scrollRef.current.offsetLeft,
      startScrollLeft: scrollRef.current.scrollLeft,
    }
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.active || !scrollRef.current) return
    e.preventDefault()
    const x = e.pageX - scrollRef.current.offsetLeft
    const walk = (x - dragState.current.startX) * 1.4
    scrollRef.current.scrollLeft = dragState.current.startScrollLeft - walk
  }

  const stopDragging = () => {
    if (!dragState.current.active) return
    dragState.current.active = false
    setIsDragging(false)
  }

  return (
    <div
      className="w-full flex flex-col items-center"
      role="region"
      aria-roledescription="carrousel"
      aria-label="Témoignages clients"
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={() => setIsFocused(false)}
    >
      <div
        className={`flex overflow-x-auto gap-4 md:gap-6 pb-4 md:pb-8 pt-2 md:pt-4 px-4 md:px-12 lg:px-24 [&::-webkit-scrollbar]:hidden w-full ${
          isDragging ? "cursor-grabbing select-none" : "snap-x snap-mandatory cursor-grab"
        }`}
        style={{ scrollbarWidth: "none" }}
        ref={scrollRef}
        onScroll={handleScroll}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false)
          stopDragging()
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => {
          setTimeout(() => setIsHovered(false), 2000)
        }}
      >
        {REVIEWS.map((t, i) => (
          <div
            key={i}
            tabIndex={0}
            aria-label={`Témoignage ${i + 1} sur ${REVIEWS.length} : ${t.name}`}
            className="group w-[84vw] sm:w-[390px] md:w-[430px] shrink-0 snap-center overflow-hidden rounded-[1.5rem] md:rounded-[1.75rem] bg-gradient-to-b from-white via-white to-pink-50/30 border border-pink-100/80 shadow-[0_6px_28px_-14px_rgba(28,25,23,0.08)] hover:border-pink-200 md:hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-16px_rgba(219,39,119,0.14)] transition-all duration-500 p-5 sm:p-7 md:p-9 relative flex flex-col justify-between text-left"
          >
            {/* En-tête : étoiles + guillemet en filigrane alignés sans chevauchement */}
            <div className="flex items-start justify-between mb-3 md:mb-5">
              <div className="flex gap-1 md:gap-1.5 pt-1" aria-label="Note : 5 étoiles sur 5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg
                    key={star}
                    aria-hidden="true"
                    className="w-3.5 h-3.5 md:w-4 md:h-4 text-pink-500 fill-pink-500"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                  </svg>
                ))}
              </div>
              <span
                aria-hidden="true"
                className="font-serif italic text-4xl md:text-5xl leading-none text-pink-100/90 group-hover:text-pink-200 transition-colors duration-500 select-none pointer-events-none"
              >
                &ldquo;
              </span>
            </div>

            <div className="relative z-10 flex-1">
              <p className="text-stone-600 text-[13.5px] sm:text-sm md:text-[15px] font-light leading-relaxed mb-4 md:mb-7 italic">
                &laquo; {t.text} &raquo;
              </p>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-pink-100/70 pt-3.5 md:pt-5">
              <p className="font-serif text-base md:text-lg text-stone-900">{t.name}</p>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-pink-700 bg-pink-50 border border-pink-100 px-2.5 md:px-3 py-1 rounded-full whitespace-nowrap">
                {t.event}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Contrôles de navigation (flèches PC/mobile + puces) */}
      <div className="flex items-center justify-center gap-3 md:gap-4 mt-1.5 md:mt-4 mb-1 md:mb-2">
        <button
          type="button"
          onClick={() => scrollByDirection("prev")}
          aria-label="Témoignage précédent"
          className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white border border-pink-100 text-stone-700 hover:bg-pink-600 hover:border-pink-600 hover:text-white shadow-sm transition-all duration-300 flex items-center justify-center"
        >
          <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
        </button>

        <div className="flex justify-center items-center gap-1" role="group" aria-label="Navigation des témoignages">
          {REVIEWS.map((_, i) => {
            const isCurrent = i === activeIndex
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (!scrollRef.current) return
                  const { scrollWidth, clientWidth } = scrollRef.current
                  const maxScrollLeft = scrollWidth - clientWidth
                  const targetScroll = (i / (REVIEWS.length - 1)) * maxScrollLeft
                  scrollRef.current.scrollTo({
                    left: targetScroll,
                    behavior: prefersReducedMotion ? "auto" : "smooth",
                  })
                }}
                className="h-8 min-w-8 px-1.5 flex items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-pink-600"
                aria-label={`Aller au témoignage ${i + 1}`}
                aria-current={isCurrent ? "true" : undefined}
              >
                <span
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isCurrent ? "w-6 bg-pink-600" : "w-2 bg-pink-200 hover:bg-pink-300"
                  }`}
                />
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByDirection("next")}
          aria-label="Témoignage suivant"
          className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white border border-pink-100 text-stone-700 hover:bg-pink-600 hover:border-pink-600 hover:text-white shadow-sm transition-all duration-300 flex items-center justify-center"
        >
          <ChevronRight className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
