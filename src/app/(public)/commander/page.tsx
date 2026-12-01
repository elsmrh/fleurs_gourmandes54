import type { Metadata } from "next"
import { Suspense } from "react"
import { prisma } from "@/lib/prisma"
import PageHeader from "@/components/PageHeader"
import CommanderClient, { CheckoutSkeleton } from "@/components/CommanderClient"
import type { AddonOption, ServiceOption } from "@/components/OrderForm"

export const metadata: Metadata = {
  title: "Commander votre bouquet — Cupcakes Nancy",
  description:
    "Composez et réservez votre bouquet ou écrin de cupcakes floraux faits main à Nancy (54). Choix du format, des parfums et de la date en 3 étapes.",
  alternates: {
    canonical: "/commander",
  },
}

export const dynamic = "force-dynamic"

const UPSELL_SELECT = {
  id: true,
  name: true,
  description: true,
  price: true,
  imageUrl: true,
  badge: true,
  active: true,
} as const

async function loadInitialServices(): Promise<ServiceOption[]> {
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      include: {
        upsellService: {
          select: UPSELL_SELECT,
        },
      },
    })

    return services.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      price: s.price,
      imageUrl: s.imageUrl,
      badge: s.badge,
      active: s.active,
      upsellServiceId: s.upsellServiceId,
      upsellTagline: s.upsellTagline,
      upsellService:
        s.upsellService && s.upsellService.active && s.upsellService.id !== s.id
          ? s.upsellService
          : null,
    }))
  } catch (upsellErr) {
    console.error("[/commander] Failed to load services with upsellService, retrying base query:", upsellErr)
    try {
      const baseServices = await prisma.service.findMany({
        where: { active: true },
        orderBy: { order: "asc" },
      })
      return baseServices.map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        price: s.price,
        imageUrl: s.imageUrl,
        badge: s.badge,
        active: s.active,
        upsellServiceId: null,
        upsellTagline: null,
        upsellService: null,
      }))
    } catch (baseErr) {
      console.error("[/commander] Failed to load base services:", baseErr)
      return []
    }
  }
}

async function loadInitialAddons(): Promise<AddonOption[]> {
  try {
    const addonDelegate = (prisma as unknown as { addon?: typeof prisma.addon }).addon
    if (!addonDelegate || typeof addonDelegate.findMany !== "function") {
      console.error("[/commander] Prisma `addon` delegate unavailable — restart dev server after prisma generate.")
      return []
    }
    const addons = await addonDelegate.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    })
    return addons.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      price: a.price,
      imageUrl: a.imageUrl,
      isActive: a.isActive,
      sortOrder: a.sortOrder,
    }))
  } catch (addonErr) {
    // Requête secondaire isolée : une erreur sur Addon ne doit jamais bloquer /commander
    console.error("[/commander] Failed to load addons:", addonErr)
    return []
  }
}

export default async function CommanderPage({
  searchParams,
}: {
  searchParams: Promise<{
    serviceId?: string
    service?: string
    id?: string
    prestation?: string
  }>
}) {
  const [resolvedParams, initialServices, initialAddons] = await Promise.all([
    searchParams,
    loadInitialServices(),
    loadInitialAddons(),
  ])

  const initialQueryValue =
    resolvedParams?.serviceId ||
    resolvedParams?.service ||
    resolvedParams?.id ||
    resolvedParams?.prestation ||
    ""

  return (
    <div className="flex flex-col bg-[#FDFBF9] selection:bg-pink-200">
      {/* ═══════════════════════════════════════════════════════════
          1. EN-TÊTE ÉDITORIAL CENTRÉ (PageHeader partagé)
      ═══════════════════════════════════════════════════════════ */}
      <PageHeader
        breadcrumbs={[
          { label: "Accueil", href: "/" },
          { label: "La Carte", href: "/prestations" },
          { label: "Commander" },
        ]}
        backLink={{ label: "Retour à la carte", href: "/prestations" }}
        eyebrow="Nancy (54) · Sur commande"
        title="Votre Commande"
        subtitle="Composez votre bouquet ou écrin floral en 3 étapes simples : choix de la création, personnalisation des parfums et réservation de votre date."
        reassuranceText="Devis gratuit confirmé sous 24 à 48h · Aucun paiement en ligne"
        showBottomBorder={true}
      />

      {/* ═══════════════════════════════════════════════════════════
          2. TUNNEL DE COMMANDE 2 COLONNES (sticky-safe : pas d'overflow-hidden)
      ═══════════════════════════════════════════════════════════ */}
      <section className="w-full py-7 sm:py-10 md:py-12 pb-16 md:pb-24">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
          <Suspense fallback={<CheckoutSkeleton />}>
            <CommanderClient
              initialServices={initialServices}
              initialAddons={initialAddons}
              initialQueryValue={initialQueryValue}
            />
          </Suspense>
        </div>
      </section>
    </div>
  )
}
