"use client"

import { useState } from "react"
import { Tag, Trash2, Plus, Percent, Euro, Copy, Check, Eye, EyeOff, Loader2, Calendar, AlertTriangle } from "lucide-react"
import { createPromoAction, togglePromoActiveAction, deletePromoAction } from "@/app/actions/promos"

export interface PromoItem {
  id: string
  code: string
  type: string
  value: number
  active: boolean
  maxUses: number | null
  usesCount: number
  expiresAt: string | null
}

export default function PromoManager({ initialPromos }: { initialPromos: PromoItem[] }) {
  const [promos, setPromos] = useState<PromoItem[]>(initialPromos)
  const [code, setCode] = useState("")
  const [type, setType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE")
  const [value, setValue] = useState("")
  const [maxUses, setMaxUses] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<PromoItem | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsCreating(true)
    try {
      const res = await createPromoAction({
        code,
        type,
        value: parseFloat(value),
        maxUses: maxUses ? parseInt(maxUses, 10) : null,
        expiresAt: expiresAt || null,
      })
      if (!res.success || !res.promo) {
        setError(res.error || "Erreur lors de la création.")
      } else {
        setPromos(prev => [res.promo!, ...prev])
        setCode("")
        setValue("")
        setMaxUses("")
        setExpiresAt("")
      }
    } catch {
      setError("Une erreur est survenue.")
    } finally {
      setIsCreating(false)
    }
  }

  const handleToggle = async (promo: PromoItem) => {
    setLoadingId(promo.id)
    try {
      const nextActive = !promo.active
      const res = await togglePromoActiveAction(promo.id, nextActive)
      if (res.success) {
        setPromos(prev => prev.map(p => p.id === promo.id ? { ...p, active: nextActive } : p))
      }
    } finally {
      setLoadingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return
    const targetId = confirmDelete.id
    setLoadingId(targetId)
    try {
      const res = await deletePromoAction(targetId)
      if (res.success) {
        setPromos(prev => prev.filter(p => p.id !== targetId))
        setConfirmDelete(null)
      }
    } finally {
      setLoadingId(null)
    }
  }

  const handleCopy = (promo: PromoItem) => {
    navigator.clipboard.writeText(promo.code).catch(() => {})
    setCopiedId(promo.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const getPromoState = (p: PromoItem) => {
    if (!p.active) return { label: "Désactivé", badge: "bg-stone-100 text-stone-600 border-stone-200/80", dot: "bg-stone-400" }
    if (p.expiresAt && new Date(p.expiresAt) < new Date()) return { label: "Expiré", badge: "bg-rose-50 text-rose-700 border-rose-200/70", dot: "bg-rose-400" }
    if (p.maxUses && p.usesCount >= p.maxUses) return { label: "Limite atteinte", badge: "bg-amber-50 text-amber-800 border-amber-200/70", dot: "bg-amber-400" }
    return { label: "Actif", badge: "bg-emerald-50 text-emerald-800 border-emerald-200/70", dot: "bg-emerald-500" }
  }

  return (
    <div className="space-y-6">
      {/* Formulaire de création */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6]">
        <h2 className="text-base font-semibold text-stone-900 mb-5 flex items-center gap-2">
          <Plus className="w-4 h-4 text-pink-600" /> Ajouter un code promo
        </h2>

        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-1">
              <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Code *</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                placeholder="MAMAN15"
                className="w-full px-3.5 py-2.5 uppercase font-semibold text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "PERCENTAGE" | "FIXED")}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
              >
                <option value="PERCENTAGE">Pourcentage (%)</option>
                <option value="FIXED">Montant fixe (€)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">
                Valeur ({type === "PERCENTAGE" ? "%" : "€"}) *
              </label>
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                min="0.5"
                max={type === "PERCENTAGE" ? "100" : undefined}
                step="0.01"
                placeholder="10"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Max utilisations</label>
              <input
                type="number"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                min="1"
                placeholder="Illimité"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-[0.08em] mb-1.5">Expire le</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200/70 rounded-xl px-4 py-2.5 font-medium">
              {error}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isCreating}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] transition-all"
            >
              {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Créer le code
            </button>
          </div>
        </form>
      </div>

      {/* Liste des codes */}
      <div className="bg-white rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6]">
        {promos.length === 0 ? (
          <div className="p-6">
            <div className="px-6 py-10 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9] text-center text-stone-500 text-sm">
              Aucun code promo configuré.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7F6] border-b border-[#EFE4E6]">
                <tr>
                  <th className="px-6 py-3.5 font-semibold text-stone-500 text-[11px] uppercase tracking-[0.08em]">Code promo</th>
                  <th className="px-4 py-3.5 font-semibold text-stone-500 text-[11px] uppercase tracking-[0.08em]">Réduction</th>
                  <th className="px-4 py-3.5 font-semibold text-stone-500 text-[11px] uppercase tracking-[0.08em]">Utilisations</th>
                  <th className="px-4 py-3.5 font-semibold text-stone-500 text-[11px] uppercase tracking-[0.08em]">Validité</th>
                  <th className="px-4 py-3.5 font-semibold text-stone-500 text-[11px] uppercase tracking-[0.08em]">Statut</th>
                  <th className="px-6 py-3.5 font-semibold text-right text-stone-500 text-[11px] uppercase tracking-[0.08em]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECEE]">
                {promos.map(promo => {
                  const state = getPromoState(promo)
                  return (
                    <tr key={promo.id} className={`hover:bg-[#FDF9FA] transition-colors ${!promo.active ? "opacity-60" : ""}`}>
                      <td className="px-6 py-3.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FDF2F5] text-pink-700 font-semibold tracking-wider text-xs rounded-lg border border-pink-200/70">
                            <Tag className="w-3.5 h-3.5" />
                            {promo.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(promo)}
                            title="Copier le code"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-pink-600 hover:bg-[#FDF2F5] transition-colors"
                          >
                            {copiedId === promo.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-stone-900 tabular-nums">
                        {promo.type === "PERCENTAGE" ? (
                          <span className="flex items-center gap-1 text-emerald-700"><Percent className="w-3.5 h-3.5"/> {promo.value}%</span>
                        ) : (
                          <span className="flex items-center gap-1 text-emerald-700"><Euro className="w-3.5 h-3.5"/> {promo.value} €</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-600 font-medium tabular-nums">
                        {promo.usesCount}{promo.maxUses ? ` / ${promo.maxUses}` : " (illimité)"}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 text-xs tabular-nums">
                        {promo.expiresAt ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" />
                            Jusqu&apos;au {new Date(promo.expiresAt).toLocaleDateString("fr-FR")}
                          </span>
                        ) : (
                          <span className="text-stone-400">Sans limite</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${state.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${state.dot}`} />
                          {state.label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggle(promo)}
                            disabled={loadingId === promo.id}
                            title={promo.active ? "Désactiver ce code" : "Réactiver ce code"}
                            className="p-2 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition-colors"
                          >
                            {loadingId === promo.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : promo.active ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(promo)}
                            disabled={loadingId === promo.id}
                            title="Supprimer"
                            className="text-stone-400 hover:text-rose-600 transition-colors p-2 rounded-lg hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modale de confirmation de suppression */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-stone-900/30 backdrop-blur-[2px]" onClick={() => setConfirmDelete(null)} />
          <div className="relative bg-white rounded-3xl border border-[#EFE4E6] shadow-2xl w-full max-w-md p-6">
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 shrink-0 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-stone-900">Supprimer le code {confirmDelete.code} ?</h3>
                <p className="text-sm text-stone-500 mt-1">
                  Cette action est définitive. Astuce : vous pouvez simplement le désactiver avec l&apos;icône œil pour le réutiliser plus tard.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-stone-600 bg-white border border-[#EAE0E2] hover:bg-stone-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={loadingId === confirmDelete.id}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 flex items-center gap-2 transition-colors"
              >
                {loadingId === confirmDelete.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

