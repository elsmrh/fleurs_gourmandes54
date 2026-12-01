import { Fragment } from "react"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { ArrowRight, Search, ChevronLeft, ChevronRight } from "lucide-react"
import OrderFilters from "@/components/admin/OrderFilters"
import { QuickStatusSelect } from "@/components/admin/StatusActions"
import { calculateBookingTotal } from "@/lib/orders"

const PAGE_SIZE = 10

/** "2026-11-30" → Date UTC à minuit (les dates d'événement sont stockées ainsi). */
function parseDay(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(`${value}T00:00:00.000Z`)
  return isNaN(d.getTime()) ? null : d
}

export default async function CommandesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string; sort?: string; dateStart?: string; dateEnd?: string }>
}) {
  const params = await searchParams
  const statusFilter = params.status || "ALL"
  const search = params.q || ""
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1)
  const sort = params.sort || "created_desc"

  // Par défaut : toutes les dates (sinon une commande pour un événement dans 3 mois
  // était invisible). Le filtre par mois reste disponible dans les filtres.
  const dateStart = params.dateStart || ""
  const dateEnd = params.dateEnd || ""
  const startDay = parseDay(dateStart)
  const endDay = parseDay(dateEnd)
  // Fin de période inclusive : on prend tout ce qui est avant le lendemain minuit
  const endExclusive = endDay ? new Date(endDay.getTime() + 24 * 60 * 60 * 1000) : null

  // Base where clause (everything EXCEPT status) for the tabs counts
  const baseWhere = {
    ...(search ? {
      OR: [
        { customerName: { contains: search, mode: "insensitive" as any } },
        { customerEmail: { contains: search, mode: "insensitive" as any } },
        { prestationName: { contains: search, mode: "insensitive" as any } },
      ]
    } : {}),
    ...(startDay || endExclusive ? {
      eventDate: {
        ...(startDay ? { gte: startDay } : {}),
        ...(endExclusive ? { lt: endExclusive } : {}),
      }
    } : {})
  }

  // Final where clause including status for the actual list
  const where = {
    ...baseWhere,
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
  }

  // Build order by
  let orderBy = {}
  if (sort === "event_asc") orderBy = { eventDate: "asc" }
  else if (sort === "event_desc") orderBy = { eventDate: "desc" }
  else orderBy = { createdAt: "desc" }

  // Fetch data
  const totalItems = await prisma.booking.count({ where })
  const totalPages = Math.ceil(totalItems / PAGE_SIZE)

  const bookings = await prisma.booking.findMany({
    where,
    orderBy,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { addons: true },
  })

  // Fetch counts for tabs using baseWhere so it reflects current month/search but ignores the active tab
  const counts = await prisma.booking.groupBy({
    by: ["status"],
    where: baseWhere,
    _count: true,
  })
  const countMap: Record<string, number> = { ALL: 0 }
  counts.forEach(c => {
    countMap[c.status] = c._count
    countMap["ALL"] = (countMap["ALL"] || 0) + c._count
  })

  const filters = [
    { key: "ALL", label: "Toutes" },
    { key: "PENDING", label: "En attente" },
    { key: "DEVIS_SENT", label: "Devis envoyé" },
    { key: "CONFIRMED", label: "Confirmées" },
    { key: "CANCELLED", label: "Annulées" },
  ]

  const buildUrl = (updates: Record<string, string | null>) => {
    const p = new URLSearchParams()
    if (statusFilter !== "ALL") p.set("status", statusFilter)
    if (search) p.set("q", search)
    if (sort !== "created_desc") p.set("sort", sort)
    if (dateStart) p.set("dateStart", dateStart)
    if (dateEnd) p.set("dateEnd", dateEnd)
    if (page > 1) p.set("page", page.toString())

    Object.entries(updates).forEach(([k, v]) => {
      if (v === null) p.delete(k)
      else p.set(k, v)
    })
    
    return `/admin/commandes?${p.toString()}`
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-stone-900 tracking-tight">
            Commandes
          </h1>
          <p className="text-stone-500 text-sm mt-1 tabular-nums">
            {totalItems} commande{totalItems > 1 ? "s" : ""} au total
          </p>
        </div>
      </div>

      <OrderFilters />

      {/* Status filters (segmented pills) */}
      <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto bg-[#F5EEF0]/80 p-1 rounded-xl border border-[#EFE4E6]/80 scrollbar-hide">
        {filters.map(f => {
          const isActive = statusFilter === f.key
          return (
            <Link
              key={f.key}
              href={buildUrl({ status: f.key, page: "1" })}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                isActive
                  ? "bg-white text-stone-900 shadow-[0_1px_3px_rgba(24,16,20,0.08)]"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span>{f.label}</span>
              {countMap[f.key] > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? f.key === "PENDING"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-[#FDF2F5] text-pink-700"
                      : "bg-white/70 text-stone-500"
                  }`}
                >
                  {countMap[f.key]}
                </span>
              )}
            </Link>
          )
        })}
      </div>

      {bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EFE4E6] text-center py-16 px-4 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
          <div className="w-12 h-12 bg-[#FDF7F6] border border-[#F2E7E9] rounded-2xl flex items-center justify-center mx-auto mb-3.5">
            <Search className="w-5 h-5 text-stone-400" />
          </div>
          <p className="text-base font-semibold text-stone-900 mb-1">Aucune commande</p>
          <p className="text-sm text-stone-500">
            Nous n&apos;avons trouvé aucune commande correspondant à ces filtres.
          </p>
          {(search || dateStart || dateEnd || statusFilter !== "ALL") && (
            <Link
              href="/admin/commandes"
              className="inline-block mt-4 text-xs font-medium text-pink-700 hover:text-pink-800 bg-[#FDF2F5] hover:bg-pink-100/70 border border-pink-100 px-4 py-2 rounded-xl transition-colors"
            >
              Effacer les filtres
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Vue Mobile (Cartes) */}
          <div className="md:hidden flex flex-col gap-5">
            {Object.entries(
              bookings.reduce((acc, booking) => {
                const monthYear = booking.eventDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
                if (!acc[monthYear]) acc[monthYear] = []
                acc[monthYear].push(booking)
                return acc
              }, {} as Record<string, typeof bookings>)
            ).map(([monthYear, monthBookings]) => (
              <div key={monthYear} className="flex flex-col gap-3">
                <h3 className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em] ml-1">
                  {monthYear}
                </h3>
                {monthBookings.map(booking => {
                  const total = calculateBookingTotal(booking)
                  return (
                    <div
                      key={booking.id}
                      className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03)]"
                    >
                      <div className="flex justify-between items-start gap-3 p-4 pb-0">
                        <Link href={`/admin/commandes/${booking.id}`} className="min-w-0 flex-1">
                          <div className="font-semibold text-stone-900 truncate">{booking.customerName}</div>
                          <div className="text-stone-400 text-xs mt-0.5 capitalize tabular-nums">
                            {booking.eventDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </Link>
                        <QuickStatusSelect bookingId={booking.id} currentStatus={booking.status} customerName={booking.customerName} />
                      </div>
                      
                      <Link
                        href={`/admin/commandes/${booking.id}`}
                        className="flex justify-between items-end mx-4 pb-4 pt-3 mt-3 border-t border-[#F3ECEE] active:opacity-70 transition-opacity"
                      >
                        <div>
                          <div className="font-medium text-stone-800 text-sm">{booking.prestationName}</div>
                          <div className="text-stone-400 text-xs mt-0.5 tabular-nums">Quantité : {booking.quantity}</div>
                        </div>
                        <div className="font-semibold text-stone-900 text-base tabular-nums">
                          {total.toFixed(0)} €
                        </div>
                      </Link>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>

          {/* Vue Desktop (Tableau) */}
          <div className="hidden md:block bg-white rounded-2xl border border-[#EFE4E6] overflow-hidden shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF7F6] border-b border-[#EFE4E6]">
                <tr className="text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500">
                  <th className="py-3.5 pl-6 pr-4">Client</th>
                  <th className="py-3.5 px-4">Création</th>
                  <th className="py-3.5 px-4">Date événement</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECEE]">
                {Object.entries(
                  bookings.reduce((acc, booking) => {
                    const monthYear = booking.eventDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
                    if (!acc[monthYear]) acc[monthYear] = []
                    acc[monthYear].push(booking)
                    return acc
                  }, {} as Record<string, typeof bookings>)
                ).map(([monthYear, monthBookings]) => (
                  <Fragment key={monthYear}>
                    <tr>
                      <td
                        colSpan={6}
                        className="py-2.5 px-6 text-[10px] font-semibold text-stone-400 uppercase tracking-[0.12em] bg-[#FDFBF9] border-y border-[#F3ECEE]"
                      >
                        {monthYear}
                      </td>
                    </tr>
                    {monthBookings.map(booking => {
                      return (
                        <tr key={booking.id} className="hover:bg-[#FDF9FA] transition-colors group">
                          <td className="py-3.5 pl-6 pr-4">
                            <div className="font-medium text-stone-900">{booking.customerName}</div>
                            <div className="text-stone-400 text-xs">{booking.customerEmail}</div>
                            <div className="text-stone-400 text-xs tabular-nums">{booking.customerPhone}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-stone-800">{booking.prestationName}</div>
                            <div className="text-stone-400 text-xs tabular-nums">× {booking.quantity}</div>
                          </td>
                          <td className="py-3.5 px-4 text-stone-600 capitalize tabular-nums">
                            {booking.eventDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-stone-900 tabular-nums">
                            {calculateBookingTotal(booking).toFixed(0)} €
                          </td>
                          <td className="py-3.5 px-4">
                            <QuickStatusSelect bookingId={booking.id} currentStatus={booking.status} customerName={booking.customerName} />
                          </td>
                          <td className="py-3.5 pl-4 pr-6 text-right">
                            <Link
                              href={`/admin/commandes/${booking.id}`}
                              className="inline-flex items-center justify-center w-8 h-8 text-stone-400 hover:text-pink-600 hover:bg-[#FDF2F5] rounded-lg transition-colors"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white border border-[#EFE4E6] rounded-2xl px-4 py-3 shadow-[0_1px_3px_rgba(24,16,20,0.03)] mt-6">
              <Link 
                href={page > 1 ? buildUrl({ page: (page - 1).toString() }) : '#'} 
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${page > 1 ? "text-stone-700 hover:bg-[#FDF7F6]" : "text-stone-300 pointer-events-none"}`}
              >
                <ChevronLeft className="w-4 h-4" /> Précédent
              </Link>
              
              <div className="text-xs font-medium text-stone-500 tabular-nums">
                Page <span className="text-stone-900 font-semibold">{page}</span> sur {totalPages}
              </div>
              
              <Link 
                href={page < totalPages ? buildUrl({ page: (page + 1).toString() }) : '#'} 
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${page < totalPages ? "text-stone-700 hover:bg-[#FDF7F6]" : "text-stone-300 pointer-events-none"}`}
              >
                Suivant <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}

