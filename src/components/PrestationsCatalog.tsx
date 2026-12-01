"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, Check } from "lucide-react"
import ServiceImage from "@/components/ServiceImage"

export interface CatalogService {
  id: string
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  badge: string | null
}

export type CategoryKey = "all" | "bouquets" | "coffrets" | "sur-mesure"
type SortKey = "default" | "price-asc" | "price-desc"

interface PrestationsCatalogProps {
  products: CatalogService[]
  initialCategory?: CategoryKey
}

function classifyService(
  service: Pick<CatalogService, "name" | "description" | "badge" | "price">
): Exclude<CategoryKey, "all"> {
  const haystack = `${service.name} ${service.description || ""} ${service.badge || ""}`.toLowerCase()
  if (
    service.price <= 0 ||
    haystack.includes("devis") ||
    haystack.includes("mariage") ||
    haystack.includes("xxl")
  ) {
    return "sur-mesure"
  }
  if (
    haystack.includes("écrin") ||
    haystack.includes("ecrin") ||
    haystack.includes("box") ||
    haystack.includes("coffret") ||
    haystack.includes("boîte") ||
    haystack.includes("boite")
  ) {
    return "coffrets"
  }
  return "bouquets"
}

/**
 * Extrait les pilules (nombre de cupcakes, nombre de parfums) et nettoie le texte résiduel
 * afin d'éviter toute répétition mot pour mot entre les badges et la description.
 */
function parseDetails(description: string | null): {
  cupcakesTag: string | null
  flavorsTag: string | null
  extraText: string | null
} {
  if (!description) return { cupcakesTag: null, flavorsTag: null, extraText: null }

  const cupcakesMatch = description.match(/(\d+\s*cupcakes?)/i)
  const flavorsMatch = description.match(/(\d+\s*parfums?(?:\s*au\s*choix)?)/i)

  let remaining = description
  if (cupcakesMatch) remaining = remaining.replace(cupcakesMatch[0], "")
  if (flavorsMatch) remaining = remaining.replace(flavorsMatch[0], "")
  remaining = remaining.replace(/[•·|–—-]+/g, " ").replace(/\s+/g, " ").trim()

  return {
    cupcakesTag: cupcakesMatch ? cupcakesMatch[1] : null,
    flavorsTag: flavorsMatch ? flavorsMatch[1] : null,
    extraText: remaining.length > 3 ? remaining : null,
  }
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "default", label: "Par gamme" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
]

const CATEGORY_LABELS: Record<CategoryKey, string> = {
  all: "Toutes les créations",
  bouquets: "Bouquets floraux",
  coffrets: "Écrins et Coffrets",
  "sur-mesure": "Sur-mesure",
}

const GROUP_META: Record<
  Exclude<CategoryKey, "all">,
  { eyebrow: string; title: string; subtitle: string }
> = {
  bouquets: {
    eyebrow: "Signature Florale",
    title: "Les Bouquets Floraux",
    subtitle: "Emballés en papier fleuriste et ruban",
  },
  coffrets: {
    eyebrow: "Coffrets Gourmands",
    title: "Les Écrins et Coffrets",
    subtitle: "Présentés en coffret élégant",
  },
  "sur-mesure": {
    eyebrow: "Événements",
    title: "Créations Sur-Mesure",
    subtitle: "Imaginées sur devis selon votre événement",
  },
}

