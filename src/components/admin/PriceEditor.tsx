"use client"

import { useState } from "react"
import { Pencil, X, Check, Loader2, Plus, Trash2 } from "lucide-react"
import { updateOrderLines } from "@/app/actions/order-lines"

interface Supplement {
  name: string
  price: number
}

interface OrderAddonItem {
  id: string
  name: string
  price: number
  quantity: number
}

interface PriceEditorProps {
  bookingId: string
  prestationName: string
  initialPrice: number
  quantity: number
  initialSupplements: Supplement[]
  addons?: OrderAddonItem[]
  discountAmount?: number
}

export default function PriceEditor({
  bookingId,
  prestationName: initialName,
  initialPrice,
  quantity: initialQuantity,
  initialSupplements,
  addons = [],
  discountAmount = 0,
}: PriceEditorProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
  const [name, setName] = useState(initialName)
  const [price, setPrice] = useState(initialPrice.toString())
  const [quantity, setQuantity] = useState(initialQuantity.toString())
  const [supplements, setSupplements] = useState<Supplement[]>(initialSupplements)

  const parsedPrice = parseFloat(price) || 0
  const parsedQuantity = parseInt(quantity) || 1
  const addonsTotal = addons.reduce((acc, a) => acc + (Number(a.price) || 0) * (Number(a.quantity) || 1), 0)
  const supplementsTotal = supplements.reduce((acc, sup) => acc + sup.price, 0)
  const total = Math.max(0, (parsedPrice * parsedQuantity) + addonsTotal + supplementsTotal - (discountAmount || 0))

  const currentParsedPrice = initialPrice
  const currentTotal = Math.max(
    0,
    (currentParsedPrice * initialQuantity) +
      addonsTotal +
      initialSupplements.reduce((acc, sup) => acc + sup.price, 0) -
      (discountAmount || 0)
  )

  const handleSave = async () => {
    if (parsedPrice < 0 || parsedQuantity < 1 || !name.trim()) return

    setIsSaving(true)
    const result = await updateOrderLines(bookingId, name, parsedPrice, parsedQuantity, supplements)
    setIsSaving(false)
    
    if (result.success) {
      setIsEditing(false)
    } else {
      alert("Erreur lors de la modification")
    }
  }

  const addSupplement = () => {
    setSupplements([...supplements, { name: "Livraison", price: 10 }])
  }

  const updateSupplement = (index: number, key: keyof Supplement, value: string | number) => {
    const newSupplements = [...supplements]
    newSupplements[index] = { ...newSupplements[index], [key]: value }
    setSupplements(newSupplements)
  }

  const removeSupplement = (index: number) => {
    setSupplements(supplements.filter((_, i) => i !== index))
  }

  const handleCancel = () => {
    setIsEditing(false)
    setName(initialName)
    setPrice(initialPrice.toString())
    setQuantity(initialQuantity.toString())
    setSupplements(initialSupplements)
  }

  if (!isEditing) {
    return (
      <div className="space-y-3 text-sm">
        <div className="flex justify-between items-center bg-[#FAF7F6] border border-[#F0E6E8] px-4 py-2.5 rounded-xl group cursor-pointer hover:bg-[#FDF2F5]/60 transition-colors" onClick={() => setIsEditing(true)}>
          <span className="text-stone-500 font-medium">Ligne principale</span>
          <div className="flex items-center gap-3">
            <span className="font-semibold text-stone-900 tabular-nums">{initialQuantity} × {initialPrice} €</span>
            <div className="p-1 text-stone-300 group-hover:text-pink-600 rounded transition-all">
              <Pencil className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
        
        {addons.length > 0 && (
          <div className="pl-4 pr-3 py-2.5 space-y-1.5 border-l-2 border-pink-300 ml-1 bg-[#FDF2F5]/50 rounded-r-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-pink-700">
              Options et extras commandés (figés)
            </p>
            {addons.map((addon) => (
              <div key={addon.id} className="flex justify-between items-center text-stone-700">
                <span className="text-xs font-medium">
                  + {addon.name}
                  {addon.quantity > 1 ? ` × ${addon.quantity}` : ""}
                </span>
                <span className="font-semibold text-xs text-pink-700 tabular-nums">
                  +{(addon.price * addon.quantity).toFixed(2).replace(".00", "")} €
                </span>
              </div>
            ))}
          </div>
        )}

        {initialSupplements.length > 0 && (
          <div className="pl-4 pr-2 py-2 space-y-1.5 border-l-2 border-[#EAE0E2] ml-1">
            {initialSupplements.map((sup, idx) => (
              <div key={idx} className="flex justify-between items-center text-stone-600">
                <span className="text-xs">+ {sup.name}</span>
                <span className="font-medium text-xs tabular-nums">{sup.price} €</span>
              </div>
            ))}
          </div>
        )}

        {discountAmount > 0 && (
          <div className="flex justify-between items-center px-3 text-xs text-emerald-700 font-medium tabular-nums">
            <span>Remise code promo</span>
            <span>−{discountAmount.toFixed(2).replace(".00", "")} €</span>
          </div>
        )}

        <div className="flex justify-between items-center border-t border-[#F3ECEE] pt-4 mt-2 px-2">
          <span className="font-semibold text-stone-600 uppercase tracking-[0.08em] text-xs">Total</span>
          <span className="font-semibold text-pink-700 text-xl tabular-nums">{currentTotal.toFixed(2).replace(".00", "")} €</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 text-sm bg-[#FDF7F6]/70 -mx-2 px-3 py-3.5 rounded-xl border border-[#EFE4E6]">
      
      {/* Main Line */}
      <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-[#EFE4E6]">
        <label className="text-[10px] font-semibold text-pink-700 uppercase tracking-[0.08em]">Ligne principale</label>
        <div className="flex flex-col gap-2">
          <input 
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-3 py-2 border border-[#EAE0E2] rounded-xl text-stone-900 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 bg-white font-medium"
            placeholder="Nom de la prestation"
          />
          <div className="flex items-center gap-2">
            <div className="flex items-center w-24 relative">
              <span className="absolute left-3 text-stone-400 text-[11px] font-medium">Qté</span>
              <input 
                type="number"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                className="w-full pl-10 pr-2 py-2 border border-[#EAE0E2] rounded-xl text-stone-900 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 bg-white font-medium tabular-nums"
                min="1"
              />
            </div>
            <span className="text-stone-400 font-medium">×</span>
            <div className="flex items-center flex-1 relative">
              <input 
                type="number"
                value={price}
                onChange={e => setPrice(e.target.value)}
                className="w-full pl-3 pr-8 py-2 border border-[#EAE0E2] rounded-xl text-stone-900 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 bg-white font-medium text-right tabular-nums"
                step="0.01"
              />
              <span className="absolute right-3 text-stone-400 font-medium">€</span>
            </div>
            <div className="bg-[#FDF2F5] text-pink-700 font-semibold px-3 py-2 rounded-xl text-xs border border-pink-100 shrink-0 min-w-[70px] text-center tabular-nums">
              = {(parsedPrice * parsedQuantity).toFixed(2).replace('.00', '')} €
            </div>
          </div>
        </div>
      </div>

      {/* Supplements */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-semibold text-stone-500 uppercase tracking-[0.08em] pl-1">Suppléments</label>
          <button onClick={addSupplement} className="flex items-center gap-1 text-[11px] font-medium text-pink-700 hover:text-pink-800 bg-[#FDF2F5] hover:bg-pink-100/70 px-2.5 py-1 rounded-lg transition-colors">
            <Plus className="w-3 h-3" /> Ajouter
          </button>
        </div>
        
        {supplements.length > 0 ? (
          <div className="space-y-2">
            {supplements.map((sup, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input 
                  type="text"
                  value={sup.name}
                  onChange={e => updateSupplement(idx, "name", e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-[#EAE0E2] rounded-xl text-xs text-stone-900 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 bg-white"
                  placeholder="Ex: Livraison"
                />
                <div className="relative w-24">
                  <input 
                    type="number"
                    value={sup.price}
                    onChange={e => updateSupplement(idx, "price", parseFloat(e.target.value) || 0)}
                    className="w-full pl-2 pr-6 py-1.5 border border-[#EAE0E2] rounded-xl text-xs text-stone-900 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 bg-white text-right tabular-nums"
                    step="0.01"
                  />
                  <span className="absolute right-2.5 top-1.5 text-stone-400 text-xs">€</span>
                </div>
                <button onClick={() => removeSupplement(idx)} className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-stone-400 italic pl-1">Aucun supplément.</div>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-col gap-3 border-t border-[#EFE4E6] pt-3 mt-2 px-1">
        <div className="flex justify-between items-center">
          <span className="font-semibold text-stone-600 uppercase tracking-[0.08em] text-[10px]">Nouveau Total</span>
          <span className="font-semibold text-pink-700 text-xl tabular-nums">{total.toFixed(2).replace('.00', '')} €</span>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={handleCancel} disabled={isSaving} className="px-3.5 py-2 bg-white border border-[#EAE0E2] text-stone-600 hover:bg-stone-50 rounded-xl disabled:opacity-50 transition-colors text-xs font-medium">
            Annuler
          </button>
          <button onClick={handleSave} disabled={isSaving} className="flex items-center gap-1.5 px-3.5 py-2 bg-pink-600 text-white hover:bg-pink-700 rounded-xl disabled:opacity-50 transition-colors shadow-[0_2px_8px_-2px_rgba(219,39,119,0.4)] text-xs font-medium">
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  )
}
