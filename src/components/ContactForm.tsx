"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowRight, Check, Loader2, AlertCircle, RotateCcw } from "lucide-react"
import { Input } from "@/components/ui/input"

const VALID_SUBJECTS = ["information", "sur_mesure", "partenariat", "autre"] as const
type ValidSubject = (typeof VALID_SUBJECTS)[number]

const SUBJECT_LABELS: Record<ValidSubject, string> = {
  information: "Demande d'information",
  sur_mesure: "Demande de création sur-mesure (Bouquet XXL, Mariage…)",
  partenariat: "Partenariat / Presse",
  autre: "Autre demande",
}

function normalizeSubject(raw: string | null | undefined): ValidSubject | "" {
  if (!raw) return ""
  return VALID_SUBJECTS.includes(raw as ValidSubject) ? (raw as ValidSubject) : ""
}

interface ContactFormProps {
  initialSubject?: string
}

export default function ContactForm({ initialSubject = "" }: ContactFormProps) {
  const searchParams = useSearchParams()
  const urlSubject = searchParams.get("subject")

  const resolvedInitial = normalizeSubject(urlSubject || initialSubject)
  const [subject, setSubject] = useState<string>(resolvedInitial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentSummary, setSentSummary] = useState<{
    name: string
    subjectLabel: string
    successMessage: string
  } | null>(null)

  useEffect(() => {
    const next = normalizeSubject(urlSubject)
    if (next) {
      setSubject(next)
    }
  }, [urlSubject])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formEl = e.currentTarget
    const formData = new FormData(formEl)
    const senderName = String(formData.get("name") || "").trim()
    const chosenSubject = String(formData.get("subject") || "") as ValidSubject

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: senderName,
          email: String(formData.get("email") || "").trim(),
          phone: String(formData.get("phone") || "").trim(),
          subject: chosenSubject,
          message: String(formData.get("message") || "").trim(),
          website: String(formData.get("website") || ""),
        }),
      })
      const result = await res.json()

      if (res.ok && result?.success) {
        formEl.reset()
        setSentSummary({
          name: senderName,
          subjectLabel: SUBJECT_LABELS[chosenSubject] || "Votre message",
          successMessage: result.message || "Votre message a bien été envoyé !",
        })
      } else {
        setError(result?.error || "Une erreur est survenue lors de l'envoi de votre message.")
      }
    } catch {
      setError("Une erreur réseau est survenue. Veuillez réessayer.")
    } finally {
      setLoading(false)
    }
  }

  // ═══ ÉTAT DE CONFIRMATION APRÈS ENVOI ═══
  if (sentSummary) {
    const firstName = sentSummary.name.split(" ")[0]
    return (
      <div
        role="status"
        className="bg-white rounded-3xl border border-pink-100/80 shadow-[0_20px_50px_-24px_rgba(190,24,93,0.12)] p-7 sm:p-10 text-center"
      >
        <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200/80 flex items-center justify-center mx-auto mb-5">
          <Check className="w-7 h-7 text-emerald-600" strokeWidth={2} aria-hidden="true" />
        </div>

        <span className="inline-block text-[11px] font-medium uppercase tracking-[0.26em] text-[#B84A6F] mb-2">
          Message envoyé
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl text-stone-900 mb-3">
          Merci{firstName ? ` ${firstName}` : ""} !
        </h2>
        <p className="text-sm sm:text-[15px] text-[#6B5B5E] leading-relaxed max-w-md mx-auto">
          {sentSummary.successMessage} Kamélia vous répondra personnellement sous{" "}
          <strong className="font-medium text-stone-800">24 à 48 heures</strong>.
        </p>

        <div className="mt-6 mb-8 inline-flex items-center gap-2 rounded-full bg-[#FDF7F6] border border-pink-100 px-4 py-2 text-xs text-stone-700">
          <span className="text-stone-400">Objet :</span>
          <span className="font-medium text-stone-800">{sentSummary.subjectLabel}</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/prestations"
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] shadow-md shadow-pink-600/20 transition-all"
          >
            <span>Découvrir la carte</span>
            <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setSentSummary(null)
              setError(null)
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-stone-200 bg-white hover:border-pink-200 hover:bg-[#FDF7F6] text-stone-700 hover:text-pink-700 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Envoyer un autre message</span>
          </button>
        </div>
      </div>
    )
  }

  // ═══ FORMULAIRE DE CONTACT ═══
  return (
    <div className="bg-white rounded-3xl border border-pink-100/80 shadow-[0_20px_50px_-24px_rgba(190,24,93,0.12)] p-6 sm:p-8 md:p-10">
      <div className="border-b border-pink-100/70 pb-5 mb-6">
        <h2 className="font-serif text-2xl sm:text-[1.7rem] text-stone-900 leading-snug">
          Écrivez-nous votre message
        </h2>
        <p className="text-xs sm:text-sm text-[#6B5B5E] font-light mt-1">
          Partagez vos envies, la date envisagée ou toute question sur nos créations florales.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Champ Honeypot invisible anti-spam */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Site web (ne pas remplir)</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 text-sm"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Ligne 1 : Nom & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label htmlFor="name" className="block text-sm font-semibold text-stone-800">
              Nom complet <span className="text-pink-600">*</span>
            </label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Camille Laurent"
              required
              className="bg-[#FDFBF9] border-stone-200 focus:bg-white focus:border-pink-400 focus-visible:ring-pink-300 rounded-xl px-4 h-12 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-semibold text-stone-800">
              Adresse e-mail <span className="text-pink-600">*</span>
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="vous@exemple.com"
              required
              className="bg-[#FDFBF9] border-stone-200 focus:bg-white focus:border-pink-400 focus-visible:ring-pink-300 rounded-xl px-4 h-12 text-sm"
            />
          </div>
        </div>

        {/* Ligne 2 : Téléphone & Sujet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="phone" className="text-sm font-semibold text-stone-800">
                Téléphone
              </label>
              <span className="text-xs text-stone-400 font-light">Optionnel</span>
            </div>
            <Input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="06 12 34 56 78"
              className="bg-[#FDFBF9] border-stone-200 focus:bg-white focus:border-pink-400 focus-visible:ring-pink-300 rounded-xl px-4 h-12 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="subject" className="block text-sm font-semibold text-stone-800">
              Sujet <span className="text-pink-600">*</span>
            </label>
            <select
              id="subject"
              name="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="flex h-12 w-full rounded-xl border border-stone-200 bg-[#FDFBF9] px-4 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-200/80 transition-colors"
            >
              <option value="" disabled>
                Sélectionnez un sujet
              </option>
              <option value="information">Demande d&apos;information</option>
              <option value="sur_mesure">
                Demande de création sur-mesure (Bouquet XXL, Mariage…)
              </option>
              <option value="partenariat">Partenariat / Presse</option>
              <option value="autre">Autre</option>
            </select>
          </div>
        </div>

        {/* Message */}
        <div className="space-y-2">
          <label htmlFor="message" className="block text-sm font-semibold text-stone-800">
            Votre message <span className="text-pink-600">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={5}
            placeholder="Décrivez votre événement, la date souhaitée, le nombre d'invités ou vos inspirations florales..."
            required
            className="w-full bg-[#FDFBF9] border border-stone-200 focus:bg-white focus:border-pink-400 focus:ring-2 focus:ring-pink-200/80 rounded-xl px-4 py-3.5 text-sm text-stone-800 placeholder:text-stone-400 resize-y focus:outline-none transition-colors leading-relaxed"
          />
        </div>

        {/* CTA pilule harmonisé avec pastille ronde fléchée */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-[11px] text-stone-500 font-light leading-relaxed max-w-xs">
            Vos données sont utilisées uniquement pour répondre à votre demande.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-700 text-white rounded-full pl-7 pr-2.5 py-2.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] shadow-lg shadow-pink-600/20 hover:shadow-xl hover:shadow-pink-600/30 sm:hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:hover:translate-y-0"
          >
            <span>{loading ? "Envoi en cours..." : "Envoyer le message"}</span>
            <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              )}
            </span>
          </button>
        </div>
      </form>
    </div>
  )
}