function ProductCard({ product, priority }: { product: CatalogService; priority: boolean }) {
  const category = classifyService(product)
  const isQuoteOnly = product.price <= 0
  const isCoffret = category === "coffrets"

  const href = isQuoteOnly
    ? "/contact?subject=sur_mesure"
    : `/commander?serviceId=${product.id}`
  const ctaText = isQuoteOnly
    ? "Demander un devis"
    : isCoffret
      ? "Composer cet écrin"
      : "Composer ce bouquet"
  const altSuffix = isCoffret
    ? "Écrin de cupcakes floraux Fleurs Gourmandes 54"
    : "Bouquet de cupcakes floraux Fleurs Gourmandes 54"
  const ariaLabel = isQuoteOnly
    ? `Demander un devis pour ${product.name}`
    : `Commander ${product.name} — ${product.price} €`

  const { cupcakesTag, flavorsTag, extraText } = parseDetails(product.description)
  const cardSubtitle =
    extraText ||
    (isCoffret
      ? "Coffret élégant de cupcakes fleuris pochés à la main."
      : "Bouquet poché à la main, emballé en papier fleuriste et ruban.")

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="group relative flex flex-col h-full overflow-hidden rounded-2xl sm:rounded-[1.75rem] bg-gradient-to-b from-white via-white to-pink-50/25 border border-pink-100/90 shadow-[0_6px_28px_-14px_rgba(28,25,23,0.08)] hover:border-pink-300/90 hover:-translate-y-1 sm:hover:-translate-y-2 hover:shadow-[0_24px_50px_-16px_rgba(219,39,119,0.18)] transition-all duration-500 ease-out"
    >
      {/* Visuel bord à bord en ratio carré (aspect-square) pour une grille équilibrée */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#FDF7F6]">
        <ServiceImage
          src={product.imageUrl}
          alt={`${product.name} — ${altSuffix}`}
          priority={priority}
          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {product.badge && (
          <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-10 max-w-[calc(100%-1rem)] truncate bg-white/95 backdrop-blur-md px-2 py-0.5 sm:px-3.5 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.18em] font-semibold text-pink-700 shadow-sm border border-pink-100">
            {product.badge}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>

      {/* Contenu compact sur mobile (< sm) / éditorial complet sur sm+ */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-5 md:p-6 text-left">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4 mb-1.5 sm:mb-2.5">
          <h3 className="font-serif text-sm sm:text-xl md:text-2xl text-stone-900 leading-snug group-hover:text-pink-700 transition-colors duration-300">
            {product.name}
          </h3>
          <span className="font-serif text-sm sm:text-xl md:text-2xl text-pink-600 font-semibold sm:font-medium whitespace-nowrap">
            {isQuoteOnly ? "Sur devis" : `${product.price} €`}
          </span>
        </div>

        {(cupcakesTag || flavorsTag) && (
          <div className={`${cupcakesTag ? "flex" : "hidden sm:flex"} flex-wrap gap-1 sm:gap-1.5 mb-2 sm:mb-3`}>
            {cupcakesTag && (
              <span className="text-[10.5px] sm:text-[11px] font-medium text-pink-700 bg-pink-50/90 border border-pink-100 px-2 sm:px-2.5 py-0.5 rounded-full">
                {cupcakesTag}
              </span>
            )}
            {flavorsTag && (
              <span className="hidden sm:inline-flex text-[11px] font-medium text-stone-600 bg-stone-50 border border-stone-200/70 px-2.5 py-0.5 rounded-full">
                {flavorsTag}
              </span>
            )}
          </div>
        )}

        <p className="hidden sm:block text-stone-500 font-light text-sm leading-relaxed mb-5 flex-1">
          {cardSubtitle}
        </p>

        <div className="pt-2 sm:pt-4 mt-auto border-t border-pink-100/80 group-hover:border-pink-200 flex items-center justify-between transition-colors duration-300">
          <span className="sm:hidden text-[10.5px] font-semibold uppercase tracking-[0.14em] text-pink-700">
            {isQuoteOnly ? "Devis" : "Choisir"}
          </span>
          <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-700 group-hover:text-pink-700 transition-colors duration-300">
            {ctaText}
          </span>
          <span className="w-6 h-6 sm:w-9 sm:h-9 rounded-full bg-pink-50 border border-pink-200/80 text-pink-600 group-hover:bg-pink-600 group-hover:border-pink-600 group-hover:text-white group-hover:scale-105 group-hover:shadow-md group-hover:shadow-pink-600/25 flex items-center justify-center transition-all duration-300">
            <ArrowRight
              className="w-3 h-3 sm:w-4 sm:h-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function PrestationsCatalog({
  products,
  initialCategory = "all",
}: PrestationsCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>(initialCategory)
  const [sortBy, setSortBy] = useState<SortKey>("default")
  const [isSortOpen, setIsSortOpen] = useState(false)
  const sortRef = useRef<HTMLDivElement>(null)
  const sortTriggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isSortOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSortOpen(false)
        sortTriggerRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isSortOpen])

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ?? "Par gamme"

  const groupedProducts = useMemo(() => {
    const groups: Record<Exclude<CategoryKey, "all">, CatalogService[]> = {
      bouquets: [],
      coffrets: [],
      "sur-mesure": [],
    }
    products.forEach((p) => {
      groups[classifyService(p)].push(p)
    })
    return groups
  }, [products])

  const categoryCounts: Record<CategoryKey, number> = {
    all: products.length,
    bouquets: groupedProducts.bouquets.length,
    coffrets: groupedProducts.coffrets.length,
    "sur-mesure": groupedProducts["sur-mesure"].length,
  }

  const presentGroups = (["bouquets", "coffrets", "sur-mesure"] as const).filter(
    (key) => groupedProducts[key].length > 0
  )

  const availableCategories: CategoryKey[] = ["all", ...presentGroups]
  const hasMultipleCategories = presentGroups.length >= 2

  const handleCategoryChange = (cat: CategoryKey) => {
    setActiveCategory(cat)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      if (cat === "all") {
        url.searchParams.delete("categorie")
      } else {
        url.searchParams.set("categorie", cat)
      }
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`)
    }
  }

  // En vue "all" avec tri par défaut et >= 2 gammes : affichage structuré en sous-collections
  const showGroupedSections =
    activeCategory === "all" && sortBy === "default" && hasMultipleCategories

  const flatFilteredProducts = useMemo(() => {
    const base =
      activeCategory === "all"
        ? [...products]
        : [...groupedProducts[activeCategory]]

    if (sortBy === "price-asc") {
      return base.sort((a, b) => a.price - b.price)
    }
    if (sortBy === "price-desc") {
      return base.sort((a, b) => b.price - a.price)
    }
    return base
  }, [products, groupedProducts, activeCategory, sortBy])

  return (
    <div>
      {/* Barre de filtres + tri discret (sans double bordure horizontale) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 mb-5 sm:mb-8 md:mb-10">
        {hasMultipleCategories ? (
          <div
            role="group"
            aria-label="Filtrer les créations par catégorie"
            className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden -mx-1 px-1 pb-1 sm:pb-0"
            style={{ scrollbarWidth: "none" }}
          >
            {availableCategories.map((cat) => {
              const isSelected = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleCategoryChange(cat)}
                  className={`shrink-0 whitespace-nowrap min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.13em] transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? "bg-pink-600 text-white shadow-sm shadow-pink-600/20"
                      : "bg-white text-stone-600 border border-pink-100 hover:border-pink-300 hover:text-pink-700"
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                  <span
                    className={`ml-1.5 text-[11px] font-normal ${
                      isSelected ? "text-pink-100" : "text-stone-400"
                    }`}
                  >
                    ({categoryCounts[cat]})
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <nav
            aria-label="Accès rapide sur la page"
            className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden"
          >
            <a
              href="#collection"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.14em] bg-pink-600 text-white shadow-sm shadow-pink-600/20"
            >
              Nos créations ({products.length})
            </a>
            <a
              href="#saveurs"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.14em] bg-white text-stone-600 border border-pink-100 hover:border-pink-300 hover:text-pink-700 transition-colors"
            >
              Les saveurs
            </a>
            <a
              href="#sur-mesure"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.14em] bg-white text-stone-600 border border-pink-100 hover:border-pink-300 hover:text-pink-700 transition-colors"
            >
              Sur-mesure et Mariages
            </a>
          </nav>
        )}

        {/* Tri discret par prix (menu déroulant sur-mesure) */}
        <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
          <span id="catalog-sort-label" className="text-xs text-[#6B5B5E] font-light">
            Trier :
          </span>
          <div ref={sortRef} className="relative">
            <button
              ref={sortTriggerRef}
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isSortOpen}
              aria-labelledby="catalog-sort-label"
              onClick={() => setIsSortOpen((open) => !open)}
              className={`min-h-[40px] min-w-[152px] inline-flex items-center justify-between gap-2.5 rounded-full bg-white border pl-4 pr-3.5 text-xs font-medium transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-200 ${
                isSortOpen
                  ? "border-pink-300 ring-2 ring-pink-100/80 text-pink-700 shadow-xs"
                  : "border-pink-100 hover:border-pink-300 text-stone-700 hover:text-stone-900"
              }`}
            >
              <span>{currentSortLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isSortOpen ? "rotate-180 text-pink-600" : "text-[#B84A6F]/80"
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>

            {isSortOpen && (
              <ul
                role="listbox"
                aria-labelledby="catalog-sort-label"
                className="absolute right-0 mt-2 w-48 z-30 rounded-2xl bg-white/95 backdrop-blur-md border border-pink-100/90 p-1.5 shadow-[0_18px_42px_-12px_rgba(24,16,20,0.14),0_4px_12px_-4px_rgba(219,39,119,0.08)] animate-in fade-in zoom-in-95 duration-150"
              >
                {SORT_OPTIONS.map((option) => {
                  const isActive = sortBy === option.value
                  return (
                    <li key={option.value} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onClick={() => {
                          setSortBy(option.value)
                          setIsSortOpen(false)
                        }}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs text-left transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#FDF2F5] text-pink-700 font-semibold"
                            : "text-stone-600 hover:bg-[#FDF7F6] hover:text-stone-900 font-medium"
                        }`}
                      >
                        <span>{option.label}</span>
                        {isActive && (
                          <Check
                            className="w-3.5 h-3.5 text-pink-600 shrink-0"
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* VUE 1 : Catalogue structuré par gammes (Option A1) */}
      {showGroupedSections ? (
        <div className="space-y-9 sm:space-y-14 md:space-y-16">
          {presentGroups.map((groupKey, groupIndex) => {
            const meta = GROUP_META[groupKey]
            const items = groupedProducts[groupKey]

            return (
              <div
                key={groupKey}
                className={groupIndex > 0 ? "pt-8 sm:pt-12 md:pt-14 border-t border-pink-100/80" : ""}
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 sm:gap-2 mb-4 sm:mb-7">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-pink-600/85 block mb-1 sm:mb-1.5">
                      {meta.eyebrow}
                    </span>
                    <h2 className="font-serif text-xl sm:text-3xl text-stone-900 leading-tight">
                      {meta.title}{" "}
                      <span className="font-sans text-xs sm:text-base font-light text-stone-400">
                        ({items.length})
                      </span>
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-500 font-light italic font-serif">
                    {meta.subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:gap-8">
                  {items.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      priority={groupIndex === 0 && index < 3}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : flatFilteredProducts.length > 0 ? (
        /* VUE 2 : Grille continue filtrée ou triée par prix */
        <div>
          <h2 className="sr-only">
            {activeCategory === "all"
              ? "Toutes nos créations triées par tarif"
              : GROUP_META[activeCategory].title}
          </h2>
          {activeCategory !== "all" && (
            <p className="text-xs sm:text-sm text-stone-500 font-serif italic mb-4 sm:mb-6">
              {GROUP_META[activeCategory].subtitle}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:gap-8">
            {flatFilteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 3}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 rounded-[1.75rem] bg-white border border-pink-100/80">
          <p className="font-serif text-xl text-stone-800 mb-2">
            Aucune création dans cette catégorie pour le moment.
          </p>
          <p className="text-sm text-stone-500 font-light mb-6">
            Découvrez l&apos;ensemble de notre collection ou contactez-nous pour du sur-mesure.
          </p>
          <button
            type="button"
            onClick={() => handleCategoryChange("all")}
            className="inline-flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
          >
            Voir toutes les créations
          </button>
        </div>
      )}
    </div>
  )
}
