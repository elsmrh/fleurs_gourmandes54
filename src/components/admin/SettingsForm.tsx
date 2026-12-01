"use client"

import { useState } from "react"
import { Megaphone, ShieldAlert, Save, Loader2, CheckCircle2, FileText } from "lucide-react"
import { updateSettings } from "@/app/actions/settings"

interface SettingsFormProps {
  initialMaxOrders: string
  initialMaxRevenue: string
  initialBannerActive: boolean
  initialBannerText: string
  initialBusinessAddress: string
  initialBusinessSiret: string
  initialDepositPercent: string
}

export default function SettingsForm({
  initialMaxOrders,
  initialMaxRevenue,
  initialBannerActive,
  initialBannerText,
  initialBusinessAddress,
  initialBusinessSiret,
  initialDepositPercent,
}: SettingsFormProps) {
  const [bannerActive, setBannerActive] = useState(initialBannerActive)
  const [bannerText, setBannerText] = useState(initialBannerText)
  const [isSaving, setIsSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSaving(true)
    setSavedSuccess(false)
    setError(null)
    try {
      const formData = new FormData(e.currentTarget)
      await updateSettings(formData)
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 4000)
    } catch {
      setError("Une erreur est survenue lors de l'enregistrement.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Anti-surmenage (Blocage auto) */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6]">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100/80 flex items-center justify-center text-amber-600 shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-stone-900">Blocage automatique (anti-surmenage)</h2>
            <p className="text-xs sm:text-sm text-stone-500">Bloquez automatiquement les nouvelles commandes sur une journée si un seuil est atteint.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-stone-500 mb-1.5">
              Nombre de commandes MAX par jour
            </label>
            <input 
              type="number" 
              name="max_orders_per_day" 
              defaultValue={initialMaxOrders}
              placeholder="Ex: 5"
              min="1"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
            />
            <p className="text-xs text-stone-400 mt-1.5">Laissez vide pour ne pas limiter au nombre.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-stone-500 mb-1.5">
              Chiffre d&apos;affaires MAX par jour (€)
            </label>
            <input 
              type="number" 
              name="max_revenue_per_day" 
              defaultValue={initialMaxRevenue}
              placeholder="Ex: 500"
              min="1"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
            />
            <p className="text-xs text-stone-400 mt-1.5">Laissez vide pour ne pas limiter au montant.</p>
          </div>
        </div>
      </div>

      {/* Bannière publique */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6]">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100/80 flex items-center justify-center text-sky-600 shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-stone-900">Bannière d&apos;annonce publique</h2>
            <p className="text-xs sm:text-sm text-stone-500">Affichez un message tout en haut de votre site client.</p>
          </div>
        </div>

        <div className="space-y-5">
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input 
              type="checkbox" 
              name="public_banner_active" 
              value="true"
              checked={bannerActive}
              onChange={(e) => setBannerActive(e.target.checked)}
              className="w-4 h-4 rounded accent-pink-600 focus:ring-pink-400 border-stone-300"
            />
            <span className="text-sm font-medium text-stone-900">Activer la bannière sur le site</span>
            {bannerActive && (
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#FDF2F5] border border-pink-200/70 text-pink-700">Active</span>
            )}
          </label>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-stone-500 mb-1.5">
              Texte de la bannière
            </label>
            <input 
              type="text" 
              name="public_banner_text" 
              value={bannerText}
              onChange={(e) => setBannerText(e.target.value)}
              placeholder="Ex: 🌸 Carnet de commandes complet en Août 🌸"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
            />
          </div>

          {/* Aperçu en direct */}
          {bannerText.trim() && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-400 mb-2">
                Aperçu sur le site {bannerActive ? "(visible par les clients)" : "(actuellement masquée)"}
              </p>
              <div className={`bg-[#FDF2F5] border border-pink-200/70 rounded-xl py-2.5 px-4 flex items-center justify-center gap-3 overflow-hidden ${!bannerActive ? "opacity-55" : ""}`}>
                <span className="text-pink-400 text-xs">✨</span>
                <span className="text-pink-900 text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] truncate">
                  {bannerText}
                </span>
                <span className="text-pink-400 text-xs">✨</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Informations Devis & Facture */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] border border-[#EFE4E6]">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-[#FDF2F5] border border-pink-100/80 flex items-center justify-center text-pink-600 shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-stone-900">Devis et factures</h2>
            <p className="text-xs sm:text-sm text-stone-500">Informations affichées sur vos devis et factures imprimables.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-stone-500 mb-1.5">
              N° SIRET (optionnel)
            </label>
            <input 
              type="text" 
              name="business_siret" 
              defaultValue={initialBusinessSiret}
              placeholder="Ex: 123 456 789 00012"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-stone-500 mb-1.5">
              Adresse / Ville
            </label>
            <input 
              type="text" 
              name="business_address" 
              defaultValue={initialBusinessAddress}
              placeholder="Nancy, Meurthe-et-Moselle"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-stone-500 mb-1.5">
              Acompte sur devis (%)
            </label>
            <input 
              type="number" 
              name="default_deposit_percent" 
              defaultValue={initialDepositPercent}
              placeholder="Ex: 30"
              min="0"
              max="100"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EAE0E2] bg-white text-stone-900 placeholder:text-stone-400 tabular-nums focus:ring-2 focus:ring-pink-100 focus:border-pink-400 outline-none transition-all"
            />
            <p className="text-xs text-stone-400 mt-1.5">Affiche le montant d&apos;acompte demandé sur les devis.</p>
          </div>
        </div>
      </div>

      {/* Feedback & Bouton Enregistrer */}
      <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
        {savedSuccess && (
          <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-4 py-2.5 rounded-xl text-xs font-medium animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Modifications enregistrées !
          </div>
        )}
        {error && (
          <div className="text-rose-700 bg-rose-50 border border-rose-200/80 px-4 py-2.5 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}
        <button 
          type="submit"
          disabled={isSaving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white text-sm font-medium py-2.5 px-6 rounded-xl shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] transition-all active:scale-[0.99]"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
      </div>
    </form>
  )
}

