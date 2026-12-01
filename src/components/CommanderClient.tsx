"use client"

import { useSearchParams } from "next/navigation"
import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Flower2 } from "lucide-react"
import OrderForm, { type AddonOption, type ServiceOption } from "@/components/OrderForm"

interface CommanderClientProps {
  initialServices?: ServiceOption[]
  initialAddons?: AddonOption[]
  initialQueryValue?: string
}

function matchServiceFromParam(
  list: ServiceOption[],
  rawParam: string
): ServiceOption | null {
  const param = rawParam.trim()
  if (!param) return null
  const byId = list.find((s) => s.id === param)
  if (byId) return byId
  const normalized = param.toLowerCase()
  const byName = list.find((s) => s.name.trim().toLowerCase() === normalized)
  return byName || null
}

export function CheckoutSkeleton() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Chargement de votre commande">
      {/* Stepper skeleton */}
      <div className="bg-white/80 rounded-2xl border border-pink-100/80 p-5">
        <div className="h-1.5 w-full bg-pink-100/70 rounded-full mb-4" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-6 bg-stone-100 rounded-full w-32 mx-auto" />
          <div className="h-6 bg-stone-100 rounded-full w-36 mx-auto" />
          <div className="h-6 bg-stone-100 rounded-full w-32 mx-auto" />
        </div>
      </div>

      {/* 2-column checkout skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white rounded-[1.75rem] border border-pink-100/80 p-6 sm:p-8 space-y-6">
          <div className="h-5 w-48 bg-stone-100 rounded-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-32 rounded-2xl bg-stone-50 border border-stone-100" />
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-stone-50 border border-stone-100" />
        </div>

        <div className="hidden lg:block lg:col-span-4 bg-white rounded-[1.75rem] border border-pink-100/80 p-6 space-y-5">
          <div className="flex gap-4">
            <div className="w-24 h-24 rounded-2xl bg-stone-100 flex-shrink-0" />
            <div className="flex-1 space-y-2.5 pt-1">
              <div className="h-3 w-20 bg-pink-100/70 rounded-full" />
              <div className="h-5 w-36 bg-stone-100 rounded-full" />
              <div className="h-4 w-24 bg-stone-100 rounded-full" />
            </div>
          </div>
          <div className="space-y-3 pt-4 border-t border-pink-100/60">
            <div className="h-4 w-full bg-stone-100 rounded-full" />
            <div className="h-4 w-4/5 bg-stone-100 rounded-full" />
            <div className="h-4 w-3/4 bg-stone-100 rounded-full" />
          </div>
          <div className="h-20 rounded-2xl bg-[#FDF7F6]" />
        </div>
      </div>
    </div>
  )
}

export default function CommanderClient({
  initialServices = [],
  initialAddons = [],
  initialQueryValue = "",
}: CommanderClientProps) {
  const searchParams = useSearchParams()
  const urlParam =
    searchParams.get("serviceId") ||
    searchParams.get("service") ||
    searchParams.get("id") ||
    searchParams.get("prestation") ||
    initialQueryValue ||
    ""

  const [services, setServices] = useState<ServiceOption[]>(initialServices)
  const [addons, setAddons] = useState<AddonOption[]>(initialAddons)
  const [fallbackSingle, setFallbackSingle] = useState<ServiceOption | null>(null)
  const [loading, setLoading] = useState(initialServices.length === 0)

  // Resynchroniser si les props SSR changent lors d'une navigation client
  useEffect(() => {
    if (initialServices.length > 0) {
      setServices(initialServices)
    }
  }, [initialServices])

  useEffect(() => {
    if (initialAddons.length > 0) {
      setAddons(initialAddons)
    }
  }, [initialAddons])

  useEffect(() => {
    let cancelled = false

    async function syncCatalog() {
      // Toujours rafraîchir les services et extras actifs sans cache navigateur
      // afin qu'un extra ou un upsell ajouté en admin apparaisse immédiatement.
      let currentServices = services
      try {
        const servicesRes = await fetch("/api/services", { cache: "no-store" })
        if (servicesRes.ok) {
          const fetched: ServiceOption[] = await servicesRes.json()
          if (!cancelled && Array.isArray(fetched) && fetched.length > 0) {
            currentServices = fetched
            setServices(fetched)
          }
        }
      } catch {
        // On garde les données SSR existantes sans bloquer
      }

      // Si un paramètre URL ne correspond à aucun service actif de la liste, tenter le lookup par ID
      if (urlParam && !matchServiceFromParam(currentServices, urlParam)) {
        try {
          const singleRes = await fetch(`/api/services/${encodeURIComponent(urlParam)}`, {
            cache: "no-store",
          })
          if (singleRes.ok) {
            const singleData: ServiceOption = await singleRes.json()
            if (!cancelled && singleData?.id) {
              setFallbackSingle(singleData)
            }
          }
        } catch {
          // Aucun blocage : on retombe simplement sur services[0] avec grille dépliée
        }
      }

      // Chargement secondaire isolé des addons (toujours rafraîchi sans cache)
      try {
        const addonsRes = await fetch("/api/addons", { cache: "no-store" })
        if (addonsRes.ok) {
          const fetchedAddons: AddonOption[] = await addonsRes.json()
          if (!cancelled && Array.isArray(fetchedAddons)) {
            setAddons(fetchedAddons)
          }
        }
      } catch {
        // Jamais bloquant
      }

      if (!cancelled) {
        setLoading(false)
      }
    }

    syncCatalog()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlParam])

  const { selectedService, isPreselected } = useMemo(() => {
    const matched = matchServiceFromParam(services, urlParam)
    if (matched) {
      return { selectedService: matched, isPreselected: true }
    }
    if (fallbackSingle) {
      return { selectedService: fallbackSingle, isPreselected: true }
    }
    if (services.length > 0) {
      // Aucun paramètre ou paramètre introuvable : ne jamais bloquer, ouvrir la grille complète
      return { selectedService: services[0], isPreselected: false }
    }
    return { selectedService: null, isPreselected: false }
  }, [services, urlParam, fallbackSingle])

  if (loading) {
    return <CheckoutSkeleton />
  }

  if (!selectedService) {
    return (
      <div className="bg-white rounded-[2rem] border border-pink-100/90 shadow-sm text-center py-16 px-6 max-w-xl mx-auto">
        <div className="w-14 h-14 rounded-full bg-[#FDF7F6] border border-pink-100 flex items-center justify-center mx-auto mb-5">
          <Flower2 className="w-6 h-6 text-pink-600" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-serif text-stone-900 mb-3">
          Aucune prestation disponible
        </h2>
        <p className="text-stone-500 text-sm sm:text-base font-light mb-8 max-w-md mx-auto">
          Veuillez d&apos;abord choisir un bouquet ou un écrin dans notre carte afin de démarrer votre commande.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Link
            href="/prestations"
            className="group inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] shadow-md shadow-pink-600/20 transition-all"
          >
            <span>Voir la carte</span>
            <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 hover:text-pink-600 px-4 py-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    )
  }

  return (
    <OrderForm
      prestation={selectedService.name}
      prix={selectedService.price}
      image={selectedService.imageUrl || ""}
      services={services}
      addons={addons}
      isPreselected={isPreselected}
    />
  )
}
