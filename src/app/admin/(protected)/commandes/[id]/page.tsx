import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Mail, Phone, Calendar, Flower2, AlertTriangle, MessageCircle } from "lucide-react"
import StatusActions from "@/components/admin/StatusActions"
import StatusBadge from "@/components/admin/StatusBadge"
import PriceEditor from "@/components/admin/PriceEditor"
import { orderWhatsAppMessage, whatsAppLink } from "@/lib/contact-links"

export default async function CommandeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      addons: {
        orderBy: { createdAt: "asc" },
      },
    },
  })

  if (!booking) notFound()

  const waLink = whatsAppLink(
    booking.customerPhone,
    orderWhatsAppMessage(booking.customerName, booking.prestationName, booking.eventDate)
  )

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-28 md:pb-12">
      {/* Navigation & Header */}
      <div>
        <Link
          href="/admin/commandes"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 hover:text-pink-600 mb-4 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Retour aux commandes
        </Link>
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap mb-1.5">
              <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-stone-900 tracking-tight">
                Commande{" "}
                <span className="font-sans text-lg font-medium text-stone-400 tabular-nums">
                  #{id.slice(-8).toUpperCase()}
                </span>
              </h1>
              <StatusBadge status={booking.status} />
            </div>
            <p className="text-stone-500 text-sm tabular-nums">
              Reçue le {booking.createdAt.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} à {booking.createdAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <Link 
            href={`/admin/facture/${booking.id}`} 
            target="_blank"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#EAE0E2] hover:bg-[#FDF7F6] hover:border-[#DEC9CD] text-stone-700 font-medium text-sm rounded-xl transition-colors shadow-[0_1px_2px_rgba(24,16,20,0.03)]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-stone-500"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Devis / Facture
          </Link>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white rounded-2xl border border-[#EFE4E6] p-4 sm:p-5 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
        <StatusActions bookingId={booking.id} currentStatus={booking.status} customerName={booking.customerName} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Client */}
        <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
          <div className="bg-[#FAF7F6] border-b border-[#EFE4E6] px-5 py-3.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-[#EFE4E6] flex items-center justify-center text-stone-500">
              <Mail className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-semibold text-stone-900">Coordonnées client</h2>
          </div>
          <div className="p-5 sm:p-6 space-y-4">
            <p className="text-lg font-semibold text-stone-900">{booking.customerName}</p>
            <div className="space-y-2.5 text-sm">
              <a href={`mailto:${booking.customerEmail}`} className="flex items-center gap-2.5 text-pink-700 hover:text-pink-800 transition-colors font-medium">
                <Mail className="w-4 h-4 text-pink-500" />
                {booking.customerEmail}
              </a>
              <a href={`tel:${booking.customerPhone}`} className="flex items-center gap-2.5 text-stone-600 hover:text-stone-900 transition-colors font-medium tabular-nums">
                <Phone className="w-4 h-4 text-stone-400" />
                {booking.customerPhone}
              </a>
            </div>
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100/70 font-medium text-xs transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Écrire sur WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Prestation */}
        <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
          <div className="bg-[#FDF2F5]/60 border-b border-[#EFE4E6] px-5 py-3.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-pink-100 flex items-center justify-center text-pink-600">
              <Flower2 className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-semibold text-stone-900">Détails prestation</h2>
          </div>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="text-lg font-semibold text-stone-900">{booking.prestationName}</div>
            
            <PriceEditor 
              bookingId={booking.id} 
              prestationName={booking.prestationName}
              initialPrice={booking.prestationPrice} 
              quantity={booking.quantity}
              initialSupplements={(booking.supplements as any) || []}
              addons={booking.addons.map((a) => ({
                id: a.id,
                name: a.name,
                price: a.price,
                quantity: a.quantity,
              }))}
              discountAmount={booking.discountAmount}
            />
          </div>
        </div>

        {/* Événement */}
        <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
          <div className="bg-[#FAF7F6] border-b border-[#EFE4E6] px-5 py-3.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-[#EFE4E6] flex items-center justify-center text-stone-500">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-semibold text-stone-900">Événement</h2>
          </div>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em] mb-1">Date prévue</span>
              <span className="text-base font-semibold text-stone-900 capitalize tabular-nums">
                {booking.eventDate.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>
            {booking.eventType && (
              <div className="pt-4 border-t border-[#F3ECEE]">
                <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em] block mb-1">Type d&apos;événement</span>
                <span className="font-medium text-sm text-stone-800">{booking.eventType}</span>
              </div>
            )}
          </div>
        </div>

        {/* Personnalisation */}
        <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
          <div className="bg-[#FAF7F6] border-b border-[#EFE4E6] px-5 py-3.5 flex items-center gap-2">
            <h2 className="text-sm font-semibold text-stone-900">Personnalisation</h2>
          </div>
          <div className="p-5 sm:p-6 space-y-5">
            {/* Parfums */}
            <div>
              <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em] mb-2.5">Parfums souhaités</p>
              {booking.flavors ? (
                <div className="flex flex-wrap gap-2">
                  {booking.flavors.split(",").map(f => (
                    <span key={f} className="bg-[#FDF2F5] text-pink-700 px-3 py-1 rounded-full text-xs font-medium border border-pink-100">
                      {f.trim()}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-stone-400 italic text-sm">Aucun parfum spécifié</p>
              )}
            </div>

            {/* Allergies */}
            {booking.allergies && (
              <div className="flex gap-3 bg-rose-50 rounded-xl p-4 border border-rose-200/70">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-rose-800 text-xs uppercase tracking-wider mb-0.5">Allergies signalées</p>
                  <p className="text-rose-700 font-medium text-sm">{booking.allergies}</p>
                </div>
              </div>
            )}

            {/* Message et notes */}
            {(booking.message || booking.notes) && (
              <div className="space-y-4 pt-4 border-t border-[#F3ECEE]">
                {booking.message && (
                  <div>
                    <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em] mb-2">Message sur la création</p>
                    <div className="bg-[#FDF7F6] border border-[#F2E7E9] rounded-xl p-4 text-sm font-medium text-stone-800 italic relative">
                      <span className="absolute text-pink-200 text-3xl leading-none top-1 left-2.5 font-serif">&ldquo;</span>
                      <span className="relative z-10 pl-4 block">{booking.message}</span>
                    </div>
                  </div>
                )}

                {booking.notes && (
                  <div>
                    <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em] mb-2">Notes client</p>
                    <p className="text-sm text-stone-700 bg-white border border-[#EFE4E6] rounded-xl p-4">{booking.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Référence */}
      <div className="text-center pt-6 border-t border-[#EFE4E6]">
        <p className="text-xs text-stone-400 font-mono">ID: {booking.id}</p>
      </div>

      {/* Barre d'actions rapide (mobile) */}
      <nav
        aria-label="Contacter le client"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EFE4E6] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-2"
      >
        <a href={`tel:${booking.customerPhone}`} className="flex flex-col items-center gap-1 py-2 rounded-xl bg-[#FAF7F6] text-stone-700 text-xs font-medium active:scale-95 transition-transform">
          <Phone className="w-4 h-4" />
          Appeler
        </a>
        {waLink ? (
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-medium active:scale-95 transition-transform">
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>
        ) : (
          <a href={`sms:${booking.customerPhone}`} className="flex flex-col items-center gap-1 py-2 rounded-xl bg-[#FAF7F6] text-stone-700 text-xs font-medium active:scale-95 transition-transform">
            <MessageCircle className="w-4 h-4" />
            SMS
          </a>
        )}
        <a href={`mailto:${booking.customerEmail}`} className="flex flex-col items-center gap-1 py-2 rounded-xl bg-[#FDF2F5] text-pink-700 text-xs font-medium active:scale-95 transition-transform">
          <Mail className="w-4 h-4" />
          Email
        </a>
      </nav>
    </div>
  )
}

