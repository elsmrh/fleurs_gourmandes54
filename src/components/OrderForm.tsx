"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Loader2,
  Flower2,
  X,
  Clock,
  MapPin,
  Calendar as CalendarIcon,
  Sparkles,
  Tag,
  ChevronDown,
  AlertCircle,
  Minus,
  Plus,
  Gift,
  ArrowUpRight,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import OrderDateCalendar from "@/components/OrderDateCalendar"
import ServiceImage from "@/components/ServiceImage"
import { format } from "date-fns"
import { fr } from "date-fns/locale"

export interface UpsellServicePreview {
  id: string
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  badge: string | null
  active?: boolean
}

export interface ServiceOption {
  id: string
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  badge: string | null
  active?: boolean
  upsellServiceId?: string | null
  upsellTagline?: string | null
  upsellService?: UpsellServicePreview | null
}

export interface AddonOption {
  id: string
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  isActive: boolean
  sortOrder: number
}

interface OrderFormProps {
  prestation: string
  prix: number
  image?: string
  services?: ServiceOption[]
  addons?: AddonOption[]
  isPreselected?: boolean
}

interface Flavor {
  id: string
  name: string
}

type ServiceCategory = "bouquets" | "coffrets" | "sur-mesure"

const EVENT_TYPES = [
  "Mariage",
  "Anniversaire",
  "Baptême",
  "Baby Shower",
  "Fête / Soirée",
  "Entreprise",
  "Autre",
]

const FLORAL_PALETTES = [
  {
    name: "Rose poudré et ivoire",
    dots: ["#F4C2C2", "#FDF7F2", "#D47A92"],
  },
  {
    name: "Pastel printanier",
    dots: ["#F8D1D9", "#E5D4F0", "#FCE8C5"],
  },
  {
    name: "Blanc et touches dorées",
    dots: ["#FFFFFF", "#F4EAD5", "#D4AF37"],
  },
  {
    name: "Pêche, corail et crème",
    dots: ["#F7B7A3", "#E8846B", "#FAF1E6"],
  },
  {
    name: "Carte blanche à l'atelier",
    dots: ["#DB2777", "#F9A8D4", "#FCE7F3"],
  },
]

const GROUP_LABELS: Record<ServiceCategory, { title: string; subtitle: string }> = {
  bouquets: {
    title: "Bouquets floraux",
    subtitle: "Emballés en papier fleuriste et ruban",
  },
  coffrets: {
    title: "Écrins et Coffrets",
    subtitle: "Présentés en coffret élégant",
  },
  "sur-mesure": {
    title: "Créations sur-mesure",
    subtitle: "Format personnalisé sur devis",
  },
}

/**
 * Parse une date "YYYY-MM-DD" en heure locale (00:00:00) pour éviter le décalage UTC d'un jour.
 */
function parseLocalDate(dateStr: string): Date {
  const clean = dateStr.split("T")[0]
  return new Date(`${clean}T00:00:00`)
}

/**
 * Extrait le nombre maximum de parfums depuis la description d'une prestation (ex: "2 parfums").
 */
function extractMaxFlavors(description: string | null | undefined): number | null {
  if (!description) return null
  const match = description.match(/(\d+)\s*parfums?/i)
  return match ? parseInt(match[1], 10) : null
}

/**
 * Extrait les caractéristiques clés (cupcakes & parfums) pour un affichage épuré.
 */
function parseServiceSpecs(description: string | null | undefined): {
  cupcakesTag: string | null
  flavorsTag: string | null
  summary: string | null
} {
  if (!description) return { cupcakesTag: null, flavorsTag: null, summary: null }
  const cupcakesMatch = description.match(/(\d+\s*cupcakes?)/i)
  const flavorsMatch = description.match(/(\d+\s*parfums?(?:\s*au\s*choix)?)/i)
  const cupcakesTag = cupcakesMatch ? cupcakesMatch[1] : null
  const flavorsTag = flavorsMatch ? flavorsMatch[1] : null
  const parts = [cupcakesTag, flavorsTag].filter(Boolean)
  return {
    cupcakesTag,
    flavorsTag,
    summary: parts.length > 0 ? parts.join(" · ") : description,
  }
}

function extractCupcakeCount(description: string | null | undefined): number | null {
  if (!description) return null
  const match = description.match(/(\d+)\s*cupcakes?/i)
  return match ? parseInt(match[1], 10) : null
}

