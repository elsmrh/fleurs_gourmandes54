import Link from "next/link"
import { CalendarClock, AlertCircle, TrendingUp, TrendingDown, ArrowRight, Wallet, ShoppingBag, AlertTriangle, ChefHat, Mail } from "lucide-react"
import { prisma } from "@/lib/prisma"
import RevenueChart from "@/components/admin/RevenueChart"
import StatusBadge from "@/components/admin/StatusBadge"
import { calculateBookingTotal as getBookingTotal } from "@/lib/orders"

export const dynamic = "force-dynamic"

const DAY_MS = 24 * 60 * 60 * 1000

const CONTACT_SUBJECT_LABELS: Record<string, string> = {
  information: "Demande d'information",
  sur_mesure: "Création sur-mesure",
  partenariat: "Partenariat / Presse",
  autre: "Autre demande",
}

/** Libellé lisible d'un jour d'événement ("Aujourd'hui", "Demain", "Samedi 8 nov."). */
function dayLabel(dayKey: string, todayKey: string, tomorrowKey: string) {
  if (dayKey === todayKey) return "Aujourd'hui"
  if (dayKey === tomorrowKey) return "Demain"
  const label = new Date(`${dayKey}T12:00:00.000Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export default async function AdminDashboard() {
  const now = new Date()
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)

  // 12 months ago
  const startOf12MonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1)

  // Fenêtre "À préparer" : d'aujourd'hui à J+7 inclus.
  // Les dates d'événement sont stockées à minuit UTC, on compare donc en UTC.
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const weekEndUtc = new Date(todayUtc.getTime() + 8 * DAY_MS)
  const todayKey = todayUtc.toISOString().slice(0, 10)
  const tomorrowKey = new Date(todayUtc.getTime() + DAY_MS).toISOString().slice(0, 10)

  const weekBookings = await prisma.booking.findMany({
    where: {
      eventDate: { gte: todayUtc, lt: weekEndUtc },
      status: { not: "CANCELLED" },
    },
    orderBy: [{ eventDate: "asc" }, { createdAt: "asc" }],
  })

  const weekByDay = weekBookings.reduce((acc, b) => {
    const key = b.eventDate.toISOString().slice(0, 10)
    ;(acc[key] ||= []).push(b)
    return acc
  }, {} as Record<string, typeof weekBookings>)
  const weekAllergyCount = weekBookings.filter(b => b.allergies?.trim()).length
  const weekUnconfirmedCount = weekBookings.filter(b => b.status !== "CONFIRMED").length

  // Statistiques globales
  const upcomingBookingsCount = await prisma.booking.count({
    where: { eventDate: { gte: now }, status: { not: 'CANCELLED' } }
  })
  
  const pendingBookingsCount = await prisma.booking.count({
    where: { status: "PENDING" }
  })
  
  // Fetch all confirmed/devis bookings from the last 12 months
  const yearlyData = await prisma.booking.findMany({
    where: {
      createdAt: { gte: startOf12MonthsAgo },
      status: { in: ['CONFIRMED', 'DEVIS_SENT'] }
    },
    include: { addons: true },
  })

  let caThisMonth = 0
  let caLastMonth = 0
  let countThisMonth = 0
  let countLastMonth = 0

  // Build an array of 12 months initialized to 0
  const monthsStr = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"]
  const chartData: { monthStr: string; month: string; yearMonth: string; ca: number }[] = []
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    chartData.push({
      monthStr: `${monthsStr[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`,
      month: monthsStr[d.getMonth()], // Displayed on x-axis
      yearMonth: `${d.getFullYear()}-${d.getMonth()}`, // For matching
      ca: 0
    })
  }

  yearlyData.forEach(b => {
    const isThisMonth = b.createdAt >= startOfThisMonth
    const isLastMonth = b.createdAt >= startOfLastMonth && b.createdAt < startOfThisMonth
    const total = getBookingTotal(b)
    
    // Add to chart data if confirmed
    if (b.status === "CONFIRMED") {
      const bYearMonth = `${b.createdAt.getFullYear()}-${b.createdAt.getMonth()}`
      const chartItem = chartData.find(c => c.yearMonth === bYearMonth)
      if (chartItem) chartItem.ca += total

      if (isThisMonth) caThisMonth += total
      else if (isLastMonth) caLastMonth += total
    }
    
    // Command counts
    if (isThisMonth) countThisMonth++
    else if (isLastMonth) countLastMonth++
  })

  const caGrowth = caLastMonth === 0 ? 100 : Math.round(((caThisMonth - caLastMonth) / caLastMonth) * 100)
  const countGrowth = countLastMonth === 0 ? 100 : Math.round(((countThisMonth - countLastMonth) / countLastMonth) * 100)

  // Dernières commandes
  const recentBookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { addons: true },
  })

  // Messages de contact (isolés pour ne jamais casser le dashboard)
  let unreadMessagesCount = 0
  let recentMessages: {
    id: string
    name: string
    email: string
    subject: string
    message: string
    status: string
    createdAt: Date
  }[] = []
  try {
    const [unread, latestMsgs] = await Promise.all([
      prisma.contactMessage.count({ where: { status: "NEW" } }),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
    ])
    unreadMessagesCount = unread
    recentMessages = latestMsgs
  } catch (msgErr) {
    console.error("[/admin] Failed to load contact messages overview:", msgErr)
  }

  return (
    <div className="space-y-6 pb-8">
      {/* En-tête éditorial */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-stone-900">
            Tableau de bord
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Vue d&apos;ensemble de votre activité, de vos préparations et des nouvelles demandes.
          </p>
        </div>
        <Link
          href="/admin/commandes"
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-medium shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] transition-all"
        >
          Gérer les commandes <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* CA du mois */}
        <div className="bg-white rounded-2xl p-5 border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100/80 flex items-center justify-center text-emerald-600">
              <Wallet className="w-4 h-4" />
            </div>
            {caGrowth !== 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full ${
                  caGrowth > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {caGrowth > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(caGrowth)}%
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">CA du mois</p>
            <p className="text-2xl lg:text-[1.75rem] font-semibold tracking-tight tabular-nums text-stone-900 mt-1 leading-none">
              {caThisMonth.toFixed(0)} €
            </p>
          </div>
        </div>

        {/* Commandes du mois */}
        <div className="bg-white rounded-2xl p-5 border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100/80 flex items-center justify-center text-sky-600">
              <ShoppingBag className="w-4 h-4" />
            </div>
            {countGrowth !== 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full ${
                  countGrowth > 0
                    ? "bg-sky-50 text-sky-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {countGrowth > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(countGrowth)}%
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">Commandes (mois)</p>
            <p className="text-2xl lg:text-[1.75rem] font-semibold tracking-tight tabular-nums text-stone-900 mt-1 leading-none">
              {countThisMonth}
            </p>
          </div>
        </div>

        {/* À traiter (Devis) */}
        <Link
          href="/admin/commandes?status=PENDING"
          className={`rounded-2xl p-5 border shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] flex flex-col justify-between gap-4 transition-all group ${
            pendingBookingsCount > 0
              ? "bg-amber-50/40 border-amber-200/80 hover:border-amber-300"
              : "bg-white border-[#EFE4E6] hover:border-[#E2CFD3]"
          }`}
        >
          <div className="flex items-center justify-between">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                pendingBookingsCount > 0
                  ? "bg-amber-100/80 border-amber-200/80 text-amber-700"
                  : "bg-amber-50/80 border-amber-100/70 text-amber-600"
              }`}
            >
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1.5">
              {pendingBookingsCount > 0 && (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Action
                </span>
              )}
              <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-stone-600 group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">À traiter (Devis)</p>
            <p
              className={`text-2xl lg:text-[1.75rem] font-semibold tracking-tight tabular-nums mt-1 leading-none ${
                pendingBookingsCount > 0 ? "text-amber-800" : "text-stone-900"
              }`}
            >
              {pendingBookingsCount}
            </p>
          </div>
        </Link>

        {/* Événements à venir */}
        <Link
          href="/admin/calendar"
          className="bg-white hover:border-[#E2CFD3] transition-all rounded-2xl p-5 border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] flex flex-col justify-between gap-4 group"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-[#FDF2F5] border border-pink-100/80 flex items-center justify-center text-pink-600">
              <CalendarClock className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-pink-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">Événements à venir</p>
            <p className="text-2xl lg:text-[1.75rem] font-semibold tracking-tight tabular-nums text-stone-900 mt-1 leading-none">
              {upcomingBookingsCount}
            </p>
          </div>
        </Link>

        {/* Messages non lus */}
        <Link
          href="/admin/messages"
          className={`transition-all rounded-2xl p-5 border shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] flex flex-col justify-between gap-4 group ${
            unreadMessagesCount > 0
              ? "bg-[#FDF2F5]/70 border-pink-200/80 hover:border-pink-300"
              : "bg-white border-[#EFE4E6] hover:border-[#E2CFD3]"
          }`}
        >
          <div className="flex items-center justify-between">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                unreadMessagesCount > 0
                  ? "bg-pink-600 border-pink-600 text-white"
                  : "bg-stone-50 border-stone-200/70 text-stone-500"
              }`}
            >
              <Mail className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1.5">
              {unreadMessagesCount > 0 && (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">
                  Nouveau
                </span>
              )}
              <ArrowRight
                className={`w-4 h-4 group-hover:translate-x-0.5 transition-all ${
                  unreadMessagesCount > 0 ? "text-pink-500" : "text-stone-300 group-hover:text-stone-600"
                }`}
              />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">Messages non lus</p>
            <p
              className={`text-2xl lg:text-[1.75rem] font-semibold tracking-tight tabular-nums mt-1 leading-none ${
                unreadMessagesCount > 0 ? "text-pink-700" : "text-stone-900"
              }`}
            >
              {unreadMessagesCount}
            </p>
          </div>
        </Link>
      </div>

      {/* À préparer cette semaine */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FDF2F5] border border-pink-100/80 flex items-center justify-center text-pink-600 shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-stone-900 tracking-tight">
                À préparer cette semaine
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                {weekBookings.length === 0
                  ? "Rien de prévu sur les 7 prochains jours"
                  : `${weekBookings.length} création${weekBookings.length > 1 ? "s" : ""} sur les 7 prochains jours`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {weekAllergyCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200/70 text-rose-700 tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5" />
                {weekAllergyCount} avec allergies
              </span>
            )}
            {weekUnconfirmedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/70 text-amber-800 tabular-nums">
                <AlertCircle className="w-3.5 h-3.5" />
                {weekUnconfirmedCount} pas encore confirmée{weekUnconfirmedCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>

        {weekBookings.length === 0 ? (
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9]">
            <p className="text-sm text-stone-600">
              Aucune préparation planifiée d&apos;ici 7 jours — profitez-en pour souffler.
            </p>
            <Link
              href="/admin/calendar"
              className="text-xs font-medium text-pink-600 hover:text-pink-700 shrink-0 inline-flex items-center gap-1"
            >
              Calendrier <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {Object.entries(weekByDay).map(([dayKey, dayBookings]) => (
              <div key={dayKey}>
                <h3
                  className={`text-[11px] font-semibold uppercase tracking-[0.08em] mb-2.5 flex items-center gap-2 ${
                    dayKey === todayKey ? "text-pink-600" : "text-stone-400"
                  }`}
                >
                  <span>{dayLabel(dayKey, todayKey, tomorrowKey)}</span>
                  <span className="text-stone-300 tabular-nums">· {dayBookings.length}</span>
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {dayBookings.map((b) => (
                    <Link
                      key={b.id}
                      href={`/admin/commandes/${b.id}`}
                      className={`block rounded-xl border p-4 transition-colors hover:bg-[#FDF9FA] ${
                        b.allergies?.trim()
                          ? "border-rose-200 bg-rose-50/20"
                          : "border-[#F0E6E8] bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-stone-900 truncate">
                            {b.prestationName}{" "}
                            <span className="text-stone-400 font-normal tabular-nums">×{b.quantity}</span>
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            {b.customerName}
                            {b.eventType ? ` · ${b.eventType}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={b.status} className="shrink-0" />
                      </div>

                      {b.flavors && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {b.flavors
                            .split(",")
                            .map((f) => f.trim())
                            .filter(Boolean)
                            .map((f) => (
                              <span
                                key={f}
                                className="bg-[#FDF2F5] text-pink-700 border border-pink-100/70 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                              >
                                {f}
                              </span>
                            ))}
                        </div>
                      )}

                      {b.allergies?.trim() && (
                        <p className="mt-3 flex items-start gap-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <span>Allergies : {b.allergies}</span>
                        </p>
                      )}

                      {b.message && (
                        <p className="mt-2.5 text-xs text-stone-500 italic truncate">
                          « {b.message} »
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Revenue Chart (12 months) */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-5">
          <div>
            <h2 className="text-base font-semibold text-stone-900 tracking-tight">
              Évolution du chiffre d&apos;affaires
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Commandes confirmées sur les 12 derniers mois
            </p>
          </div>
        </div>
        <RevenueChart data={chartData} />
      </section>

      {/* Dernières commandes */}
      <section className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#F3ECEE]">
          <h2 className="text-base font-semibold text-stone-900 tracking-tight">
            Dernières commandes
          </h2>
          <Link
            href="/admin/commandes"
            className="text-xs font-medium text-pink-600 hover:text-pink-700 inline-flex items-center gap-1 bg-[#FDF2F5] hover:bg-pink-100/70 px-3 py-1.5 rounded-full transition-colors"
          >
            Voir tout <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="p-6">
            <div className="px-4 py-4 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9] text-center">
              <p className="text-stone-500 text-sm">Aucune commande pour le moment.</p>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile View */}
            <div className="md:hidden divide-y divide-[#F3ECEE]">
              {recentBookings.map((booking) => (
                <Link
                  key={booking.id}
                  href={`/admin/commandes/${booking.id}`}
                  className="block p-4 hover:bg-[#FDF9FA] transition-colors"
                >
                  <div className="flex justify-between items-start gap-2 mb-2.5">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-stone-900 truncate">
                        {booking.customerName}
                      </div>
                      <div className="text-stone-400 text-xs tabular-nums mt-0.5">
                        {booking.eventDate.toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                  <div className="flex justify-between items-end pt-2 border-t border-[#F6EFF1]">
                    <div className="text-xs text-stone-600">
                      <span className="font-medium text-stone-800">{booking.prestationName}</span>
                      <span className="text-stone-400 ml-1 tabular-nums">×{booking.quantity}</span>
                    </div>
                    <div className="font-semibold text-stone-900 tabular-nums text-sm">
                      {getBookingTotal(booking).toFixed(0)} €
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Desktop View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#FAF7F6] border-b border-[#EFE4E6] text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500">
                    <th className="py-3 pl-6 pr-4">Client</th>
                    <th className="py-3 px-4">Création</th>
                    <th className="py-3 px-4">Date événement</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 pl-4 pr-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECEE]">
                  {recentBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-[#FDF9FA] transition-colors group">
                      <td className="py-3.5 pl-6 pr-4">
                        <div className="font-medium text-stone-900">{booking.customerName}</div>
                        <div className="text-stone-400 text-xs">{booking.customerEmail}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-stone-800">{booking.prestationName}</span>
                        <span className="text-stone-400 ml-1.5 tabular-nums">×{booking.quantity}</span>
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums">
                        {booking.eventDate.toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-stone-900 tabular-nums">
                        {getBookingTotal(booking).toFixed(2).replace(".00", "")} €
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={booking.status} />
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
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Dernières demandes de contact */}
      <section className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#F3ECEE]">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-stone-900 tracking-tight">
              Dernières demandes de contact
            </h2>
            {unreadMessagesCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#FDF2F5] border border-pink-200/70 text-pink-700 text-[11px] font-semibold tabular-nums">
                {unreadMessagesCount} nouveau{unreadMessagesCount > 1 ? "x" : ""}
              </span>
            )}
          </div>
          <Link
            href="/admin/messages"
            className="text-xs font-medium text-pink-600 hover:text-pink-700 inline-flex items-center gap-1 bg-[#FDF2F5] hover:bg-pink-100/70 px-3 py-1.5 rounded-full transition-colors"
          >
            Voir tout <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentMessages.length === 0 ? (
          <div className="p-6">
            <div className="px-4 py-4 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9] text-center">
              <p className="text-stone-500 text-sm">Aucune demande de contact pour le moment.</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#F3ECEE]">
            {recentMessages.map((msg) => {
              const isNew = msg.status === "NEW"
              return (
                <Link
                  key={msg.id}
                  href={`/admin/messages?id=${msg.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 sm:px-6 py-3.5 hover:bg-[#FDF9FA] transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isNew && (
                        <span
                          className="w-2 h-2 rounded-full bg-pink-600 shrink-0"
                          aria-label="Non lu"
                        />
                      )}
                      <span
                        className={`text-sm truncate ${
                          isNew ? "font-semibold text-stone-900" : "font-medium text-stone-700"
                        }`}
                      >
                        {msg.name}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FAF7F6] border border-[#EFE4E6] text-stone-600 font-medium">
                        {CONTACT_SUBJECT_LABELS[msg.subject] || msg.subject}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 truncate mt-1">{msg.message}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-stone-400 tabular-nums">
                      {msg.createdAt.toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-pink-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
