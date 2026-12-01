"use client"

import { useState } from "react"
import {
  Loader2,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Edit2,
  X,
  ImagePlus,
  Check,
  AlertTriangle,
  Sparkles,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { uploadImageAction } from "@/app/actions/upload"

interface Service {
  id: string
  name: string
  description: string
  price: number
  imageUrl: string
  badge: string
  active: boolean
  order: number
  upsellServiceId?: string | null
  upsellTagline?: string | null
  upsellService?: {
    id: string
    name: string
    price: number
    active: boolean
  } | null
}

interface ServiceManagerProps {
  initialServices: Service[]
}

export default function ServiceManager({ initialServices }: ServiceManagerProps) {
  const [services, setServices] = useState<Service[]>(initialServices)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Partial<Service>>({})

  const [isAdding, setIsAdding] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Service | null>(null)

  const handleStartEdit = (service: Service | null) => {
    if (service) {
      setEditingId(service.id)
      setEditForm({
        ...service,
        upsellServiceId: service.upsellServiceId || "",
        upsellTagline: service.upsellTagline || "",
      })
    } else {
      setEditingId("NEW")
      setEditForm({
        name: "",
        description: "",
        price: 0,
        imageUrl: "",
        badge: "",
        active: true,
        upsellServiceId: "",
        upsellTagline: "",
      })
    }
  }

  const normalizeService = (data: Service): Service => ({
    ...data,
    description: data.description || "",
    imageUrl: data.imageUrl || "",
    badge: data.badge || "",
    upsellServiceId: data.upsellServiceId || "",
    upsellTagline: data.upsellTagline || "",
  })

  const handleSave = async () => {
    if (!editForm.name) return
    setIsAdding(true)
    try {
      const payload = {
        name: editForm.name,
        description: editForm.description || "",
        price: editForm.price ?? 0,
        imageUrl: editForm.imageUrl || "",
        badge: editForm.badge || "",
        active: editForm.active ?? true,
        upsellServiceId: editForm.upsellServiceId || null,
        upsellTagline: editForm.upsellTagline || null,
      }

      if (editingId === "NEW") {
        const res = await fetch("/api/services", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        if (data.id) setServices((prev) => [...prev, normalizeService(data)])
      } else {
        const res = await fetch(`/api/services/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        if (data.id) {
          setServices((prev) =>
            prev.map((s) => (s.id === data.id ? normalizeService(data) : s))
          )
        }
      }
      setEditingId(null)
    } finally {
      setIsAdding(false)
    }
  }

  const handleToggle = async (service: Service) => {
    setLoadingId(service.id)
    try {
      const res = await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !service.active }),
      })
      const data = await res.json()
      if (data.id) {
        setServices((prev) =>
          prev.map((s) => (s.id === service.id ? normalizeService(data) : s))
        )
      }
    } finally {
      setLoadingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return
    const id = confirmDelete.id
    setLoadingId(id)
    try {
      await fetch(`/api/services/${id}`, { method: "DELETE" })
      setServices((prev) =>
        prev
          .filter((s) => s.id !== id)
          .map((s) =>
            s.upsellServiceId === id
              ? { ...s, upsellServiceId: "", upsellService: null }
              : s
          )
      )
      setConfirmDelete(null)
    } finally {
      setLoadingId(null)
    }
  }

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === services.length - 1)
    )
      return

    const newIndex = direction === "up" ? index - 1 : index + 1
    const newArr = [...services]
    const temp = newArr[index]
    newArr[index] = newArr[newIndex]
    newArr[newIndex] = temp

    setServices(newArr)
    setLoadingId(temp.id)

    const payload = newArr.map((s, i) => ({ id: s.id, order: i }))
    try {
      await fetch("/api/services/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* List */}
      <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFE4E6] flex flex-wrap justify-between items-center gap-3 bg-[#FAF7F6]/80">
          <h2 className="text-sm font-semibold text-stone-800">
            Bouquets et écrins disponibles{" "}
            <span className="text-stone-400 font-normal tabular-nums">({services.length})</span>
          </h2>
          <Button
            onClick={() => handleStartEdit(null)}
            size="sm"
            className="bg-pink-600 hover:bg-pink-700 text-white rounded-xl shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] font-medium text-xs h-9 px-3.5"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Ajouter une création
          </Button>
        </div>

        {services.length === 0 && editingId !== "NEW" ? (
          <div className="p-6">
            <div className="text-center py-10 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9] text-stone-500 text-sm">
              Aucune prestation configurée.
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[#F3ECEE]">
            {services.map((service, index) => {
              const linkedUpsell =
                service.upsellService ||
                (service.upsellServiceId
                  ? services.find((s) => s.id === service.upsellServiceId)
                  : null)

              return (
                <li
                  key={service.id}
                  className={`p-4 sm:p-5 transition-colors relative ${
                    !service.active
                      ? "bg-[#FAF7F6]/60 opacity-75"
                      : "bg-white hover:bg-[#FDF9FA]"
                  }`}
                >
                  {editingId === service.id ? (
                    <EditForm
                      form={editForm}
                      setForm={setEditForm}
                      currentId={service.id}
                      allServices={services}
                      onCancel={() => setEditingId(null)}
                      onSave={handleSave}
                      isSaving={isAdding}
                    />
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
                      {/* Left: Info Block */}
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        {service.imageUrl ? (
                          <img
                            src={service.imageUrl}
                            alt=""
                            className="w-20 h-20 sm:w-22 sm:h-22 rounded-xl object-cover border border-[#EFE4E6] shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-xl bg-[#FDF7F6] flex items-center justify-center text-stone-400 text-[10px] uppercase font-medium text-center p-2 border border-[#EFE4E6] shrink-0">
                            Sans image
                          </div>
                        )}

                        <div className="flex-1 min-w-0 flex flex-col justify-center py-0.5">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-semibold text-stone-900 text-base truncate">
                              {service.name}
                            </h3>
                            {service.badge && (
                              <span className="bg-[#FDF2F5] border border-pink-200/70 text-pink-700 text-[10px] px-2.5 py-0.5 rounded-full font-medium uppercase tracking-wider whitespace-nowrap">
                                {service.badge}
                              </span>
                            )}
                            {!service.active && (
                              <span className="bg-stone-100 border border-stone-200 text-stone-500 text-[10px] px-2.5 py-0.5 rounded-full font-medium uppercase whitespace-nowrap">
                                Désactivé
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-stone-500 line-clamp-2 mt-0.5 pr-2">
                            {service.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-2.5 mt-2">
                            <p className="font-semibold text-stone-900 text-base tabular-nums">
                              {service.price} €
                            </p>
                            {linkedUpsell && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F5] border border-pink-100 px-2.5 py-0.5 text-[11px] font-medium text-pink-700">
                                <Sparkles className="w-3 h-3" />
                                Upsell → {linkedUpsell.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right/Bottom: Actions */}
                      <div className="flex items-center justify-between sm:justify-end border-t border-[#F3ECEE] sm:border-0 pt-3 sm:pt-0 mt-1 sm:mt-0 gap-3">
                        <div className="flex items-center gap-0.5 bg-[#FAF7F6] rounded-xl p-1 border border-[#EFE4E6]">
                          <button
                            onClick={() => handleMove(index, "up")}
                            disabled={loadingId !== null || index === 0}
                            className="p-1.5 text-stone-400 hover:text-stone-800 disabled:opacity-30 hover:bg-white rounded-lg transition-colors"
                            title="Monter"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <div className="w-px h-3.5 bg-[#EFE4E6] mx-0.5" />
                          <button
                            onClick={() => handleMove(index, "down")}
                            disabled={loadingId !== null || index === services.length - 1}
                            className="p-1.5 text-stone-400 hover:text-stone-800 disabled:opacity-30 hover:bg-white rounded-lg transition-colors"
                            title="Descendre"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleStartEdit(service)}
                            disabled={loadingId !== null}
                            className="p-2 rounded-xl bg-white border border-[#EAE0E2] text-stone-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors"
                            title="Modifier"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggle(service)}
                            disabled={loadingId === service.id}
                            className="p-2 rounded-xl bg-white border border-[#EAE0E2] text-stone-500 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 transition-colors"
                            title={service.active ? "Désactiver" : "Activer"}
                          >
                            {loadingId === service.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : service.active ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => setConfirmDelete(service)}
                            disabled={loadingId === service.id}
                            className="p-2 rounded-xl bg-white border border-rose-200/70 text-rose-500 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}

            {editingId === "NEW" && (
              <li className="p-5 sm:p-6 bg-[#FDF7F6]/60">
                <EditForm
                  form={editForm}
                  setForm={setEditForm}
                  currentId={null}
                  allServices={services}
                  onCancel={() => setEditingId(null)}
                  onSave={handleSave}
                  isSaving={isAdding}
                />
              </li>
            )}
          </ul>
        )}
      </div>

      {confirmDelete && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-stone-900/30 backdrop-blur-[2px]"
            onClick={() => setConfirmDelete(null)}
          />
          <div className="relative bg-white rounded-3xl border border-[#EFE4E6] shadow-2xl w-full max-w-md p-6">
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 shrink-0 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-stone-900">
                  Supprimer « {confirmDelete.name} » ?
                </h3>
                <p className="text-sm text-stone-500 mt-1">
                  Cette création sera définitivement retirée du catalogue. Astuce : vous pouvez
                  simplement la masquer avec l&apos;icône œil.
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

function EditForm({
  form,
  setForm,
  currentId,
  allServices,
  onCancel,
  onSave,
  isSaving,
}: {
  form: Partial<Service>
  setForm: React.Dispatch<React.SetStateAction<Partial<Service>>>
  currentId: string | null
  allServices: Service[]
  onCancel: () => void
  onSave: () => void
  isSaving: boolean
}) {
  const [isUploading, setIsUploading] = useState(false)

  const upsellCandidates = allServices.filter((s) => s.id !== currentId)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const url = await uploadImageAction(formData)
      setForm((prev) => ({ ...prev, imageUrl: url }))
    } catch (error) {
      console.error(error)
      alert("Erreur lors de l'upload de l'image.")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_8px_28px_-12px_rgba(24,16,20,0.08)] border border-[#EFE4E6] my-1">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-serif text-lg font-semibold text-stone-900">
          {currentId ? "Modifier la création" : "Nouvelle création"}
        </h3>
        <button
          onClick={onCancel}
          className="text-stone-400 hover:text-stone-700 transition-colors bg-[#FAF7F6] hover:bg-stone-100 p-2 rounded-xl"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
        {/* Left: Image Upload */}
        <div className="md:col-span-4 flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Image de la création</label>
          <label className="relative flex flex-col items-center justify-center w-full aspect-square border border-dashed border-[#DFCFD3] hover:border-pink-400 rounded-2xl bg-[#FDF7F6]/70 hover:bg-[#FDF2F5]/60 transition-all cursor-pointer overflow-hidden group">
            {form.imageUrl ? (
              <>
                <img
                  src={form.imageUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                  <ImagePlus className="w-6 h-6 text-white" />
                  <span className="text-white font-medium text-xs">Modifier l&apos;image</span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center text-stone-400 group-hover:text-pink-600 transition-colors">
                <ImagePlus className="w-7 h-7 mb-2 opacity-60" />
                <span className="text-sm font-medium">Ajouter une photo</span>
                <span className="text-[10px] font-medium uppercase tracking-wider mt-1 opacity-60">
                  JPG, PNG (max 5MB)
                </span>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
            {isUploading && (
              <div className="absolute inset-0 bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center z-10">
                <Loader2 className="w-6 h-6 animate-spin text-pink-600 mb-2" />
                <span className="text-xs font-medium text-pink-700">
                  Envoi en cours...
                </span>
              </div>
            )}
          </label>
        </div>

        {/* Right: Form fields */}
        <div className="md:col-span-8 flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Nom de la création</label>
              <Input
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Bouquet Charme"
                className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Prix (€)</label>
              <Input
                type="number"
                step="0.5"
                value={form.price ?? ""}
                onChange={(e) =>
                  setForm({ ...form, price: parseFloat(e.target.value) || 0 })
                }
                placeholder="35"
                className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10 tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Description</label>
            <textarea
              rows={3}
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Ex: 12 cupcakes • 2 parfums au choix • Idéal pour un anniversaire..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EAE0E2] text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 rounded-xl resize-y transition-all"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Badge (Optionnel)</label>
              <span className="text-[11px] text-stone-400">
                Met en valeur le produit
              </span>
            </div>
            <Input
              value={form.badge || ""}
              onChange={(e) => setForm({ ...form, badge: e.target.value })}
              placeholder="Ex: BEST-SELLER, NOUVEAUTÉ..."
              className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10 font-medium text-pink-700 placeholder:text-stone-400 placeholder:font-normal"
            />
          </div>

          {/* Section Montée en gamme (Upsell) */}
          <div className="rounded-2xl border border-[#EFE4E6] bg-[#FDF7F6]/70 p-4 space-y-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-pink-600" />
              <h4 className="text-sm font-semibold text-stone-900">Montée en gamme (Upsell)</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-stone-600">
                  Suggérer en montée en gamme
                </label>
                <select
                  value={form.upsellServiceId || ""}
                  onChange={(e) =>
                    setForm({ ...form, upsellServiceId: e.target.value })
                  }
                  className="h-10 rounded-xl border border-[#EAE0E2] bg-white px-3 text-sm text-stone-800 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
                >
                  <option value="">Aucune</option>
                  {upsellCandidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name} ({candidate.price} €)
                      {!candidate.active ? " — désactivé" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-stone-600">
                  Phrase d&apos;accroche (optionnel)
                </label>
                <Input
                  value={form.upsellTagline || ""}
                  onChange={(e) =>
                    setForm({ ...form, upsellTagline: e.target.value })
                  }
                  placeholder="ex. « +5 cupcakes et un volume encore plus généreux »"
                  className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 mt-7 pt-5 border-t border-[#F3ECEE]">
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={isSaving || isUploading}
          className="w-full sm:w-auto rounded-xl border-[#EAE0E2] hover:bg-stone-50 text-stone-600 font-medium h-10 px-5"
        >
          Annuler
        </Button>
        <Button
          onClick={onSave}
          disabled={isSaving || isUploading || !form.name}
          className="w-full sm:w-auto rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-medium shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] h-10 px-5"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Check className="w-4 h-4 mr-2" />
          )}
          Enregistrer la création
        </Button>
      </div>
    </div>
  )
}
