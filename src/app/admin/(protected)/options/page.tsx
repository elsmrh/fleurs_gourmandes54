import { prisma } from "@/lib/prisma"
import AddonManager from "@/components/admin/AddonManager"

export const dynamic = "force-dynamic"

export default async function AdminOptionsPage() {
  const addons = await prisma.addon.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  })

  const serializedAddons = addons.map((a) => ({
    id: a.id,
    name: a.name,
    description: a.description || "",
    price: a.price,
    imageUrl: a.imageUrl || "",
    isActive: a.isActive,
    sortOrder: a.sortOrder,
  }))

  return (
    <div className="space-y-6 max-w-5xl pb-10">
      <div>
        <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-stone-900 tracking-tight">
          Options et extras cadeaux
        </h1>
        <p className="text-stone-500 text-sm mt-1">
          Gérez les options additionnelles proposées à l&apos;étape 2 de la commande (carte calligraphiée, topper, emballage cadeau…).
        </p>
      </div>

      <AddonManager initialAddons={serializedAddons} />
    </div>
  )
}
