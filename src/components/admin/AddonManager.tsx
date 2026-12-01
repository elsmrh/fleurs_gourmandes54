"use client"

import { useState } from "react"
import {
  Loader2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit2,
  X,
  ImagePlus,
  Check,
  AlertTriangle,
  Gift,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { uploadImageAction } from "@/app/actions/upload"

interface AddonItem {
  id: string
  name: string
  description: string
  price: number
  imageUrl: string
  isActive: boolean
  sortOrder: number
}

interface AddonManagerProps {
  initialAddons: AddonItem[]
}

export default function AddonManager({ initialAddons }: AddonManagerProps) {
  const [addons, setAddons] = useState<AddonItem[]>(initialAddons)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Partial<AddonItem>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<AddonItem | null>(null)

  const normalizeAddon = (data: AddonItem): AddonItem => ({
    ...data,
    description: data.description || "",
    imageUrl: data.imageUrl || "",
  })

  const sortAddons = (list: AddonItem[]) =>
    [...list].sort((a, b) => a.sortOrder - b.sortOrder)

  const handleStartEdit = (addon: AddonItem | null) => {
    if (addon) {
      setEditingId(addon.id)
      setEditForm(addon)
    } else {
      setEditingId("NEW")
      setEditForm({
        name: "",
        description: "",
        price: 5,
        imageUrl: "",
        isActive: true,
        sortOrder: addons.length,
      })
    }
  }

  const handleSave = async () => {
    if (!editForm.name?.trim()) return
    setIsSaving(true)
    try {
      const payload = {
        name: editForm.name.trim(),
        description: editForm.description?.trim() || "",
        price: Number(editForm.price) || 0,
        imageUrl: editForm.imageUrl || "",
        isActive: editForm.isActive ?? true,
        sortOrder: Number.isInteger(Number(editForm.sortOrder))
          ? Number(editForm.sortOrder)
          : addons.length,
      }

      if (editingId === "NEW") {
        const res = await fetch("/api/addons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        if (data.id) {
          setAddons((prev) => sortAddons([...prev, normalizeAddon(data)]))
        }
      } else {
        const res = await fetch(`/api/addons/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        if (data.id) {
          setAddons((prev) =>
            sortAddons(prev.map((a) => (a.id === data.id ? normalizeAddon(data) : a)))
          )
        }
      }
      setEditingId(null)
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (addon: AddonItem) => {
    setLoadingId(addon.id)
    try {
      const res = await fetch(`/api/addons/${addon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !addon.isActive }),
      })
      const data = await res.json()
      if (data.id) {
        setAddons((prev) =>
          prev.map((a) => (a.id === addon.id ? normalizeAddon(data) : a))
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
      const res = await fetch(`/api/addons/${id}`, { method: "DELETE" })
      if (res.ok) {
        setAddons((prev) => prev.filter((a) => a.id !== id))
        setConfirmDelete(null)
      }
    } finally {
      setLoadingId(null)
    }
  }

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === addons.length - 1)
    )
      return

    const newIndex = direction === "up" ? index - 1 : index + 1
    const newArr = [...addons]
    const temp = newArr[index]
    newArr[index] = newArr[newIndex]
    newArr[newIndex] = temp

    const reindexed = newArr.map((item, idx) => ({ ...item, sortOrder: idx }))
    setAddons(reindexed)
    setLoadingId(temp.id)

    try {
      await fetch("/api/addons/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          reindexed.map((a) => ({ id: a.id, sortOrder: a.sortOrder }))
        ),
      })
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFE4E6] flex flex-wrap justify-between items-center gap-3 bg-[#FAF7F6]/80">
          <h2 className="text-sm font-semibold text-stone-800">
            Options disponibles{" "}
            <span className="text-stone-400 font-normal tabular-nums">({addons.length})</span>
          </h2>
          <Button
            onClick={() => handleStartEdit(null)}
            size="sm"
            className="bg-pink-600 hover:bg-pink-700 text-white rounded-xl shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] font-medium text-xs h-9 px-3.5"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Ajouter une option
          </Button>
        </div>

        {addons.length === 0 && editingId !== "NEW" ? (
          <div className="p-6">
            <div className="text-center py-12 px-4 rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9]">
              <div className="w-11 h-11 rounded-2xl bg-[#FDF2F5] border border-pink-100 text-pink-600 flex items-center justify-center mx-auto mb-3">
                <Gift className="w-5 h-5" />
              </div>
              <p className="font-semibold text-stone-900">Aucune option configurée</p>
              <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
                Créez vos premiers extras (carte calligraphiée, topper doré, ruban personnalisé…) pour les proposer à l&apos;étape 2 de `/commander`.
              </p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[#F3ECEE]">
            {addons.map((addon, index) => (
              <li
                key={addon.id}
                className={`p-4 sm:p-5 transition-colors relative ${
                  !addon.isActive
                    ? "bg-[#FAF7F6]/60 opacity-75"
                    : "bg-white hover:bg-[#FDF9FA]"
                }`}
              >
                {editingId === addon.id ? (
                  <AddonEditForm
                    form={editForm}
                    setForm={setEditForm}
                    isNew={false}
                    onCancel={() => setEditingId(null)}
                    onSave={handleSave}
                    isSaving={isSaving}
                  />
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
                    {/* Left: Thumbnail + info */}
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {addon.imageUrl ? (
                        <img
                          src={addon.imageUrl}
                          alt=""
                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-[#EFE4E6] shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#FDF2F5] flex items-center justify-center text-pink-600 border border-pink-100/80 shrink-0">
                          <Gift className="w-5 h-5" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 py-0.5">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-semibold text-stone-900 text-base truncate">
                            {addon.name}
                          </h3>
                          <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FAF7F6] border border-[#EFE4E6] text-stone-500 tabular-nums">
                            Ordre #{addon.sortOrder + 1}
                          </span>
                          {!addon.isActive && (
                            <span className="bg-stone-100 border border-stone-200 text-stone-500 text-[10px] px-2.5 py-0.5 rounded-full font-medium uppercase">
                              Inactif
                            </span>
                          )}
                        </div>
                        {addon.description && (
                          <p className="text-xs sm:text-sm text-stone-500 line-clamp-2 pr-2">
                            {addon.description}
                          </p>
                        )}
                        <p className="font-semibold text-stone-900 mt-1.5 text-sm sm:text-base tabular-nums">
                          +{addon.price} €
                        </p>
                      </div>
                    </div>

                    {/* Right: Quick Active Switch + Reorder + Actions */}
                    <div className="flex items-center justify-between sm:justify-end border-t border-[#F3ECEE] sm:border-0 pt-3 sm:pt-0 gap-3 sm:gap-4">
                      {/* Interrupteur Actif/Inactif rapide */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={addon.isActive}
                        disabled={loadingId === addon.id}
                        onClick={() => handleToggleActive(addon)}
                        className="inline-flex items-center gap-2 text-xs font-medium text-stone-600"
                        title={addon.isActive ? "Désactiver l'option" : "Activer l'option"}
                      >
                        <span
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            addon.isActive ? "bg-pink-600" : "bg-stone-200"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              addon.isActive ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </span>
                        <span className="hidden md:inline">
                          {addon.isActive ? "Actif" : "Inactif"}
                        </span>
                      </button>

                      {/* Ordre */}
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
                          disabled={loadingId !== null || index === addons.length - 1}
                          className="p-1.5 text-stone-400 hover:text-stone-800 disabled:opacity-30 hover:bg-white rounded-lg transition-colors"
                          title="Descendre"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Edit & Delete */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleStartEdit(addon)}
                          disabled={loadingId !== null}
                          className="p-2 rounded-xl bg-white border border-[#EAE0E2] text-stone-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(addon)}
                          disabled={loadingId === addon.id}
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
            ))}

            {editingId === "NEW" && (
              <li className="p-5 sm:p-6 bg-[#FDF7F6]/60">
                <AddonEditForm
                  form={editForm}
                  setForm={setEditForm}
                  isNew={true}
                  onCancel={() => setEditingId(null)}
                  onSave={handleSave}
                  isSaving={isSaving}
                />
              </li>
            )}
          </ul>
        )}
      </div>

      {/* Modale de suppression sécurisée */}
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
                  Cette option ne sera plus proposée aux prochains clients. Les commandes passées conservent intégralement leur historique et leurs prix figés.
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

function AddonEditForm({
  form,
  setForm,
  isNew,
  onCancel,
  onSave,
  isSaving,
}: {
  form: Partial<AddonItem>
  setForm: React.Dispatch<React.SetStateAction<Partial<AddonItem>>>
  isNew: boolean
  onCancel: () => void
  onSave: () => void
  isSaving: boolean
}) {
  const [isUploading, setIsUploading] = useState(false)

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
          {isNew ? "Nouvelle option cadeau" : "Modifier l'option"}
        </h3>
        <button
          onClick={onCancel}
          className="text-stone-400 hover:text-stone-700 transition-colors bg-[#FAF7F6] hover:bg-stone-100 p-2 rounded-xl"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
        {/* Left: Optional Image Upload */}
        <div className="md:col-span-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Photo (optionnel)</label>
            {form.imageUrl && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, imageUrl: "" }))}
                className="text-xs text-rose-600 hover:text-rose-700 font-medium"
              >
                Retirer
              </button>
            )}
          </div>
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
              <div className="flex flex-col items-center text-stone-400 group-hover:text-pink-600 transition-colors p-4 text-center">
                <ImagePlus className="w-7 h-7 mb-2 opacity-60" />
                <span className="text-sm font-medium">Ajouter une photo</span>
                <span className="text-[10px] font-medium uppercase tracking-wider mt-1 opacity-60">
                  Sinon icône cadeau affichée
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

        {/* Right: Form Fields */}
        <div className="md:col-span-8 flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Nom de l&apos;option *</label>
              <Input
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Carte calligraphiée à la main"
                className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Prix (€) *</label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={form.price ?? ""}
                onChange={(e) =>
                  setForm({ ...form, price: parseFloat(e.target.value) || 0 })
                }
                placeholder="5"
                className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10 tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Description courte</label>
            <textarea
              rows={2}
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Ex: Carton nacré avec votre message écrit à la plume dorée."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EAE0E2] text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 rounded-xl resize-y transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.06em] text-stone-500">Ordre d&apos;affichage</label>
              <Input
                type="number"
                min="0"
                step="1"
                value={form.sortOrder ?? 0}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })
                }
                className="bg-white border-[#EAE0E2] focus-visible:border-pink-400 focus-visible:ring-pink-100 rounded-xl h-10 tabular-nums"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#EAE0E2] bg-[#FAF7F6] px-4 h-10">
              <span className="text-sm font-medium text-stone-700">Option active</span>
              <button
                type="button"
                role="switch"
                aria-checked={form.isActive ?? true}
                onClick={() =>
                  setForm({ ...form, isActive: !(form.isActive ?? true) })
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  form.isActive ?? true ? "bg-pink-600" : "bg-stone-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    form.isActive ?? true ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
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
          disabled={isSaving || isUploading || !form.name?.trim()}
          className="w-full sm:w-auto rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-medium shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] h-10 px-5"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Check className="w-4 h-4 mr-2" />
          )}
          Enregistrer l&apos;option
        </Button>
      </div>
    </div>
  )
}
