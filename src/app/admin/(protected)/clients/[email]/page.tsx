import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Mail, Phone, CalendarDays, ArrowRight, MessageCircle, AlertTriangle } from "lucide-react"
import { calculateBookingTotal as getBookingTotal } from "@/lib/orders"
import StatusBadge from "@/components/admin/StatusBadge"
import { whatsAppLink } from "@/lib/contact-links"

export default async function ClientDetailPage({ params }: { params: Promise<{ email: string }> }) {
  const { email } = await params
  const decodedEmail = decodeURIComponent(email)

  const bookings = await prisma.booking.findMany({
    where: { customerEmail: { equals: decodedEmail, mode: "insensitive" } },
    orderBy: { createdAt: "desc" }
  })

  if (bookings.length === 0) {
    notFound()
  }

  const latestBooking = bookings[0]
  const clientName = latestBooking.customerName
  const clientPhone = latestBooking.customerPhone
  const firstName = clientName.trim().split(/\s+/)[0] || ""
  const waLink = whatsAppLink(clientPhone, `Bonjour ${firstName}, c'est Fleurs Gourmandes 54 🌸`)

  // Allergies connues sur l'ensemble des commandes du client
  const knownAllergies = Array.from(
    new Set(
      bookings
        .map(b => b.allergies?.trim())
        .filter((a): a is string => Boolean(a))
    )
  )

  const totalSpent = bookings.filter(b => b.status === "CONFIRMED").reduce((acc, b) => acc + getBookingTotal(b), 0)
  const orderCount = bookings.filter(b => b.status !== "CANCELLED").length

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <Link href="/admin/clients" className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-pink-600 transition-colors font-medium">
        <ArrowLeft className="w-3.5 h-3.5" /> Retour à la liste des clients
      </Link>

      {/* Header Profile */}
      <div className="bg-white rounded-2xl p-6 md:p-7 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 shrink-0 bg-[#FDF2F5] border border-pink-100 text-pink-700 rounded-2xl flex items-center justify-center font-serif text-2xl font-semibold">
            {clientName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-stone-900 tracking-tight">{clientName}</h1>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mt-2 text-sm text-stone-600">
              <a href={`mailto:${decodedEmail}`} className="flex items-center gap-1.5 hover:text-pink-600 transition-colors">
                <Mail className="w-3.5 h-3.5 text-stone-400" /> {decodedEmail}
              </a>
              <a href={`tel:${clientPhone}`} className="flex items-center gap-1.5 hover:text-pink-600 transition-colors tabular-nums">
                <Phone className="w-3.5 h-3.5 text-stone-400" /> {clientPhone}
              </a>
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 hover:bg-emerald-100/70 font-medium text-xs transition-colors w-fit"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 bg-[#FAF7F6] px-6 py-4 rounded-xl border border-[#EFE4E6] w-full md:w-auto justify-between md:justify-start">
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-[0.12em] text-stone-400 font-semibold mb-1">Commandes</p>
            <p className="text-2xl font-semibold text-stone-900 tabular-nums">{orderCount}</p>
          </div>
          <div className="w-px h-9 bg-[#EFE4E6]" />
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-[0.12em] text-stone-400 font-semibold mb-1">Total dépensé</p>
            <p className="text-2xl font-semibold text-emerald-700 tabular-nums">{totalSpent.toFixed(2).replace('.00', '')} €</p>
          </div>
        </div>
      </div>

      {/* Alerte allergies connues */}
      {knownAllergies.length > 0 && (
        <div className="flex items-start gap-3 bg-rose-50 border border-rose-200/70 rounded-2xl p-4 text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider">Allergies signalées sur ses commandes</p>
            <p className="text-sm font-medium mt-0.5">{knownAllergies.join(" • ")}</p>
          </div>
        </div>
      )}

      {/* Historique des commandes */}
      <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#F3ECEE]">
          <h2 className="text-base font-semibold text-stone-900 tracking-tight">Historique des commandes</h2>
        </div>
        
        {/* Vue Mobile (Cartes) */}
        <div className="md:hidden divide-y divide-[#F3ECEE]">
          {bookings.map(booking => (
            <Link key={booking.id} href={`/admin/commandes/${booking.id}`} className="block p-4 hover:bg-[#FDF9FA] transition-colors">
              <div className="flex justify-between items-start mb-2.5">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-stone-900 leading-tight mb-1">
                    {booking.prestationName} <span className="text-stone-400 font-normal text-xs ml-1 tabular-nums">×{booking.quantity}</span>
                  </div>
                  <div className="text-stone-500 text-xs flex items-center gap-1.5 mt-1.5 tabular-nums">
                    <CalendarDays className="w-3.5 h-3.5 text-stone-400" /> Événement : {booking.eventDate.toLocaleDateString('fr-FR')}
                  </div>
                </div>
                <div className="font-semibold text-stone-900 text-base ml-3 whitespace-nowrap tabular-nums">
                  {getBookingTotal(booking).toFixed(0)} €
                </div>
              </div>
              <div className="flex justify-between items-center border-t border-[#F6EFF1] pt-2.5 mt-2.5">
                <div className="text-stone-400 text-[11px] tabular-nums">
                  Acheté le {booking.createdAt.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                </div>
                <StatusBadge status={booking.status} />
              </div>
            </Link>
          ))}
        </div>

        {/* Vue Desktop (Tableau) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#FAF7F6] border-b border-[#EFE4E6] text-left text-stone-500 text-[11px] font-semibold uppercase tracking-[0.08em]">
                <th className="py-3.5 pl-6 pr-4">Date d&apos;achat</th>
                <th className="py-3.5 px-4">Création</th>
                <th className="py-3.5 px-4">Événement</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Statut</th>
                <th className="py-3.5 pl-4 pr-6 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECEE]">
              {bookings.map(booking => (
                <tr key={booking.id} className="hover:bg-[#FDF9FA] transition-colors group">
                  <td className="py-3.5 pl-6 pr-4 text-stone-600 font-medium tabular-nums">
                    {booking.createdAt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-medium text-stone-900">{booking.prestationName}</span>
                    <span className="text-stone-400 ml-1.5 tabular-nums">×{booking.quantity}</span>
                  </td>
                  <td className="py-3.5 px-4 text-stone-500 tabular-nums">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-stone-400" />
                      {booking.eventDate.toLocaleDateString('fr-FR')}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-stone-900 tabular-nums">
                    {getBookingTotal(booking).toFixed(2).replace('.00', '')} €
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={booking.status} />
                  </td>
                  <td className="py-3.5 pl-4 pr-6 text-right">
                    <Link href={`/admin/commandes/${booking.id}`} className="inline-flex items-center justify-center w-8 h-8 text-stone-400 hover:text-pink-600 hover:bg-[#FDF2F5] rounded-lg transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
