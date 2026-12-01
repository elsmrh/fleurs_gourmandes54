"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { Search, Mail, Phone, ChevronDown, ChevronUp, ChevronsUpDown, ChevronLeft, ChevronRight, ArrowRight, Download } from "lucide-react"

export interface ClientData {
  email: string
  name: string
  phone: string
  totalSpent: number
  orderCount: number
  lastOrderDate: Date
}

interface ClientsTableProps {
  initialClients: ClientData[]
}

const ITEMS_PER_PAGE = 10

export default function ClientsTable({ initialClients }: ClientsTableProps) {
  const [sortKey, setSortKey] = useState<keyof ClientData>("totalSpent")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState("")

  // Filtrer par recherche
  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return initialClients
    const lowerQuery = searchQuery.toLowerCase()
    return initialClients.filter(
      c => 
        c.name.toLowerCase().includes(lowerQuery) || 
        c.email.toLowerCase().includes(lowerQuery) || 
        c.phone.includes(lowerQuery)
    )
  }, [initialClients, searchQuery])

  // Trier
  const sortedClients = useMemo(() => {
    const sorted = [...filteredClients].sort((a, b) => {
      const aVal = a[sortKey]
      const bVal = b[sortKey]
      
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1
      return 0
    })
    return sorted
  }, [filteredClients, sortKey, sortDirection])

  // Paginer
  const totalPages = Math.ceil(sortedClients.length / ITEMS_PER_PAGE)
  const paginatedClients = sortedClients.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  const handleSort = (key: keyof ClientData) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDirection("desc")
    }
    setCurrentPage(1)
  }

  const handleExportCsv = () => {
    const headers = ["Nom", "Email", "Telephone", "Commandes", "Total Depense (EUR)", "Derniere Commande"]
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`
    const rows = sortedClients.map(c => [
      escapeCsv(c.name),
      escapeCsv(c.email),
      escapeCsv(c.phone),
      c.orderCount,
      c.totalSpent.toFixed(2),
      escapeCsv(new Date(c.lastOrderDate).toLocaleDateString("fr-FR")),
    ].join(";"))

    // BOM UTF-8 pour ouverture directe dans Excel avec accents
    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `clients-fleurs-gourmandes-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const SortIcon = ({ columnKey }: { columnKey: keyof ClientData }) => {
    if (sortKey !== columnKey) return <ChevronsUpDown className="w-3.5 h-3.5 text-stone-300 inline-block ml-1" />
    if (sortDirection === "asc") return <ChevronUp className="w-3.5 h-3.5 text-pink-600 inline-block ml-1" />
    return <ChevronDown className="w-3.5 h-3.5 text-pink-600 inline-block ml-1" />
  }

  return (
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6] overflow-hidden">
      
      {/* Barre de recherche + Export CSV */}
      <div className="p-4 sm:p-5 border-b border-[#F3ECEE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-stone-400" />
          </div>
          <input
            type="text"
            placeholder="Rechercher par nom, email ou téléphone..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setCurrentPage(1)
            }}
            className="block w-full pl-10 pr-3 py-2.5 border border-[#EAE0E2] rounded-xl leading-5 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-pink-100 focus:border-pink-400 text-sm transition-all"
          />
        </div>
        {sortedClients.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FDF7F6] text-stone-700 font-medium text-xs border border-[#EAE0E2] shadow-[0_1px_2px_rgba(24,16,20,0.03)] transition-colors tabular-nums"
          >
            <Download className="w-3.5 h-3.5 text-pink-600" />
            Exporter CSV ({sortedClients.length})
          </button>
        )}
      </div>

      {sortedClients.length === 0 ? (
        <div className="p-6">
          <div className="text-center py-10 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9]">
            <p className="text-stone-500 text-sm">Aucun client trouvé.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Vue Mobile (Cartes) */}
          <div className="md:hidden divide-y divide-[#F3ECEE]">
            {paginatedClients.map((client) => {
              const isVip = initialClients.findIndex(c => c.email === client.email) < 3 && client.totalSpent > 0;
              
              return (
                <div key={client.email} className="p-4 hover:bg-[#FDF9FA] transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-semibold text-sm text-stone-900 flex items-center gap-2">
                      {client.name}
                      {isVip && (
                        <span className="bg-amber-50 border border-amber-200/70 text-amber-800 text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">VIP</span>
                      )}
                    </div>
                    <Link
                      href={`/admin/clients/${encodeURIComponent(client.email)}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-pink-700 bg-[#FDF2F5] px-2.5 py-1 rounded-lg"
                    >
                      Voir <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  
                  <div className="flex flex-col gap-1 mb-3 text-xs text-stone-600">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-stone-400" />
                      <a href={`mailto:${client.email}`} className="truncate">{client.email}</a>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-stone-400" />
                      <a href={`tel:${client.phone}`}>{client.phone}</a>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-[#F6EFF1] pt-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.08em] text-stone-400 font-semibold">Commandes</div>
                      <div className="font-semibold text-stone-900 mt-0.5 tabular-nums">{client.orderCount}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-[0.08em] text-stone-400 font-semibold">Total dépensé</div>
                      <div className="font-semibold text-emerald-700 mt-0.5 tabular-nums">{client.totalSpent.toFixed(2).replace('.00', '')} €</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Vue Desktop (Tableau) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#FAF7F6] border-b border-[#EFE4E6] text-left text-stone-500 text-[11px] font-semibold uppercase tracking-[0.08em]">
                  <th className="py-3.5 pl-6 pr-4 cursor-pointer hover:text-stone-800 select-none" onClick={() => handleSort("name")}>
                    Client <SortIcon columnKey="name" />
                  </th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4 text-center cursor-pointer hover:text-stone-800 select-none" onClick={() => handleSort("orderCount")}>
                    Commandes <SortIcon columnKey="orderCount" />
                  </th>
                  <th className="py-3.5 px-4 text-right cursor-pointer hover:text-stone-800 select-none" onClick={() => handleSort("totalSpent")}>
                    Total dépensé <SortIcon columnKey="totalSpent" />
                  </th>
                  <th className="py-3.5 px-4 text-right cursor-pointer hover:text-stone-800 select-none" onClick={() => handleSort("lastOrderDate")}>
                    Dernière commande <SortIcon columnKey="lastOrderDate" />
                  </th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Fiche</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECEE]">
                {paginatedClients.map((client) => {
                  const isVip = initialClients.findIndex(c => c.email === client.email) < 3 && client.totalSpent > 0;

                  return (
                    <tr key={client.email} className="hover:bg-[#FDF9FA] transition-colors group">
                      <td className="py-3.5 pl-6 pr-4">
                        <div className="font-medium text-stone-900 flex items-center gap-2">
                          {client.name}
                          {isVip && (
                            <span className="bg-amber-50 border border-amber-200/70 text-amber-800 text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider" title="Fait partie de vos 3 meilleurs clients en chiffre d'affaires">VIP</span>
                          )}
                        </div>
                        <div className="text-stone-400 text-xs mt-0.5 truncate max-w-[200px]">{client.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-stone-600">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Mail className="w-3.5 h-3.5 text-stone-400" />
                          <a href={`mailto:${client.email}`} className="hover:text-pink-600 transition-colors">{client.email}</a>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs mt-1 tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-stone-400" />
                          <a href={`tel:${client.phone}`} className="hover:text-pink-600 transition-colors">{client.phone}</a>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center justify-center bg-sky-50 border border-sky-200/60 text-sky-800 font-semibold px-2.5 py-0.5 rounded-full text-xs tabular-nums">
                          {client.orderCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-semibold text-emerald-700 text-sm tabular-nums">{client.totalSpent.toFixed(2).replace('.00', '')} €</span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-stone-500 text-xs tabular-nums">
                        {new Date(client.lastOrderDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="py-3.5 pl-4 pr-6 text-right">
                        <Link
                          href={`/admin/clients/${encodeURIComponent(client.email)}`}
                          className="inline-flex items-center justify-center w-8 h-8 text-stone-400 hover:text-pink-600 hover:bg-[#FDF2F5] rounded-lg transition-colors"
                          title="Voir la fiche client"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between border-t border-[#F3ECEE] px-5 sm:px-6 py-4 gap-4">
              <p className="text-xs text-stone-500 text-center sm:text-left tabular-nums">
                Affichage de <span className="font-semibold text-stone-800">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> à <span className="font-semibold text-stone-800">{Math.min(currentPage * ITEMS_PER_PAGE, sortedClients.length)}</span> sur <span className="font-semibold text-stone-800">{sortedClients.length}</span>
              </p>
              <div className="flex gap-2">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-xl border border-[#EAE0E2] text-stone-600 hover:bg-[#FDF7F6] disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-xl border border-[#EAE0E2] text-stone-600 hover:bg-[#FDF7F6] disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
