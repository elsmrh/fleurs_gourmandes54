"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, ChevronRight, X, ArrowRight, Lock, Unlock, Loader2, CalendarRange, CheckCircle2 } from "lucide-react"
import Link from "next/link"
import { toggleDateBlockAction, blockDateRangeAction } from "@/app/actions/availability"
import { updateSettingAction } from "@/app/actions/settings"
import { calculateBookingTotal } from "@/lib/orders"
import { STATUS_CONFIG, getStatusConfig } from "@/lib/booking-status"

interface Booking {
  id: string
  customerName: string
  prestationName: string
  quantity: number
  prestationPrice: number
  supplements?: unknown
  discountAmount?: number | null
  eventDate: string // ISO string
  status: string
  eventType: string | null
  allergies: string | null
}

interface BlockedDate {
  id: string
  date: string // ISO string
  reason: string | null
}

interface AdminCalendarProps {
  bookings: Booking[]
  blockedDates: BlockedDate[]
  initialMinNoticeHours: number
}

const MONTHS_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
]
const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  const day = new Date(year, month, 1).getDay()
  return day === 0 ? 6 : day - 1 // Monday = 0
}

export default function AdminCalendar({ bookings, blockedDates: initialBlockedDates, initialMinNoticeHours }: AdminCalendarProps) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  
  const [blockedDates, setBlockedDates] = useState(initialBlockedDates)
  const [isTogglingBlock, setIsTogglingBlock] = useState(false)
  const [blockReasonInput, setBlockReasonInput] = useState("Fermé")
  const [minNoticeHours, setMinNoticeHours] = useState(initialMinNoticeHours)
  const [isSavingNotice, setIsSavingNotice] = useState(false)
  const [noticeSaved, setNoticeSaved] = useState(false)

  // Modal pour bloquer une période (vacances / congés)
  const [showRangeModal, setShowRangeModal] = useState(false)
  const [rangeStart, setRangeStart] = useState("")
  const [rangeEnd, setRangeEnd] = useState("")
  const [rangeReason, setRangeReason] = useState("Congés")
  const [isBlockingRange, setIsBlockingRange] = useState(false)
  const [rangeError, setRangeError] = useState<string | null>(null)

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
    setSelectedDay(null)
  }

  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
    setSelectedDay(null)
  }

  const goToToday = () => {
    const now = new Date()
    setYear(now.getFullYear())
    setMonth(now.getMonth())
    setSelectedDay(now.getDate())
  }

  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth()

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)

  const bookingsByDay = useMemo(() => {
    const map: Record<number, Booking[]> = {}
    bookings.forEach(b => {
      const d = new Date(b.eventDate)
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month) {
        const day = d.getUTCDate()
        if (!map[day]) map[day] = []
        map[day].push(b)
      }
    })
    return map
  }, [bookings, year, month])

  const blocksByDay = useMemo(() => {
    const map = new Map<number, BlockedDate>()
    blockedDates.forEach(b => {
      const d = new Date(b.date)
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month) {
        map.set(d.getUTCDate(), b)
      }
    })
    return map
  }, [blockedDates, year, month])

  const selectedBookings = selectedDay ? (bookingsByDay[selectedDay] || []) : []
  const selectedBlock = selectedDay ? blocksByDay.get(selectedDay) : undefined
  const isSelectedDayBlocked = Boolean(selectedBlock)

  const handleToggleBlock = async () => {
    if (!selectedDay) return
    setIsTogglingBlock(true)
    
    const d = new Date(Date.UTC(year, month, selectedDay))
    const iso = d.toISOString()
    
    try {
      const result = await toggleDateBlockAction(iso, blockReasonInput)
      if (result.blocked) {
        setBlockedDates(prev => [...prev, result.item ?? { id: 'temp', date: iso, reason: blockReasonInput || "Fermé" }])
      } else {
        setBlockedDates(prev => prev.filter(b => {
          const bd = new Date(b.date)
          return !(bd.getUTCFullYear() === year && bd.getUTCMonth() === month && bd.getUTCDate() === selectedDay)
        }))
      }
    } catch {
      // ignore
    } finally {
      setIsTogglingBlock(false)
    }
  }

  const handleBlockRange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rangeStart || !rangeEnd) return
    setRangeError(null)
    setIsBlockingRange(true)
    try {
      const res = await blockDateRangeAction(rangeStart, rangeEnd, rangeReason)
      if (!res.success) {
        setRangeError(res.error || "Erreur lors du blocage.")
      } else {
        if (res.items && res.items.length > 0) {
          setBlockedDates(prev => [...prev, ...res.items!])
        }
        setShowRangeModal(false)
        setRangeStart("")
        setRangeEnd("")
      }
    } catch {
      setRangeError("Erreur lors du blocage de la période.")
    } finally {
      setIsBlockingRange(false)
    }
  }

  const saveMinNotice = async (newVal: number) => {
    setIsSavingNotice(true)
    setNoticeSaved(false)
    setMinNoticeHours(newVal)
    try {
      await updateSettingAction("MIN_NOTICE_HOURS", newVal.toString())
      setNoticeSaved(true)
      setTimeout(() => setNoticeSaved(false), 2500)
    } finally {
      setIsSavingNotice(false)
    }
  }

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const isToday = (day: number) =>
    day === today.getDate() && month === today.getMonth() && year === today.getFullYear()

  return (
    <div className="space-y-5">
      {/* Header & Settings Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl border border-[#EFE4E6] p-4 sm:px-5 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Disponibilités et délai</h2>
          <p className="text-xs text-stone-500 mt-0.5">Configurez le préavis minimum ou bloquez une période de congés.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="flex items-center gap-2 bg-[#FAF7F6] rounded-xl px-3.5 py-2 border border-[#EAE0E2] flex-1 sm:flex-initial">
            <span className="text-xs text-stone-500 font-medium whitespace-nowrap">Préavis :</span>
            <select 
              value={minNoticeHours} 
              onChange={(e) => saveMinNotice(Number(e.target.value))}
              disabled={isSavingNotice}
              className="border-none bg-transparent outline-none focus:ring-0 text-xs font-semibold text-stone-900 cursor-pointer disabled:opacity-50"
            >
              <option value={24}>24h (1 jour)</option>
              <option value={48}>48h (2 jours)</option>
              <option value={72}>72h (3 jours)</option>
              <option value={120}>5 jours</option>
              <option value={168}>1 semaine</option>
              <option value={336}>2 semaines</option>
            </select>
            {isSavingNotice && <Loader2 className="w-3.5 h-3.5 animate-spin text-pink-600" />}
            {noticeSaved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
          </div>

          <button
            type="button"
            onClick={() => setShowRangeModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-medium text-xs shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] transition-all"
          >
            <CalendarRange className="w-4 h-4" />
            Bloquer une période
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-5 relative">
        {/* Main Calendar Area */}
        <div className="flex-1 bg-white rounded-2xl border border-[#EFE4E6] overflow-hidden shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[#EFE4E6] bg-[#FAF7F6]/80">
            <div className="flex items-center gap-2">
              <button onClick={prevMonth} aria-label="Mois précédent" className="p-2 rounded-xl hover:bg-white border border-transparent hover:border-[#EAE0E2] text-stone-500 hover:text-stone-900 transition-all">
                <ChevronLeft className="w-4 h-4" />
              </button>
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={goToToday}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#EAE0E2] hover:bg-[#FDF2F5] hover:border-pink-200 hover:text-pink-700 text-xs font-medium text-stone-700 transition-colors"
                >
                  Aujourd&apos;hui
                </button>
              )}
            </div>
            <h3 className="font-serif text-lg font-semibold text-stone-900 capitalize tracking-tight tabular-nums">
              {MONTHS_FR[month]} {year}
            </h3>
            <button onClick={nextMonth} aria-label="Mois suivant" className="p-2 rounded-xl hover:bg-white border border-transparent hover:border-[#EAE0E2] text-stone-500 hover:text-stone-900 transition-all">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Day names */}
          <div className="grid grid-cols-7 border-b border-[#EFE4E6] bg-white">
            {DAYS_FR.map(d => (
              <div key={d} className="py-2.5 text-center text-[10px] sm:text-[11px] font-semibold text-stone-400 uppercase tracking-[0.08em]">
                {d}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-7 border-l border-t border-[#F3ECEE] bg-white">
            {cells.map((day, i) => {
              const dayBookings = day ? (bookingsByDay[day] || []) : []
              const isSelected = day === selectedDay
              const todayClass = day && isToday(day)
              const hasBookings = dayBookings.length > 0
              const blockInfo = day ? blocksByDay.get(day) : undefined
              const isBlocked = Boolean(blockInfo)

              return (
                <div
                  key={i}
                  onClick={() => day && setSelectedDay(isSelected ? null : day)}
                  className={`min-h-[70px] sm:min-h-[100px] p-1 sm:p-2 border-b border-r border-[#F3ECEE] transition-colors relative flex flex-col overflow-hidden ${
                    !day ? "bg-[#FAF7F6]/60 pointer-events-none" :
                    isBlocked ? "bg-rose-50/40 cursor-pointer hover:bg-rose-50/70" : 
                    hasBookings ? "bg-white cursor-pointer hover:bg-[#FDF9FA]" : "bg-white cursor-pointer hover:bg-[#FDF9FA]"
                  } ${isSelected ? (isBlocked ? "ring-2 ring-inset ring-rose-300 z-10" : "bg-[#FDF2F5]/60 ring-2 ring-inset ring-pink-300 z-10") : ""}`}
                >
                  {day && (
                    <>
                      <div className="flex items-start justify-between mb-1">
                        <div className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full text-[11px] sm:text-xs tabular-nums ${
                          todayClass ? "bg-pink-600 text-white font-semibold shadow-xs" :
                          isSelected ? "bg-[#FDF2F5] text-pink-700 font-semibold" :
                          isBlocked ? "text-rose-700 font-medium" : "text-stone-700 font-medium"
                        }`}>
                          {day}
                        </div>
                        {isBlocked && (
                          <span className="flex items-center gap-1 text-[9px] text-rose-500 font-medium mt-1 mr-0.5 truncate max-w-[60px]" title={blockInfo?.reason || "Bloqué"}>
                            <Lock className="w-3 h-3 shrink-0" />
                          </span>
                        )}
                      </div>
                      
                      <div className="flex-1 flex flex-col justify-end sm:justify-start">
                        {/* Mobile Dots View */}
                        {hasBookings && (
                          <div className="flex sm:hidden flex-wrap gap-1 px-0.5 mt-auto pb-1">
                            {dayBookings.slice(0, 5).map((b, idx) => {
                              const cfg = getStatusConfig(b.status)
                              return <div key={`${b.id}-${idx}`} className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                            })}
                            {dayBookings.length > 5 && <div className="w-1.5 h-1.5 rounded-full bg-stone-300" />}
                          </div>
                        )}

                        {/* Desktop List View */}
                        <div className="hidden sm:flex flex-col space-y-1">
                          {dayBookings.slice(0, 3).map(b => {
                            const cfg = getStatusConfig(b.status)
                            return (
                              <div
                                key={b.id}
                                className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[10px] 2xl:text-[11px] truncate transition-all ${cfg.badge} ${isBlocked ? 'opacity-70' : ''}`}
                              >
                                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
                                <span className="truncate font-medium">{b.customerName.split(' ')[0]}</span>
                              </div>
                            )
                          })}
                          {dayBookings.length > 3 && (
                            <div className="text-[10px] font-medium text-stone-400 pl-1 tabular-nums">+{dayBookings.length - 3} autres</div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
          
          {/* Legend (Bottom of Calendar) */}
          <div className="px-4 py-3 bg-[#FAF7F6] border-t border-[#EFE4E6] flex flex-wrap items-center gap-4 text-[11px] text-stone-500">
            <span className="font-semibold uppercase tracking-[0.08em] text-stone-400 mr-1 text-[10px]">Légende :</span>
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                <span>{cfg.label}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 ml-auto">
              <Lock className="w-3 h-3 text-rose-500" />
              <span>Bloqué</span>
            </div>
          </div>
        </div>

        {/* Mobile backdrop */}
        <div 
          className={`fixed inset-0 bg-stone-900/30 backdrop-blur-[2px] z-40 transition-opacity duration-300 lg:hidden ${
            selectedDay ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`} 
          onClick={() => setSelectedDay(null)} 
        />

        {/* Side panel (Desktop) & Bottom Drawer (Mobile) */}
        <div className={`
          fixed inset-x-0 bottom-0 z-50 transition-transform duration-300
          lg:static lg:z-auto lg:translate-y-0 lg:w-80 lg:flex lg:flex-col
          ${selectedDay ? 'translate-y-0' : 'translate-y-full lg:hidden'}
        `}>
          <div className="bg-white rounded-t-3xl shadow-2xl lg:shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] lg:static lg:rounded-2xl lg:border lg:border-[#EFE4E6] flex flex-col max-h-[85vh] lg:max-h-none lg:h-fit overflow-hidden">
            
            <div className="w-10 h-1 bg-stone-200 rounded-full mx-auto mt-3 mb-1 lg:hidden" />

            {selectedDay && (
              <>
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFE4E6]">
                  <div>
                    <h4 className="font-serif font-semibold text-stone-900 text-lg lg:text-base tabular-nums">
                      {selectedDay} {MONTHS_FR[month]} {year}
                    </h4>
                    {selectedBlock?.reason && (
                      <p className="text-xs text-rose-600 font-medium mt-0.5 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> {selectedBlock.reason}
                      </p>
                    )}
                  </div>
                  <button onClick={() => setSelectedDay(null)} className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 border-b border-[#F3ECEE] bg-[#FAF7F6]/70 space-y-2">
                  {!isSelectedDayBlocked && (
                    <input
                      type="text"
                      value={blockReasonInput}
                      onChange={(e) => setBlockReasonInput(e.target.value)}
                      placeholder="Motif (ex: Fermé, Complet, Congés...)"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
                    />
                  )}
                  <button 
                    onClick={handleToggleBlock}
                    disabled={isTogglingBlock}
                    className={`w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-medium transition-colors ${
                      isSelectedDayBlocked 
                        ? "bg-white text-emerald-700 border border-emerald-200/80 hover:bg-emerald-50" 
                        : "bg-rose-50 text-rose-700 hover:bg-rose-100/80 border border-rose-200/70"
                    }`}
                  >
                    {isTogglingBlock ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isSelectedDayBlocked ? (
                      <><Unlock className="w-3.5 h-3.5" /> Rouvrir les commandes</>
                    ) : (
                      <><Lock className="w-3.5 h-3.5" /> Bloquer cette date</>
                    )}
                  </button>
                </div>

                {selectedBookings.length === 0 ? (
                  <div className="px-5 py-10 text-center flex flex-col items-center">
                    <div className="w-11 h-11 bg-[#FDF7F6] border border-[#F2E7E9] rounded-2xl flex items-center justify-center mb-3">
                      <Lock className="w-4 h-4 text-stone-300" />
                    </div>
                    <p className="text-stone-400 text-sm">Aucune commande ce jour.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F3ECEE] overflow-y-auto max-h-[50vh] lg:max-h-[420px]">
                    {selectedBookings.map(b => {
                      const cfg = getStatusConfig(b.status)
                      const total = calculateBookingTotal(b)
                      return (
                        <div key={b.id} className="px-5 py-4 hover:bg-[#FDF9FA] transition-colors">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-stone-900 truncate">{b.customerName}</p>
                              <p className="text-xs text-stone-500 mt-0.5">
                                {b.prestationName} <span className="text-stone-300 px-1">·</span>{" "}
                                <span className="tabular-nums">× {b.quantity}</span>
                              </p>
                            </div>
                            <span className="font-semibold text-stone-900 text-sm tabular-nums shrink-0">{total.toFixed(0)} €</span>
                          </div>
                          {b.eventType && (
                            <p className="text-xs text-stone-400 mb-2">{b.eventType}</p>
                          )}
                          {b.allergies && (
                            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-100 font-medium rounded-lg px-2.5 py-1 mb-2 inline-block">
                              Allergies : {b.allergies}
                            </p>
                          )}
                          <div className="flex items-center justify-between mt-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${cfg.badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                              {cfg.label}
                            </span>
                            <Link
                              href={`/admin/commandes/${b.id}`}
                              className="inline-flex items-center gap-1 text-xs text-pink-700 hover:text-pink-800 font-medium transition-colors bg-[#FDF2F5] hover:bg-pink-100/70 px-2.5 py-1 rounded-lg"
                            >
                              Voir <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modale pour bloquer une période (vacances / congés) */}
      {showRangeModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-stone-900/30 backdrop-blur-[2px]" onClick={() => setShowRangeModal(false)} />
          <form onSubmit={handleBlockRange} className="relative bg-white rounded-3xl border border-[#EFE4E6] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-stone-900 flex items-center gap-2">
                <CalendarRange className="w-4 h-4 text-pink-600" />
                Bloquer une période
              </h3>
              <button type="button" onClick={() => setShowRangeModal(false)} className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-500">
              Toutes les dates comprises dans cette période seront fermées à la commande sur le site.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Du *</label>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EAE0E2] bg-white text-sm text-stone-900 tabular-nums focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Au (inclus) *</label>
                <input
                  type="date"
                  value={rangeEnd}
                  min={rangeStart || undefined}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EAE0E2] bg-white text-sm text-stone-900 tabular-nums focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Motif</label>
              <input
                type="text"
                value={rangeReason}
                onChange={(e) => setRangeReason(e.target.value)}
                placeholder="Ex: Congés d'été, Carnet complet..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE0E2] bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
              />
            </div>

            {rangeError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200/70 rounded-xl px-3 py-2 font-medium">{rangeError}</p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowRangeModal(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-stone-600 bg-white border border-[#EAE0E2] hover:bg-stone-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isBlockingRange}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-pink-600 hover:bg-pink-700 shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] flex items-center gap-2 transition-colors disabled:opacity-60"
              >
                {isBlockingRange ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                Bloquer la période
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