function classifyService(
  service: Pick<ServiceOption, "name" | "description" | "badge" | "price">
): ServiceCategory {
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

function formatPrice(amount: number): string {
  const rounded = Math.round(amount * 100) / 100
  if (Number.isInteger(rounded)) return `${rounded} €`
  return `${rounded.toFixed(2).replace(".", ",")} €`
}

export default function OrderForm({
  prestation,
  prix,
  image,
  services: initialServices,
  addons: initialAddons,
  isPreselected = false,
}: OrderFormProps) {
  const formTopRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [orderId, setOrderId] = useState("")
  const [submittedTotal, setSubmittedTotal] = useState<number | null>(null)
  const [submittedAddons, setSubmittedAddons] = useState<{ name: string; price: number }[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [mobileRecapOpen, setMobileRecapOpen] = useState(false)

  // Sélecteur de création replié par défaut si un produit valide arrive via l'URL, déplié sinon
  const [isCatalogOpen, setIsCatalogOpen] = useState(!isPreselected)

  useEffect(() => {
    setIsCatalogOpen(!isPreselected)
  }, [isPreselected])

  // Initialisation immédiate des métadonnées si initialServices est déjà fourni
  const initialMatched = initialServices?.find((s) => s.name === prestation)

  // Catalogue dynamique des prestations depuis la DB
  const [availableServices, setAvailableServices] = useState<ServiceOption[]>(initialServices || [])
  const [selectedServiceName, setSelectedServiceName] = useState<string>(prestation)
  const [selectedServicePrice, setSelectedServicePrice] = useState<number>(prix)
  const [selectedServiceImage, setSelectedServiceImage] = useState<string | null>(
    image || initialMatched?.imageUrl || null
  )
  const [selectedServiceDesc, setSelectedServiceDesc] = useState<string | null>(
    initialMatched?.description ?? null
  )
  const [maxFlavors, setMaxFlavors] = useState<number | null>(
    extractMaxFlavors(initialMatched?.description)
  )

  // Extras / Options cadeaux depuis la DB
  const [availableAddons, setAvailableAddons] = useState<AddonOption[]>(initialAddons || [])
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([])

  // Promo
  const [promoCodeInput, setPromoCodeInput] = useState("")
  const [promoError, setPromoError] = useState("")
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string
    type: string
    value: number
  } | null>(null)
  const [isCheckingPromo, setIsCheckingPromo] = useState(false)

  // Parfums, couleurs & disponibilités depuis la DB
  const [availableFlavors, setAvailableFlavors] = useState<Flavor[]>([])
  const [selectedFlavors, setSelectedFlavors] = useState<string[]>([])
  const [selectedPalette, setSelectedPalette] = useState<string>("")
  const [blockedDates, setBlockedDates] = useState<string[]>([])
  const [minNoticeHours, setMinNoticeHours] = useState(48)

  // Synchroniser si les props parentes changent
  useEffect(() => {
    setSelectedServiceName(prestation)
    setSelectedServicePrice(prix)
    if (image) setSelectedServiceImage(image)
  }, [prestation, prix, image])

  useEffect(() => {
    if (Array.isArray(initialAddons) && initialAddons.length > 0) {
      setAvailableAddons(initialAddons)
    }
  }, [initialAddons])

  useEffect(() => {
    // 1. Paramètres globaux (MIN_NOTICE_HOURS / min_notice_hours)
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const rawNotice = data?.MIN_NOTICE_HOURS ?? data?.min_notice_hours
        if (rawNotice) {
          const parsed = parseInt(String(rawNotice), 10)
          if (!Number.isNaN(parsed) && parsed >= 0) {
            setMinNoticeHours(parsed)
          }
        }
      })
      .catch(() => {})

    // 2. Parfums actifs
    fetch("/api/flavors", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAvailableFlavors(data)
      })
      .catch(() => {})

    // 3. Dates bloquées / complètes
    fetch("/api/availabilities", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setBlockedDates(data)
      })
      .catch(() => {})

    // 4. Prestations actives depuis la DB (avec upsellService)
    fetch("/api/services", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: ServiceOption[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setAvailableServices(data)
          const matched = data.find((s) => s.name === prestation)
          if (matched) {
            setSelectedServicePrice(matched.price)
            setSelectedServiceDesc(matched.description)
            setMaxFlavors(extractMaxFlavors(matched.description))
            if (matched.imageUrl && !image) {
              setSelectedServiceImage(matched.imageUrl)
            }
          }
        }
      })
      .catch(() => {})

    // 5. Extras / Options cadeaux actifs depuis la DB (toujours rafraîchi sans cache)
    fetch("/api/addons", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: AddonOption[]) => {
        if (Array.isArray(data)) setAvailableAddons(data)
      })
      .catch(() => {})
  }, [prestation, image])

  // Rafraîchit également les extras dès l'arrivée sur l'Étape 2 (utile si ajoutés en admin dans un autre onglet)
  useEffect(() => {
    if (step !== 2) return
    let cancelled = false
    fetch("/api/addons", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AddonOption[] | null) => {
        if (!cancelled && Array.isArray(data)) {
          setAvailableAddons(data)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [step])

  // Changement de prestation dynamique
  const handleSelectService = (srv: ServiceOption, collapseAfter = true) => {
    setSelectedServiceName(srv.name)
    setSelectedServicePrice(srv.price)
    setSelectedServiceImage(srv.imageUrl)
    setSelectedServiceDesc(srv.description)
    const newMax = extractMaxFlavors(srv.description)
    setMaxFlavors(newMax)
    if (newMax !== null && selectedFlavors.length > newMax) {
      setSelectedFlavors((prev) => prev.slice(0, newMax))
    }
    setErrors((prev) => ({ ...prev, prestation: "" }))
    if (collapseAfter) {
      setIsCatalogOpen(false)
    }
  }

  // Toggle d'un extra / option cadeau
  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    )
  }

  // Création courante complète (avec ses métadonnées & upsell)
  const currentService = useMemo(
    () => availableServices.find((s) => s.name === selectedServiceName) || null,
    [availableServices, selectedServiceName]
  )

  // Résolution de l'upsell configuré en admin (actif et différent du produit courant)
  const upsellOffer = useMemo(() => {
    if (!currentService) return null
    const targetFromList = currentService.upsellServiceId
      ? availableServices.find((s) => s.id === currentService.upsellServiceId)
      : null
    const candidate = targetFromList || currentService.upsellService
    if (!candidate) return null
    if (candidate.id === currentService.id) return null
    if (candidate.active === false) return null

    const fullTarget: ServiceOption = targetFromList || {
      id: candidate.id,
      name: candidate.name,
      description: candidate.description,
      price: candidate.price,
      imageUrl: candidate.imageUrl,
      badge: candidate.badge,
    }

    const priceDelta = fullTarget.price - selectedServicePrice
    const currentCupcakes = extractCupcakeCount(currentService.description)
    const targetCupcakes = extractCupcakeCount(fullTarget.description)
    const cupcakeDiff =
      currentCupcakes !== null && targetCupcakes !== null && targetCupcakes > currentCupcakes
        ? targetCupcakes - currentCupcakes
        : null
    const targetSpecs = parseServiceSpecs(fullTarget.description)

    const fallbackTagline = cupcakeDiff
      ? `+${cupcakeDiff} cupcakes pour un rendu encore plus généreux${targetSpecs.flavorsTag ? ` · ${targetSpecs.flavorsTag}` : ""}`
      : targetSpecs.summary
        ? `Passez au format supérieur : ${targetSpecs.summary}`
        : "Un format supérieur encore plus généreux pour sublimer votre événement."

    return {
      service: fullTarget,
      tagline: currentService.upsellTagline?.trim() || fallbackTagline,
      priceDelta,
    }
  }, [availableServices, currentService, selectedServicePrice])

  // Groupes de créations pour l'étape 1 (Bouquets vs Écrins)
  const groupedServices = useMemo(() => {
    const order: ServiceCategory[] = ["bouquets", "coffrets", "sur-mesure"]
    return order
      .map((cat) => ({
        key: cat,
        ...GROUP_LABELS[cat],
        items: availableServices.filter((s) => classifyService(s) === cat),
      }))
      .filter((g) => g.items.length > 0)
  }, [availableServices])

  // Données du formulaire
  const [form, setForm] = useState({
    quantity: 1,
    eventDate: "",
    eventType: "",
    flavors: "",
    allergies: "",
    message: "",
    notes: "",
    firstName: "",
    lastName: "",
    customerEmail: "",
    customerPhone: "",
  })

  const update = (field: keyof typeof form, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: "" }))
  }

  // Extras sélectionnés & totaux dynamiques
  const selectedAddons = useMemo(
    () => availableAddons.filter((a) => selectedAddonIds.includes(a.id)),
    [availableAddons, selectedAddonIds]
  )
  const baseTotal = selectedServicePrice * form.quantity
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0)
  const total = baseTotal + addonsTotal
  const discountedTotal = appliedPromo
    ? appliedPromo.type === "PERCENTAGE"
      ? Math.max(0, total * (1 - appliedPromo.value / 100))
      : Math.max(0, total - appliedPromo.value)
    : total
  const discountAmount = Math.max(0, total - discountedTotal)

  const selectedSpecs = parseServiceSpecs(selectedServiceDesc)
  const selectedIsCoffret = currentService
    ? classifyService(currentService) === "coffrets"
    : classifyService({
        name: selectedServiceName,
        description: selectedServiceDesc,
        badge: null,
        price: selectedServicePrice,
      }) === "coffrets"

  const allChosenFlavors = [
    ...selectedFlavors,
    ...(form.flavors.trim() ? [form.flavors.trim()] : []),
  ]
  const noticeLabel =
    minNoticeHours >= 24 && minNoticeHours % 24 === 0
      ? `${minNoticeHours / 24} jour${minNoticeHours / 24 > 1 ? "s" : ""} (${minNoticeHours}h)`
      : `${minNoticeHours}h`
  const formattedEventDate = form.eventDate
    ? format(parseLocalDate(form.eventDate), "EEEE d MMMM yyyy", { locale: fr })
    : ""
  const shortEventDate = form.eventDate
    ? format(parseLocalDate(form.eventDate), "d MMMM yyyy", { locale: fr })
    : ""

  const scrollToTopOfTunnel = () => {
    if (formTopRef.current) {
      const y = formTopRef.current.getBoundingClientRect().top + window.scrollY - 104
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" })
    }
  }

  // Validation Étape 1 (dynamique avec minNoticeHours + heure locale T00:00:00)
  const validateStep1 = () => {
    const errs: Record<string, string> = {}
    if (!selectedServiceName) {
      errs.prestation = "Veuillez sélectionner une création."
    }
    if (!form.eventDate) {
      errs.eventDate = "Veuillez choisir une date souhaitée dans le calendrier."
    } else {
      const chosen = parseLocalDate(form.eventDate)
      const minDate = new Date()
      minDate.setHours(minDate.getHours() + minNoticeHours)
      minDate.setHours(0, 0, 0, 0)

      if (Number.isNaN(chosen.getTime())) {
        errs.eventDate = "Date invalide."
      } else if (chosen < minDate) {
        errs.eventDate = `La date doit être réservée au moins ${noticeLabel} à l'avance.`
      } else if (blockedDates.includes(form.eventDate)) {
        errs.eventDate = "Cette date est complète ou fermée, merci d'en choisir une autre."
      }
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Validation Étape 2 : bloque si aucun parfum n'est sélectionné et affiche l'erreur inline
  const validateStep2 = () => {
    const errs: Record<string, string> = {}
    if (selectedFlavors.length === 0 && form.flavors.trim() === "") {
      errs.flavors = "Veuillez sélectionner au moins un parfum pour composer votre création."
    } else if (maxFlavors !== null && selectedFlavors.length > maxFlavors) {
      errs.flavors = `Vous pouvez choisir au maximum ${maxFlavors} parfum(s) pour cette création.`
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Validation Étape 3
  const validateStep3 = () => {
    const errs: Record<string, string> = {}
    if (!form.firstName || form.firstName.trim().length < 2) {
      errs.firstName = "Veuillez indiquer votre prénom."
    }
    if (!form.lastName || form.lastName.trim().length < 2) {
      errs.lastName = "Veuillez indiquer votre nom."
    }
    if (!form.customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) {
      errs.customerEmail = "Adresse email invalide."
    }
    if (!form.customerPhone || form.customerPhone.trim().length < 8) {
      errs.customerPhone = "Numéro de téléphone invalide."
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setStep((s) => Math.min(s + 1, 3))
    scrollToTopOfTunnel()
  }

  const prevStep = () => {
    setErrors({})
    setStep((s) => Math.max(s - 1, 1))
    scrollToTopOfTunnel()
  }

  const handleApplyPromo = async () => {
    if (!promoCodeInput.trim()) return
    setIsCheckingPromo(true)
    setPromoError("")
    try {
      const res = await fetch("/api/promo/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCodeInput.trim() }),
      })
      const data = await res.json()
      if (res.ok) {
        setAppliedPromo(data)
      } else {
        setPromoError(data.error || "Code promo invalide ou expiré.")
      }
    } catch {
      setPromoError("Erreur lors de la vérification du code.")
    } finally {
      setIsCheckingPromo(false)
    }
  }

  const handleSubmit = async () => {
    if (!validateStep3()) return
    setIsSubmitting(true)
    setErrors((prev) => ({ ...prev, submit: "" }))

    const promoCodeName = appliedPromo?.code
    const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim()
    const combinedNotes = [
      selectedPalette ? `Nuances florales : ${selectedPalette}` : "",
      form.notes.trim(),
    ]
      .filter(Boolean)
      .join(" — ")

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prestationName: selectedServiceName,
          quantity: form.quantity,
          eventDate: form.eventDate,
          eventType: form.eventType || undefined,
          flavors: allChosenFlavors.join(", ") || undefined,
          allergies: form.allergies.trim() || undefined,
          message: form.message.trim() || undefined,
          notes: combinedNotes || undefined,
          customerName: fullName,
          customerEmail: form.customerEmail.trim(),
          customerPhone: form.customerPhone.trim(),
          addonIds: selectedAddonIds,
          promoCode: promoCodeName,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setOrderId(data.orderId)
        setSubmittedTotal(typeof data.total === "number" ? data.total : discountedTotal)
        setSubmittedAddons(
          Array.isArray(data.addons)
            ? data.addons
            : selectedAddons.map((a) => ({ name: a.name, price: a.price }))
        )
        setIsSuccess(true)
        scrollToTopOfTunnel()
      } else {
        setErrors({
          submit:
            data.error ||
            "Une erreur est survenue lors de la validation. Veuillez vérifier vos informations.",
        })
      }
    } catch {
      setErrors({ submit: "Une erreur réseau est survenue. Veuillez réessayer." })
    } finally {
      setIsSubmitting(false)
    }
  }

  // ═══════════════════════════════════════════════════════════
  // ÉCRAN DE CONFIRMATION
  // ═══════════════════════════════════════════════════════════
  if (isSuccess) {
    const finalConfirmedTotal = submittedTotal ?? discountedTotal
    return (
      <div
        ref={formTopRef}
        className="relative overflow-hidden bg-white rounded-[2rem] border border-pink-100/90 shadow-[0_20px_50px_-24px_rgba(219,39,119,0.16)] max-w-2xl mx-auto px-6 py-12 sm:px-12 sm:py-16 text-center"
      >
        <div
          aria-hidden="true"
          className="absolute inset-3.5 rounded-[1.5rem] border border-pink-100/60 pointer-events-none"
        />

        <div className="relative z-10">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200/80 flex items-center justify-center mx-auto mb-6">
            <Check className="w-8 h-8 text-emerald-600" strokeWidth={2} aria-hidden="true" />
          </div>

          <span className="inline-block text-pink-600/85 uppercase tracking-[0.35em] text-[11px] font-bold mb-2.5">
            Demande enregistrée
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif text-stone-900 mb-3">
            Merci {form.firstName.trim()} !
          </h2>
          <p className="text-base text-stone-600 font-light max-w-md mx-auto">
            Votre demande pour{" "}
            <strong className="font-medium text-pink-700">{selectedServiceName}</strong> a bien été
            transmise à l&apos;atelier.
          </p>
          <p className="text-sm text-stone-500 font-light mt-2 mb-8 max-w-md mx-auto">
            Vous recevrez votre devis personnalisé par email sous{" "}
            <strong className="font-medium text-stone-700">24 à 48 heures</strong>.
          </p>

          <div className="bg-[#FDFBF9] rounded-2xl p-5 sm:p-6 max-w-md mx-auto mb-8 border border-pink-100/80 text-left">
            <div className="flex items-center gap-3.5 pb-4 mb-4 border-b border-pink-100/70">
              <div className="relative w-14 h-14 aspect-square rounded-xl overflow-hidden border border-pink-100 bg-[#FDF7F6] flex-shrink-0">
                <ServiceImage
                  src={selectedServiceImage}
                  alt={selectedServiceName}
                  sizes="56px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="font-serif text-base text-stone-900 leading-snug">
                  {selectedServiceName}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Quantité : {form.quantity} · {formatPrice(selectedServicePrice)} / unité
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-stone-500">Date souhaitée</span>
                <span className="font-medium text-stone-900 text-right capitalize">
                  {shortEventDate}
                </span>
              </div>
              {form.eventType && (
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Événement</span>
                  <span className="font-medium text-stone-900 text-right">{form.eventType}</span>
                </div>
              )}
              {allChosenFlavors.length > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Parfums</span>
                  <span className="font-medium text-stone-900 text-right">
                    {allChosenFlavors.join(", ")}
                  </span>
                </div>
              )}
              {selectedPalette && (
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Nuances</span>
                  <span className="font-medium text-stone-900 text-right">{selectedPalette}</span>
                </div>
              )}
              {submittedAddons.length > 0 && (
                <div className="pt-2.5 border-t border-pink-100/70 space-y-1.5">
                  <span className="text-xs font-medium text-stone-500 block">Options et extras</span>
                  {submittedAddons.map((addon, idx) => (
                    <div key={`${addon.name}-${idx}`} className="flex justify-between gap-4 text-xs">
                      <span className="text-stone-700">+ {addon.name}</span>
                      <span className="font-medium text-stone-900">+{formatPrice(addon.price)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between items-baseline border-t border-pink-100/80 pt-3 mt-3">
                <span className="font-medium text-stone-800">Prix indicatif</span>
                <span className="font-serif text-xl font-semibold text-pink-600">
                  {formatPrice(finalConfirmedTotal)}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-stone-400 mb-7">
            Référence de demande : <span className="font-mono text-stone-600">{orderId}</span>
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Link
              href="/"
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] shadow-md shadow-pink-600/20 transition-all"
            >
              <span>Retour à l&apos;accueil</span>
              <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
            <Link
              href="/prestations"
              className="w-full sm:w-auto inline-flex items-center justify-center bg-white hover:bg-[#FDF7F6] text-stone-700 border border-pink-200/80 rounded-full px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
            >
              Voir la carte
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════
  // STEPPER DATA
  // ═══════════════════════════════════════════════════════════
  const steps = [
    { num: 1, label: "Prestation", hint: "Création et date" },
    { num: 2, label: "Personnalisation", hint: "Parfums et options" },
    { num: 3, label: "Coordonnées", hint: "Validation et devis" },
  ]
  const progressPercent = (step / steps.length) * 100

  const renderServiceCard = (srv: ServiceOption) => {
    const isCurrent = srv.name === selectedServiceName
    const specs = parseServiceSpecs(srv.description)
    const isCoffret = classifyService(srv) === "coffrets"
    const altText = isCoffret
      ? `${srv.name} — Écrin de cupcakes floraux Fleurs Gourmandes 54`
      : `${srv.name} — Bouquet de cupcakes floraux Fleurs Gourmandes 54`

    return (
      <button
        key={srv.id}
        type="button"
        onClick={() => handleSelectService(srv, true)}
        aria-pressed={isCurrent}
        className={`group relative flex h-full w-full items-center justify-between gap-3.5 text-left rounded-2xl border p-4 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 ${
          isCurrent
            ? "border-pink-600 bg-[#FDF7F6] shadow-[0_8px_24px_-12px_rgba(219,39,119,0.3)] ring-1 ring-pink-500/25"
            : "border-stone-200/90 bg-white hover:border-pink-300 hover:bg-[#FDFBF9]"
        }`}
      >
        {/* Colonne gauche : badge/label, titre complet, specs, prix + mention Sélectionné */}
        <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch">
          <div>
            <div className="min-h-[22px] mb-1.5 flex items-center">
              {srv.badge ? (
                <span className="inline-flex items-center rounded-full bg-pink-50 border border-pink-200/80 text-pink-700 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider leading-tight">
                  {srv.badge}
                </span>
              ) : (
                <span className="text-[10px] font-medium uppercase tracking-widest text-stone-400">
                  {isCoffret ? "Écrin" : "Bouquet"}
                </span>
              )}
            </div>

            {/* Nom complet : zéro truncate */}
            <span className="block font-serif text-[16px] text-stone-900 font-medium leading-snug">
              {srv.name}
            </span>

            {/* Format cupcakes / parfums */}
            {specs.summary && (
              <span className="block text-xs text-stone-500 font-light leading-relaxed mt-1">
                {specs.summary}
              </span>
            )}
          </div>

          {/* Prix */}
          <div className="mt-auto pt-3 flex items-center">
            <span className="font-serif text-lg font-semibold text-pink-600 leading-none">
              {srv.price > 0 ? formatPrice(srv.price) : "Sur devis"}
            </span>
          </div>
        </div>

        {/* Colonne droite : miniature carrée + indicateur de sélection */}
        <div className="relative shrink-0">
          <div className="relative w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-xl overflow-hidden border border-pink-100/80 bg-[#FDF7F6]">
            <ServiceImage
              src={srv.imageUrl}
              alt={altText}
              sizes="96px"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>

          <span
            aria-hidden="true"
            className={`absolute -top-1.5 -right-1.5 z-10 w-5 h-5 rounded-full ring-2 ring-white flex items-center justify-center transition-colors ${
              isCurrent
                ? "bg-pink-600 text-white shadow-xs"
                : "border border-stone-200 bg-white group-hover:border-pink-300"
            }`}
          >
            {isCurrent && <Check className="w-3 h-3" strokeWidth={2.5} />}
          </span>
        </div>
      </button>
    )
  }

  return (
    <div ref={formTopRef} className="space-y-6 lg:space-y-8">
      {/* ═══════════════════════════════════════════════════════════
          STEPPER DE PROGRESSION (3 ÉTAPES)
      ═══════════════════════════════════════════════════════════ */}
      <nav
        aria-label="Étapes de votre commande"
        className="bg-white rounded-2xl border border-pink-100/90 shadow-[0_6px_24px_-16px_rgba(28,25,23,0.08)] px-4 py-4 sm:px-6 sm:py-5"
      >
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-3.5">
          {steps.map((s) => {
            const isCompleted = step > s.num
            const isActive = step === s.num
            const canClickBack = isCompleted

            return (
              <button
                key={s.num}
                type="button"
                disabled={!canClickBack}
                onClick={() => {
                  if (canClickBack) {
                    setErrors({})
                    setStep(s.num)
                  }
                }}
                aria-current={isActive ? "step" : undefined}
                className={`flex items-center justify-center sm:justify-start gap-2.5 text-left rounded-xl px-2 py-1 transition-colors ${
                  canClickBack ? "cursor-pointer hover:bg-[#FDF7F6]" : "cursor-default"
                }`}
              >
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 transition-all duration-300 ${
                    isCompleted
                      ? "bg-pink-100 text-pink-700 border border-pink-200"
                      : isActive
                        ? "bg-pink-600 text-white shadow-sm shadow-pink-600/30"
                        : "bg-stone-100 text-stone-400"
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : s.num}
                </span>
                <span className="min-w-0">
                  <span
                    className={`block text-xs sm:text-sm leading-tight truncate ${
                      isActive
                        ? "text-stone-900 font-semibold"
                        : isCompleted
                          ? "text-pink-700 font-medium"
                          : "text-stone-400 font-normal"
                    }`}
                  >
                    {s.label}
                  </span>
                  <span className="hidden md:block text-[11px] text-stone-400 font-light mt-0.5">
                    {s.hint}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Barre de progression fine */}
        <div className="h-1 w-full bg-pink-100/80 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-pink-500 to-pink-600 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════════════
          RÉCAPITULATIF COMPACT MOBILE (< lg uniquement)
      ═══════════════════════════════════════════════════════════ */}
      <div className="lg:hidden bg-white rounded-2xl border border-pink-100/90 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileRecapOpen((open) => !open)}
          aria-expanded={mobileRecapOpen}
          className="w-full p-3.5 flex items-center gap-3.5 text-left"
        >
          <div className="relative w-14 h-14 aspect-square rounded-xl overflow-hidden border border-pink-100 bg-[#FDF7F6] flex-shrink-0">
            <ServiceImage
              src={selectedServiceImage}
              alt={selectedServiceName}
              sizes="56px"
              className="object-cover"
            />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-pink-600">
              Votre sélection · ×{form.quantity}
              {selectedAddons.length > 0 && ` · +${selectedAddons.length} opt.`}
            </p>
            <p className="font-serif text-base text-stone-900 leading-snug truncate">
              {selectedServiceName}
            </p>
            <p className="text-xs text-stone-500 truncate mt-0.5">
              {shortEventDate ? `Pour le ${shortEventDate}` : "Date à choisir"}
            </p>
          </div>

          <div className="text-right flex-shrink-0 pl-2">
            {appliedPromo && total > 0 && (
              <p className="text-[11px] text-stone-400 line-through">{formatPrice(total)}</p>
            )}
            <p className="font-serif text-lg font-semibold text-pink-600">
              {selectedServicePrice > 0 || addonsTotal > 0
                ? formatPrice(discountedTotal)
                : "Sur devis"}
            </p>
            <span className="inline-flex items-center gap-0.5 text-[10px] text-stone-400 uppercase tracking-wider">
              Détails
              <ChevronDown
                className={`w-3 h-3 transition-transform ${mobileRecapOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </span>
          </div>
        </button>

        {mobileRecapOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-pink-100/70 bg-[#FDFBF9] space-y-2 text-xs text-stone-600">
            {selectedSpecs.summary && (
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Format</span>
                <span className="font-medium text-stone-800 text-right">{selectedSpecs.summary}</span>
              </div>
            )}
            {form.eventType && (
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Événement</span>
                <span className="font-medium text-stone-800 text-right">{form.eventType}</span>
              </div>
            )}
            {allChosenFlavors.length > 0 && (
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Parfums</span>
                <span className="font-medium text-stone-800 text-right">
                  {allChosenFlavors.join(", ")}
                </span>
              </div>
            )}
            {selectedPalette && (
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Nuances</span>
                <span className="font-medium text-stone-800 text-right">{selectedPalette}</span>
              </div>
            )}
            {selectedAddons.length > 0 && (
              <div className="pt-1.5 border-t border-pink-100/60 space-y-1">
                {selectedAddons.map((addon) => (
                  <div key={addon.id} className="flex justify-between gap-3">
                    <span className="text-stone-500">+ {addon.name}</span>
                    <span className="font-medium text-stone-800">+{formatPrice(addon.price)}</span>
                  </div>
                ))}
              </div>
            )}
            {appliedPromo && (
              <div className="flex justify-between gap-3 text-emerald-700">
                <span>Code {appliedPromo.code}</span>
                <span className="font-semibold">−{formatPrice(discountAmount)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════
          GRILLE CHECKOUT 2 COLONNES (PC : 8 / 4 STICKY)
      ═══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ═══ COLONNE GAUCHE : FORMULAIRE ACTIF (lg:col-span-8) ═══ */}
        <div className="lg:col-span-8 bg-white rounded-[1.75rem] border border-pink-100/90 shadow-[0_14px_40px_-24px_rgba(28,25,23,0.1)] p-5 sm:p-8 md:p-10">
          {/* ─── ÉTAPE 1 : PRESTATION & DATE ─── */}
          {step === 1 && (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div className="border-b border-pink-100/70 pb-5">
                <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-pink-600/85">
                  Étape 1 sur 3
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-stone-900 mt-1">
                  {isCatalogOpen
                    ? "Choisissez votre création et votre date"
                    : "Votre création et date de retrait"}
                </h2>
              </div>

              {/* A. Sélecteur de création repliable conditionnel + B. Upsell en 1 clic */}
              {availableServices.length > 0 && (
                <div className="space-y-4">
                  {/* Vue repliée : carte récapitulative élégante + bouton "Changer de création" */}
                  {!isCatalogOpen ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-stone-800">
                          Création sélectionnée
                        </span>
                        {availableServices.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setIsCatalogOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-pink-200/90 bg-white hover:bg-[#FDF7F6] hover:border-pink-300 px-3.5 py-1.5 text-xs font-semibold text-pink-700 transition-colors"
                          >
                            <span>Changer de création</span>
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-pink-200/90 bg-[#FDF7F6]/70 p-4 sm:p-5">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="relative w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-xl overflow-hidden border border-pink-100 bg-white shrink-0 shadow-2xs">
                            <ServiceImage
                              src={selectedServiceImage}
                              alt={
                                selectedIsCoffret
                                  ? `${selectedServiceName} — Écrin de cupcakes floraux Fleurs Gourmandes 54`
                                  : `${selectedServiceName} — Bouquet de cupcakes floraux Fleurs Gourmandes 54`
                              }
                              sizes="96px"
                              className="object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              {currentService?.badge ? (
                                <span className="inline-flex items-center rounded-full bg-pink-50 border border-pink-200/80 text-pink-700 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                                  {currentService.badge}
                                </span>
                              ) : (
                                <span className="text-[10px] font-medium uppercase tracking-widest text-stone-400">
                                  {selectedIsCoffret ? "Écrin" : "Bouquet"}
                                </span>
                              )}
                            </div>
                            <h3 className="font-serif text-lg sm:text-xl text-stone-900 leading-snug">
                              {selectedServiceName}
                            </h3>
                            {selectedSpecs.summary && (
                              <p className="text-xs sm:text-sm text-stone-500 font-light mt-0.5">
                                {selectedSpecs.summary}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 border-pink-100 pt-3 sm:pt-0 sm:pl-4 sm:border-l sm:border-pink-100/90 shrink-0">
                          <span className="text-[10px] uppercase tracking-widest text-stone-400">
                            Tarif unitaire
                          </span>
                          <span className="font-serif text-xl sm:text-2xl font-semibold text-pink-600">
                            {selectedServicePrice > 0 ? formatPrice(selectedServicePrice) : "Sur devis"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Vue dépliée : grille complète séparée par gammes avec miniatures à droite */
                    <div className="space-y-5 animate-in fade-in duration-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <label className="text-sm font-semibold text-stone-800">
                            Choisissez votre création
                          </label>
                          <span className="text-xs text-stone-500 font-light">
                            {availableServices.length} création{availableServices.length > 1 ? "s" : ""} disponible{availableServices.length > 1 ? "s" : ""}
                          </span>
                        </div>

                        {selectedServiceName && (
                          <button
                            type="button"
                            onClick={() => setIsCatalogOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white hover:border-pink-200 hover:bg-[#FDF7F6] px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-pink-700 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Fermer</span>
                          </button>
                        )}
                      </div>

                      {groupedServices.length > 1 ? (
                        <div className="space-y-6">
                          {groupedServices.map((group) => (
                            <div key={group.key} className="space-y-3">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h3 className="font-serif text-lg text-stone-900 flex items-center gap-2">
                                  <span>{group.title}</span>
                                  <span className="text-xs font-sans font-medium text-pink-600 bg-pink-50 border border-pink-100 rounded-full px-2 py-0.5">
                                    {group.items.length}
                                  </span>
                                </h3>
                                <span className="text-xs text-stone-500 font-light">
                                  {group.subtitle}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
                                {group.items.map(renderServiceCard)}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
                          {availableServices.map(renderServiceCard)}
                        </div>
                      )}
                    </div>
                  )}

                  {/* B. Encart Montée en gamme en 1 clic (True Upsell configuré en admin) */}
                  {upsellOffer && (
                    <div className="rounded-2xl border border-pink-200/80 bg-gradient-to-r from-[#FDF7F6] via-[#FFF9F8] to-[#FDF7F6] p-4 sm:p-5 transition-all">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-pink-600 mb-3">
                        <Sparkles className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                        <span>Envie d&apos;encore plus de générosité ?</span>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden border border-pink-100 bg-white shrink-0">
                            <ServiceImage
                              src={upsellOffer.service.imageUrl}
                              alt={`${upsellOffer.service.name} — Fleurs Gourmandes 54`}
                              sizes="80px"
                              className="object-cover"
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-serif text-base sm:text-lg text-stone-900 font-medium leading-snug">
                                {upsellOffer.service.name}
                              </span>
                              {upsellOffer.priceDelta > 0 && (
                                <span className="inline-flex items-center rounded-full bg-white border border-pink-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-pink-700">
                                  +{formatPrice(upsellOffer.priceDelta)} / unité
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-[13px] text-stone-600 font-light mt-1 leading-relaxed">
                              {upsellOffer.tagline}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectService(upsellOffer.service, true)}
                          className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-white hover:bg-pink-600 text-pink-700 hover:text-white border border-pink-200 hover:border-pink-600 px-4 py-2.5 text-xs font-semibold tracking-wide shadow-2xs transition-all duration-200"
                        >
                          <span>Passer à ce format</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}

                  {errors.prestation && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3"
                    >
                      <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>{errors.prestation}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Séparateur */}
              <div className="border-t border-pink-100/70" />

              {/* Date de l'événement / retrait souhaitée (pleine largeur → 2 mois côte à côte sur PC ≥ 620px) */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-stone-800">
                  Date de l&apos;événement / retrait souhaitée <span className="text-pink-600">*</span>
                </label>

                <OrderDateCalendar
                  selectedDate={form.eventDate ? parseLocalDate(form.eventDate) : undefined}
                  onSelectDate={(date) =>
                    update("eventDate", date ? format(date, "yyyy-MM-dd") : "")
                  }
                  minNoticeHours={minNoticeHours}
                  blockedDates={blockedDates}
                  hasError={Boolean(errors.eventDate)}
                />

                {errors.eventDate && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl px-3.5 py-2.5"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <span>{errors.eventDate}</span>
                  </div>
                )}
              </div>

              {/* Séparateur */}
              <div className="border-t border-pink-100/70" />

              {/* Bloc 1 — Quantité (barre horizontale compacte, zéro vide vertical) */}
              <div className="space-y-6">
                <div className="rounded-2xl border border-pink-100/80 bg-[#FDFBF9]/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <span className="block text-sm font-semibold text-stone-800">Quantité</span>
                    <span className="block text-xs text-stone-500 font-light mt-0.5">
                      {selectedServicePrice > 0
                        ? `${formatPrice(selectedServicePrice)} / unité`
                        : "Tarif établi sur devis"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 sm:gap-7">
                    {/* Stepper pilule parfaitement centré */}
                    <div className="inline-flex items-center gap-1 rounded-full border border-pink-200/80 bg-white p-1 shadow-xs">
                      <button
                        type="button"
                        aria-label="Diminuer la quantité"
                        disabled={form.quantity <= 1}
                        onClick={() => update("quantity", Math.max(1, form.quantity - 1))}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-stone-600 hover:bg-pink-50 hover:text-pink-600 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-stone-600 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
                      </button>

                      <span
                        aria-live="polite"
                        className="min-w-[2.5rem] text-center font-sans text-base font-semibold leading-none tabular-nums text-stone-900 select-none"
                      >
                        {form.quantity}
                      </span>

                      <button
                        type="button"
                        aria-label="Augmenter la quantité"
                        onClick={() => update("quantity", form.quantity + 1)}
                        className="w-9 h-9 rounded-full flex items-center justify-center bg-pink-50/70 text-pink-700 hover:bg-pink-100/80 hover:text-pink-700 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-right min-w-[84px]">
                      <span className="block text-[11px] uppercase tracking-wider text-stone-400">
                        Sous-total
                      </span>
                      <span className="font-serif text-xl font-semibold text-pink-600 leading-tight">
                        {selectedServicePrice > 0 ? formatPrice(baseTotal) : "Sur devis"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bloc 2 — Type d'événement (pleine largeur, 1 à 2 lignes max sur PC) */}
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <label className="text-sm font-semibold text-stone-800">
                      Type d&apos;événement
                    </label>
                    <span className="text-xs text-stone-400 font-light">Optionnel</span>
                  </div>

                  <div className="rounded-2xl border border-pink-100/80 bg-[#FDFBF9]/70 p-5">
                    <div
                      className="flex flex-wrap gap-2.5"
                      role="group"
                      aria-label="Type d'événement"
                    >
                      {EVENT_TYPES.map((type) => {
                        const isSelected = form.eventType === type
                        return (
                          <button
                            key={type}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => update("eventType", isSelected ? "" : type)}
                            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 border ${
                              isSelected
                                ? "bg-pink-600 text-white border-pink-600 shadow-sm shadow-pink-600/20"
                                : "bg-white border-stone-200/90 text-stone-700 hover:border-pink-300 hover:bg-pink-50/50 hover:text-pink-700"
                            }`}
                          >
                            {type}
                          </button>
                        )
                      })}
                    </div>
                    <p className="text-xs text-stone-500 font-light mt-3.5 leading-relaxed">
                      Indiquer l&apos;occasion nous aide à adapter l&apos;harmonie florale et le ruban de présentation.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── ÉTAPE 2 : PERSONNALISATION & EXTRAS ─── */}
          {step === 2 && (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div className="border-b border-pink-100/70 pb-5">
                <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-pink-600/85">
                  Étape 2 sur 3
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-stone-900 mt-1">
                  Personnalisez vos parfums et nuances
                </h2>
              </div>

              {/* Sélection des parfums en cartes aérées */}
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-stone-800">
                    Parfums souhaités <span className="text-pink-600">*</span>
                  </label>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-pink-700 bg-pink-50 border border-pink-100 rounded-full px-3 py-1">
                    {selectedFlavors.length}
                    {maxFlavors ? ` / ${maxFlavors}` : ""} sélectionné
                    {selectedFlavors.length > 1 ? "s" : ""}
                  </span>
                </div>

                {availableFlavors.length > 0 ? (
                  <div
                    className="grid grid-cols-2 sm:grid-cols-3 gap-3"
                    role="group"
                    aria-label="Choix des parfums"
                  >
                    {availableFlavors.map((flavor) => {
                      const isSelected = selectedFlavors.includes(flavor.name)
                      const isLimitReached =
                        !isSelected && maxFlavors !== null && selectedFlavors.length >= maxFlavors

                      return (
                        <button
                          key={flavor.id}
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`Parfum ${flavor.name}${isSelected ? " (sélectionné)" : ""}`}
                          onClick={() => {
                            if (isSelected) {
                              setErrors((prev) => ({ ...prev, flavors: "" }))
                              setSelectedFlavors((prev) => prev.filter((f) => f !== flavor.name))
                              return
                            }
                            if (maxFlavors !== null && selectedFlavors.length >= maxFlavors) {
                              setErrors((prev) => ({
                                ...prev,
                                flavors: `Vous pouvez choisir au maximum ${maxFlavors} parfum(s) pour cette création.`,
                              }))
                              return
                            }
                            setErrors((prev) => ({ ...prev, flavors: "" }))
                            setSelectedFlavors((prev) => [...prev, flavor.name])
                          }}
                          className={`group flex items-center justify-between gap-3 min-h-[56px] text-left rounded-2xl border px-4 py-3.5 transition-all duration-200 ${
                            isSelected
                              ? "border-pink-600 bg-[#FDF7F6] shadow-xs ring-1 ring-pink-500/20"
                              : isLimitReached
                                ? "border-stone-200/70 bg-stone-50/70 text-stone-400 opacity-70 hover:border-pink-200"
                                : "border-stone-200/90 bg-white hover:border-pink-300 hover:bg-[#FDFBF9]"
                          }`}
                        >
                          <span
                            className={`font-serif text-sm sm:text-[15px] leading-snug ${
                              isSelected
                                ? "text-stone-900 font-medium"
                                : isLimitReached
                                  ? "text-stone-400"
                                  : "text-stone-800"
                            }`}
                          >
                            {flavor.name}
                          </span>

                          <span
                            aria-hidden="true"
                            className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                              isSelected
                                ? "bg-pink-600 text-white"
                                : "border border-stone-200 bg-white group-hover:border-pink-300"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" strokeWidth={2.5} />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-stone-500 italic">Chargement des parfums...</p>
                )}

                <Input
                  aria-label="Autre parfum personnalisé"
                  value={form.flavors}
                  onChange={(e) => update("flavors", e.target.value)}
                  placeholder="Un autre parfum en tête ? Précisez-le ici (optionnel)..."
                  className="bg-[#FDFBF9] border-stone-200 focus:bg-white focus:border-pink-400 focus-visible:ring-pink-300 rounded-xl px-4 h-12 text-sm"
                />

                {errors.flavors && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <span>{errors.flavors}</span>
                  </div>
                )}
              </div>

              {/* Nuances florales (palette de couleurs optionnelle) */}
              <div className="space-y-3 pt-2 border-t border-pink-100/70">
                <div className="flex items-baseline justify-between gap-2 pt-3">
                  <label className="text-sm font-semibold text-stone-800">
                    Nuances florales souhaitées
                  </label>
                  <span className="text-xs text-stone-400 font-light">Optionnel</span>
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
                  role="group"
                  aria-label="Nuances florales"
                >
                  {FLORAL_PALETTES.map((palette) => {
                    const isSelected = selectedPalette === palette.name
                    return (
                      <button
                        key={palette.name}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedPalette((prev) =>
                            prev === palette.name ? "" : palette.name
                          )
                        }
                        className={`flex items-center gap-3 text-left rounded-xl border px-3.5 py-3 transition-all duration-200 ${
                          isSelected
                            ? "border-pink-600 bg-[#FDF7F6] text-stone-900 ring-1 ring-pink-500/20"
                            : "border-stone-200/90 bg-white text-stone-700 hover:border-pink-300 hover:bg-[#FDFBF9]"
                        }`}
                      >
                        <span className="flex -space-x-1.5 flex-shrink-0" aria-hidden="true">
                          {palette.dots.map((hex) => (
                            <span
                              key={hex}
                              className="w-4 h-4 rounded-full border border-stone-200/80 shadow-2xs"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                        <span className="text-xs sm:text-[13px] font-medium leading-tight">
                          {palette.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* C. Extras / Options cadeaux cochables (Cross-sell dynamique depuis /admin) */}
              {availableAddons.length > 0 && (
                <div className="space-y-4 rounded-2xl border border-pink-100/90 bg-[#FDF7F6]/60 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="text-sm font-semibold text-stone-800 flex items-center gap-2">
                        <Gift className="w-4 h-4 text-pink-600" aria-hidden="true" />
                        <span>Sublimer votre création (optionnel)</span>
                      </label>
                      <p className="text-xs text-stone-500 font-light mt-0.5">
                        Ajoutez une attention délicate pour parfaire votre cadeau.
                      </p>
                    </div>
                    {selectedAddons.length > 0 && (
                      <span className="inline-flex items-center rounded-full bg-white border border-pink-200 px-3 py-1 text-xs font-semibold text-pink-700">
                        +{formatPrice(addonsTotal)}
                      </span>
                    )}
                  </div>

                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                    role="group"
                    aria-label="Options cadeaux et extras"
                  >
                    {availableAddons.map((addon) => {
                      const isChecked = selectedAddonIds.includes(addon.id)
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          aria-pressed={isChecked}
                          onClick={() => toggleAddon(addon.id)}
                          className={`group relative flex h-full w-full items-center gap-3.5 text-left rounded-2xl border p-3.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 ${
                            isChecked
                              ? "border-pink-600 bg-[#FDF7F6] shadow-[0_6px_20px_-12px_rgba(219,39,119,0.28)] ring-1 ring-pink-500/20"
                              : "border-stone-200/90 bg-white hover:border-pink-300 hover:bg-[#FDFBF9]"
                          }`}
                        >
                          {/* Miniature photo ou icône cadeau discrète */}
                          <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-pink-100/80 bg-[#FDF7F6] shrink-0 flex items-center justify-center">
                            {addon.imageUrl ? (
                              <ServiceImage
                                src={addon.imageUrl}
                                alt={`${addon.name} — Option Fleurs Gourmandes 54`}
                                sizes="64px"
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <Gift
                                className="w-6 h-6 text-pink-500/80"
                                strokeWidth={1.6}
                                aria-hidden="true"
                              />
                            )}
                          </div>

                          {/* Infos option */}
                          <div className="flex-1 min-w-0 pr-6">
                            <span className="block font-serif text-[15px] text-stone-900 font-medium leading-snug">
                              {addon.name}
                            </span>
                            {addon.description && (
                              <span className="block text-xs text-stone-500 font-light leading-relaxed mt-0.5 line-clamp-2">
                                {addon.description}
                              </span>
                            )}
                            <span className="inline-block mt-1.5 text-xs font-semibold text-pink-600">
                              +{formatPrice(addon.price)}
                            </span>
                          </div>

                          {/* Pastille coche */}
                          <span
                            aria-hidden="true"
                            className={`absolute top-3.5 right-3.5 w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                              isChecked
                                ? "bg-pink-600 text-white shadow-xs"
                                : "border border-stone-200 bg-white group-hover:border-pink-300"
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3" strokeWidth={2.5} />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Message sur la création */}
              <div className="space-y-2 pt-2 border-t border-pink-100/70">
                <div className="flex items-baseline justify-between gap-2 pt-3">
                  <label htmlFor="message" className="text-sm font-semibold text-stone-800">
                    Message à inscrire sur la carte / création
                  </label>
                  <span className="text-xs text-stone-400 font-light">Optionnel</span>
                </div>
                <Input
                  id="message"
                  value={form.message}
                  onChange={(e) => update("message", e.target.value)}
                  placeholder='Ex : "Joyeux anniversaire Sophie !"'
                  className="bg-[#FDFBF9] border-stone-200 focus:bg-white focus:border-pink-400 focus-visible:ring-pink-300 rounded-xl px-4 h-12 text-sm"
                />
              </div>

              {/* Allergies & Notes côte à côte sur desktop */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="allergies" className="text-sm font-semibold text-stone-800">
                      Allergies à signaler
                    </label>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 bg-rose-50 border border-rose-100 rounded-full px-2 py-0.5">
                      Important
                    </span>
                  </div>
                  <textarea
                    id="allergies"
                    value={form.allergies}
                    onChange={(e) => update("allergies", e.target.value)}
                    placeholder="Ex : Gluten, lactose, fruits à coque, œufs..."
                    rows={3}
                    className="w-full bg-[#FDFBF9] border border-stone-200 focus:bg-white focus:border-pink-400 focus:ring-2 focus:ring-pink-200/80 rounded-xl px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 resize-none focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="notes" className="text-sm font-semibold text-stone-800">
                      Notes et inspirations
                    </label>
                    <span className="text-xs text-stone-400 font-light">Optionnel</span>
                  </div>
                  <textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    placeholder="Thème particulier, horaire de retrait souhaité, livraison..."
                    rows={3}
                    className="w-full bg-[#FDFBF9] border border-stone-200 focus:bg-white focus:border-pink-400 focus:ring-2 focus:ring-pink-200/80 rounded-xl px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 resize-none focus:outline-none transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ─── ÉTAPE 3 : COORDONNÉES & VALIDATION ─── */}
          {step === 3 && (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div className="border-b border-pink-100/70 pb-5">
                <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-pink-600/85">
                  Étape 3 sur 3
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-stone-900 mt-1">
                  Vos coordonnées
                </h2>
                <p className="text-sm text-stone-500 font-light mt-1">
                  Ces informations nous permettent de vous transmettre votre devis personnalisé et de convenir du créneau de retrait.
                </p>
              </div>

              {/* Grille 2 colonnes desktop : Prénom / Nom puis Email / Téléphone */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label htmlFor="firstName" className="text-sm font-semibold text-stone-800">
                    Prénom <span className="text-pink-600">*</span>
                  </label>
                  <Input
                    id="firstName"
                    autoComplete="given-name"
                    value={form.firstName}
                    onChange={(e) => update("firstName", e.target.value)}
                    placeholder="Camille"
                    aria-invalid={Boolean(errors.firstName)}
                    className={`bg-[#FDFBF9] focus:bg-white rounded-xl px-4 h-12 text-sm ${
                      errors.firstName
                        ? "border-red-300 focus:border-red-400"
                        : "border-stone-200 focus:border-pink-400 focus-visible:ring-pink-300"
                    }`}
                  />
                  {errors.firstName && (
                    <p className="text-xs text-red-600 font-medium">{errors.firstName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="lastName" className="text-sm font-semibold text-stone-800">
                    Nom <span className="text-pink-600">*</span>
                  </label>
                  <Input
                    id="lastName"
                    autoComplete="family-name"
                    value={form.lastName}
                    onChange={(e) => update("lastName", e.target.value)}
                    placeholder="Laurent"
                    aria-invalid={Boolean(errors.lastName)}
                    className={`bg-[#FDFBF9] focus:bg-white rounded-xl px-4 h-12 text-sm ${
                      errors.lastName
                        ? "border-red-300 focus:border-red-400"
                        : "border-stone-200 focus:border-pink-400 focus-visible:ring-pink-300"
                    }`}
                  />
                  {errors.lastName && (
                    <p className="text-xs text-red-600 font-medium">{errors.lastName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="customerEmail" className="text-sm font-semibold text-stone-800">
                    Adresse email <span className="text-pink-600">*</span>
                  </label>
                  <Input
                    id="customerEmail"
                    type="email"
                    autoComplete="email"
                    value={form.customerEmail}
                    onChange={(e) => update("customerEmail", e.target.value)}
                    placeholder="vous@exemple.com"
                    aria-invalid={Boolean(errors.customerEmail)}
                    className={`bg-[#FDFBF9] focus:bg-white rounded-xl px-4 h-12 text-sm ${
                      errors.customerEmail
                        ? "border-red-300 focus:border-red-400"
                        : "border-stone-200 focus:border-pink-400 focus-visible:ring-pink-300"
                    }`}
                  />
                  {errors.customerEmail && (
                    <p className="text-xs text-red-600 font-medium">{errors.customerEmail}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="customerPhone" className="text-sm font-semibold text-stone-800">
                    Téléphone <span className="text-pink-600">*</span>
                  </label>
                  <Input
                    id="customerPhone"
                    type="tel"
                    autoComplete="tel"
                    value={form.customerPhone}
                    onChange={(e) => update("customerPhone", e.target.value)}
                    placeholder="06 12 34 56 78"
                    aria-invalid={Boolean(errors.customerPhone)}
                    className={`bg-[#FDFBF9] focus:bg-white rounded-xl px-4 h-12 text-sm ${
                      errors.customerPhone
                        ? "border-red-300 focus:border-red-400"
                        : "border-stone-200 focus:border-pink-400 focus-visible:ring-pink-300"
                    }`}
                  />
                  {errors.customerPhone && (
                    <p className="text-xs text-red-600 font-medium">{errors.customerPhone}</p>
                  )}
                </div>
              </div>

              {/* Code promotionnel */}
              <div className="bg-[#FDFBF9] rounded-2xl border border-pink-100/90 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                  <Tag className="w-4 h-4 text-pink-600" aria-hidden="true" />
                  <span>Code promotionnel</span>
                  <span className="text-xs font-light text-stone-400">(optionnel)</span>
                </div>

                {!appliedPromo ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <Input
                      type="text"
                      aria-label="Code promotionnel"
                      placeholder="Saisissez votre code promo"
                      value={promoCodeInput}
                      onChange={(e) => {
                        setPromoCodeInput(e.target.value.toUpperCase())
                        setPromoError("")
                      }}
                      className="flex-1 bg-white border-stone-200 focus:border-pink-400 focus-visible:ring-pink-300 rounded-xl px-4 h-11 uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={isCheckingPromo || !promoCodeInput.trim()}
                      className="h-11 px-6 rounded-xl bg-stone-900 hover:bg-pink-600 text-white text-xs font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
                    >
                      {isCheckingPromo ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        "Appliquer"
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 bg-emerald-50/80 text-emerald-800 px-4 py-3 rounded-xl border border-emerald-200/70">
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
                      </span>
                      <span>
                        Code <strong className="tracking-wide">{appliedPromo.code}</strong> appliqué (−
                        {formatPrice(discountAmount)})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null)
                        setPromoCodeInput("")
                      }}
                      className="text-emerald-700/70 hover:text-red-600 text-[11px] font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" /> Retirer
                    </button>
                  </div>
                )}

                {promoError && <p className="text-xs text-red-600 font-medium">{promoError}</p>}
              </div>

              {/* Récapitulatif final mobile avant envoi (sur PC il est déjà visible en sticky à droite) */}
              <div className="lg:hidden bg-[#FDF7F6]/70 rounded-2xl border border-pink-100/90 p-5 space-y-2.5 text-sm">
                <p className="font-serif text-base text-stone-900 pb-2 border-b border-pink-100">
                  Vérifiez votre demande
                </p>
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500">Création</span>
                  <span className="font-medium text-stone-900 text-right">
                    {selectedServiceName} ×{form.quantity}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500">Date</span>
                  <span className="font-medium text-stone-900 text-right capitalize">
                    {shortEventDate || "Non sélectionnée"}
                  </span>
                </div>
                {allChosenFlavors.length > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-stone-500">Parfums</span>
                    <span className="font-medium text-stone-900 text-right">
                      {allChosenFlavors.join(", ")}
                    </span>
                  </div>
                )}
                {selectedAddons.length > 0 && (
                  <div className="pt-2 border-t border-pink-100 space-y-1">
                    {selectedAddons.map((addon) => (
                      <div key={addon.id} className="flex justify-between gap-3 text-xs">
                        <span className="text-stone-600">+ {addon.name}</span>
                        <span className="font-medium text-stone-900">
                          +{formatPrice(addon.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-2.5 border-t border-pink-100">
                  <span className="font-medium text-stone-800">Prix indicatif</span>
                  <span className="font-serif text-xl font-semibold text-pink-600">
                    {formatPrice(discountedTotal)}
                  </span>
                </div>
              </div>

              {/* Mention devis / règlement */}
              <div className="bg-[#FDF7F6]/80 border border-pink-100/80 rounded-xl px-4 py-3.5 text-xs text-stone-600 leading-relaxed">
                Le prix final vous sera confirmé dans votre devis personnalisé envoyé sous{" "}
                <strong className="font-medium text-stone-800">24 à 48h</strong>. Le règlement s&apos;effectue lors du retrait à l&apos;atelier.
              </div>

              {errors.submit && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>{errors.submit}</span>
                </div>
              )}
            </div>
          )}

          {/* ═══ BARRE DE NAVIGATION BAS DE FORMULAIRE ═══ */}
          <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center mt-9 pt-7 border-t border-pink-100/80 gap-3.5">
            {step > 1 ? (
              <button
                type="button"
                onClick={prevStep}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-stone-200 bg-white hover:border-pink-200 hover:bg-[#FDF7F6] text-stone-700 hover:text-pink-700 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-all"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Retour</span>
              </button>
            ) : (
              <Link
                href="/prestations"
                className="inline-flex items-center justify-center gap-2 text-xs font-medium text-stone-500 hover:text-pink-600 py-2.5 sm:py-0 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Revenir à la carte</span>
              </Link>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={nextStep}
                className="group inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-2.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 sm:hover:-translate-y-0.5 transition-all duration-300"
              >
                <span>Continuer</span>
                <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
                  <ArrowRight
                    className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="group inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-2.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 sm:hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                <span>{isSubmitting ? "Envoi en cours..." : "Envoyer ma demande"}</span>
                <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight
                      className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* ═══ COLONNE DROITE : RÉCAPITULATIF STICKY TEMPS RÉEL (lg:col-span-4) ═══ */}
        <aside
          aria-label="Récapitulatif de votre commande"
          className="hidden lg:block lg:col-span-4 lg:sticky lg:top-28"
        >
          <div className="bg-white rounded-[1.75rem] border border-pink-100/90 shadow-[0_14px_40px_-20px_rgba(219,39,119,0.14)] overflow-hidden">
            {/* En-tête produit avec visuel aspect-square + fallback ServiceImage */}
            <div className="bg-gradient-to-b from-[#FDF7F6] to-white px-6 pt-6 pb-5 border-b border-pink-100/70">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-pink-600/85">
                  Récapitulatif
                </span>
                <span className="text-[11px] text-stone-400 font-medium">Étape {step}/3</span>
              </div>

              <div className="flex items-start gap-4">
                <div className="relative w-24 h-24 aspect-square rounded-2xl overflow-hidden border border-pink-100/90 bg-[#FDF7F6] shadow-xs flex-shrink-0">
                  <ServiceImage
                    src={selectedServiceImage}
                    alt={`${selectedServiceName} — Fleurs Gourmandes 54`}
                    sizes="96px"
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  <h3 className="font-serif text-lg text-stone-900 leading-snug">
                    {selectedServiceName}
                  </h3>
                  {selectedSpecs.summary && (
                    <p className="text-xs text-stone-500 font-light mt-1 leading-relaxed">
                      {selectedSpecs.summary}
                    </p>
                  )}
                  <p className="text-sm font-serif font-semibold text-pink-600 mt-2">
                    {selectedServicePrice > 0
                      ? `${formatPrice(selectedServicePrice)} / unité`
                      : "Sur devis"}
                  </p>
                </div>
              </div>
            </div>

            {/* Détails mis à jour en temps réel */}
            <div className="px-6 py-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-stone-500">Quantité</span>
                <span className="font-medium text-stone-900">× {form.quantity}</span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-stone-500 inline-flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" />
                  <span>Date</span>
                </span>
                {formattedEventDate ? (
                  <span className="font-medium text-stone-900 text-right capitalize">
                    {shortEventDate}
                  </span>
                ) : (
                  <span className="text-xs italic text-stone-400">À sélectionner</span>
                )}
              </div>

              {form.eventType && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Événement</span>
                  <span className="font-medium text-stone-900">{form.eventType}</span>
                </div>
              )}

              {/* Parfums (dès sélection en étape 2) */}
              {(allChosenFlavors.length > 0 || step >= 2) && (
                <div className="pt-2.5 border-t border-pink-100/60 space-y-2">
                  <span className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" />
                    <span>Parfums</span>
                  </span>
                  {allChosenFlavors.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {allChosenFlavors.map((flav) => (
                        <span
                          key={flav}
                          className="inline-flex items-center rounded-full bg-[#FDF7F6] border border-pink-100 px-2.5 py-1 text-xs text-stone-800"
                        >
                          <span>{flav}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs italic text-stone-400">Aucun parfum choisi</p>
                  )}
                </div>
              )}

              {/* Extras cochés en temps réel */}
              {selectedAddons.length > 0 && (
                <div className="pt-2.5 border-t border-pink-100/60 space-y-1.5">
                  <span className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" />
                    <span>Options et extras</span>
                  </span>
                  {selectedAddons.map((addon) => (
                    <div key={addon.id} className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-stone-700 truncate">{addon.name}</span>
                      <span className="font-semibold text-pink-600 shrink-0">
                        +{formatPrice(addon.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {selectedPalette && (
                <div className="flex items-start justify-between gap-3 pt-1">
                  <span className="text-stone-500">Nuances</span>
                  <span className="font-medium text-stone-900 text-right text-xs">
                    {selectedPalette}
                  </span>
                </div>
              )}

              {form.message.trim() && (
                <div className="flex items-start justify-between gap-3 pt-1">
                  <span className="text-stone-500">Message</span>
                  <span className="italic text-stone-700 text-right text-xs line-clamp-2 max-w-[180px]">
                    &laquo; {form.message.trim()} &raquo;
                  </span>
                </div>
              )}

              {form.allergies.trim() && (
                <div className="flex items-start justify-between gap-3 pt-1">
                  <span className="text-rose-600 font-medium">Allergies</span>
                  <span className="text-rose-700 text-right text-xs line-clamp-2 max-w-[180px]">
                    {form.allergies.trim()}
                  </span>
                </div>
              )}

              {appliedPromo && (
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-pink-100/60 text-emerald-700">
                  <span className="text-xs font-medium">Code {appliedPromo.code}</span>
                  <span className="font-semibold text-sm">−{formatPrice(discountAmount)}</span>
                </div>
              )}
            </div>

            {/* Bloc Total mis en avant */}
            <div className="mx-6 mb-5 rounded-2xl bg-[#FDF7F6] border border-pink-100/90 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-stone-800">Total indicatif</span>
                <div className="text-right">
                  {appliedPromo && total > 0 && (
                    <span className="block text-xs text-stone-400 line-through">
                      {formatPrice(total)}
                    </span>
                  )}
                  <span className="font-serif text-2xl font-semibold text-pink-600">
                    {selectedServicePrice > 0 || addonsTotal > 0
                      ? formatPrice(discountedTotal)
                      : "Sur devis"}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-stone-500 font-light mt-1.5">
                Devis confirmé par email sous 24 à 48h · Sans avance en ligne
              </p>
            </div>

            {/* 3 lignes discrètes de réassurance */}
            <div className="px-6 pb-6 space-y-2.5 text-xs text-stone-600">
              <div className="flex items-center gap-2.5">
                <Flower2
                  className="w-4 h-4 text-pink-600 flex-shrink-0"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span>Fait main à Nancy (54)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock
                  className="w-4 h-4 text-pink-600 flex-shrink-0"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span>Commande {minNoticeHours}h à l&apos;avance minimum</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin
                  className="w-4 h-4 text-pink-600 flex-shrink-0"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span>Retrait sur RDV · livraison sur devis</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
