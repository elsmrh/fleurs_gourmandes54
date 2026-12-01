"use client"

import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { Search, CalendarDays, Loader2, ChevronLeft, ChevronRight } from "lucide-react"
import { useState, useEffect, useTransition } from "react"

/** Date locale → "YYYY-MM-DD" (sans passer par l'UTC, qui décalait d'un jour). */
function formatYMD(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** "YYYY-MM-DD" → Date locale à minuit. */
function parseLocalDay(value: string) {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export default function OrderFilters({ 
  initialDateStart = "", 
  initialDateEnd = "" 
}: { 
  initialDateStart?: string; 
  initialDateEnd?: string 
} = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  
  const currentQ = searchParams.get("q") || ""
  const currentSort = searchParams.get("sort") || "created_desc"
  const currentDateStart = searchParams.has("dateStart") ? searchParams.get("dateStart") || "" : initialDateStart
  const currentDateEnd = searchParams.has("dateEnd") ? searchParams.get("dateEnd") || "" : initialDateEnd
  
  const [search, setSearch] = useState(currentQ)
  
  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      if (search !== currentQ) {
        updateFilters({ q: search })
      }
    }, 400)
    return () => clearTimeout(t)
  }, [search])
  
  const updateFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete("page") // Reset page when filters change
    
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v)
      else params.delete(k)
    })
    
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
    })
  }

  const handleShiftMonth = (offset: number) => {
    const baseDate = currentDateStart ? parseLocalDay(currentDateStart) : new Date()
    const newDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1)
    const lastDay = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0)

    updateFilters({
      dateStart: formatYMD(newDate),
      dateEnd: formatYMD(lastDay)
    })
  }

  const hasDateFilter = Boolean(currentDateStart || currentDateEnd)
  
  let displayMonth = ""
  const dStart = currentDateStart ? parseLocalDay(currentDateStart) : new Date()
  const dEnd = currentDateEnd ? parseLocalDay(currentDateEnd) : new Date()
  
  if (!hasDateFilter) {
    displayMonth = "Toutes les dates"
  } else if (currentDateStart && currentDateEnd) {
    const isSameMonth = dStart.getMonth() === dEnd.getMonth() && dStart.getFullYear() === dEnd.getFullYear()
    if (isSameMonth) {
      displayMonth = dStart.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    } else if (dStart.getFullYear() === dEnd.getFullYear()) {
      displayMonth = `${dStart.toLocaleDateString('fr-FR', { month: 'long' })} - ${dEnd.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
    } else {
      displayMonth = `${dStart.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })} - ${dEnd.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}`
    }
  } else if (currentDateStart) {
    displayMonth = `Depuis le ${dStart.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
  } else {
    displayMonth = `Jusqu'au ${dEnd.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
  }

  const todayYMD = formatYMD(new Date())
  const isUpcoming = currentDateStart === todayYMD && !currentDateEnd

  return (
    <div className="bg-white rounded-2xl border border-[#EFE4E6] p-4 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] relative">
      {isPending && (
        <div className="absolute -top-2 -right-2 z-10 bg-white shadow-md rounded-full p-1.5 border border-[#EFE4E6]">
          <Loader2 className="w-4 h-4 text-pink-600 animate-spin" />
        </div>
      )}

      {/* Navigation Rapide des Mois */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center gap-1 bg-[#F5EEF0]/80 p-1 rounded-xl border border-[#EFE4E6]/60 self-start">
          <button
            onClick={() => updateFilters({ dateStart: null, dateEnd: null })}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              !hasDateFilter
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Toutes
          </button>
          <button
            onClick={() => updateFilters({ dateStart: todayYMD, dateEnd: null, sort: "event_asc" })}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              isUpcoming
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            À venir
          </button>
        </div>
        <div className="flex items-center gap-1.5 bg-[#FAF7F6] rounded-xl p-1 border border-[#EFE4E6] w-full sm:w-auto justify-between sm:justify-start">
          <button onClick={() => handleShiftMonth(-1)} aria-label="Mois précédent" className="p-1.5 hover:bg-white rounded-lg transition-all text-stone-500 hover:text-stone-900 hover:shadow-xs">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-stone-700 capitalize min-w-[136px] text-center tabular-nums">
            {displayMonth}
          </span>
          <button onClick={() => handleShiftMonth(1)} aria-label="Mois suivant" className="p-1.5 hover:bg-white rounded-lg transition-all text-stone-500 hover:text-stone-900 hover:shadow-xs">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {/* Recherche */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher (client, email, création)..."
            className="w-full bg-white border border-[#EAE0E2] rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 transition-all"
          />
        </div>
        
        {/* Filtres (Dates + Tri) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
           {/* Date Du */}
           <div className="bg-[#FAF7F6]/80 rounded-xl px-3.5 py-2 flex flex-col justify-center border border-[#EFE4E6] focus-within:bg-white focus-within:border-pink-400 focus-within:ring-2 focus-within:ring-pink-100 transition-all">
             <span className="text-[10px] uppercase font-semibold text-stone-400 mb-0.5 tracking-[0.08em]">Date début</span>
             <input 
               type="date" 
               value={currentDateStart}
               onChange={(e) => updateFilters({ dateStart: e.target.value })}
               className="bg-transparent border-none text-xs font-medium text-stone-800 focus:outline-none cursor-pointer p-0 w-full tabular-nums" 
             />
           </div>
           
           {/* Date Au */}
           <div className="bg-[#FAF7F6]/80 rounded-xl px-3.5 py-2 flex flex-col justify-center border border-[#EFE4E6] focus-within:bg-white focus-within:border-pink-400 focus-within:ring-2 focus-within:ring-pink-100 transition-all">
             <span className="text-[10px] uppercase font-semibold text-stone-400 mb-0.5 tracking-[0.08em]">Date fin</span>
             <input 
               type="date" 
               value={currentDateEnd}
               onChange={(e) => updateFilters({ dateEnd: e.target.value })}
               className="bg-transparent border-none text-xs font-medium text-stone-800 focus:outline-none cursor-pointer p-0 w-full tabular-nums" 
             />
           </div>
           
           {/* Tri */}
           <div className="col-span-2 md:col-span-2 bg-[#FAF7F6]/80 rounded-xl px-3.5 py-2 flex flex-col justify-center border border-[#EFE4E6] focus-within:bg-white focus-within:border-pink-400 focus-within:ring-2 focus-within:ring-pink-100 transition-all">
             <span className="text-[10px] uppercase font-semibold text-stone-400 mb-0.5 tracking-[0.08em]">Trier par</span>
             <select 
               value={currentSort}
               onChange={(e) => updateFilters({ sort: e.target.value })}
               className="bg-transparent border-none text-xs font-medium text-stone-800 focus:outline-none cursor-pointer p-0 w-full"
             >
               <option value="created_desc">Plus récentes (Création)</option>
               <option value="event_asc">Date événement (Proche)</option>
               <option value="event_desc">Date événement (Lointaine)</option>
             </select>
           </div>
        </div>
      </div>
    </div>
  )
}

