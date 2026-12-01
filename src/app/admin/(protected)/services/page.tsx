import { prisma } from "@/lib/prisma"
import ServiceManager from "@/components/admin/ServiceManager"

export const dynamic = "force-dynamic"

export default async function AdminServicesPage() {
  const services = await prisma.service.findMany({
    orderBy: { order: "asc" },
    include: {
      upsellService: {
        select: { id: true, name: true, price: true, active: true },
      },
    },
  })

  const serializedServices = services.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description || "",
    price: s.price,
    imageUrl: s.imageUrl || "",
    badge: s.badge || "",
    active: s.active,
    order: s.order,
    upsellServiceId: s.upsellServiceId || "",
    upsellTagline: s.upsellTagline || "",
    upsellService: s.upsellService,
  }))

  return (
    <div className="space-y-6 max-w-5xl pb-10">
      <div>
        <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-stone-900 tracking-tight">
          Vos créations et prestations
        </h1>
        <p className="text-stone-500 text-sm mt-1">
          Gérez vos bouquets, écrins et suggestions de montée en gamme. Les 3 premiers (actifs) apparaîtront sur la page d&apos;accueil.
        </p>
      </div>

      <ServiceManager initialServices={serializedServices} />
    </div>
  )
}
