import { prisma } from "@/lib/prisma"
import FlavorManager from "@/components/admin/FlavorManager"

export default async function ParfumsPage() {
  const flavors = await prisma.flavor.findMany({
    orderBy: { order: "asc" },
  })

  return (
    <div className="space-y-6 max-w-2xl pb-10">
      <div>
        <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-stone-900 tracking-tight">
          Gestion des parfums
        </h1>
        <p className="text-stone-500 text-sm mt-1">
          Les parfums actifs apparaissent dans le formulaire de commande client.
        </p>
      </div>

      <FlavorManager initialFlavors={flavors} />
    </div>
  )
}

