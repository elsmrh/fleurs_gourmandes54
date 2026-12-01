"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Mail,
  Phone,
  RefreshCw,
  Search,
  Check,
  CheckCheck,
  Archive,
  Trash2,
  MailOpen,
  AlertTriangle,
  Loader2,
  Reply,
  StickyNote,
  ArrowLeft,
  Clock,
} from "lucide-react"

export type MessageStatus = "NEW" | "READ" | "REPLIED" | "ARCHIVED"

export interface AdminContactMessage {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  status: MessageStatus
  adminNote: string | null
  createdAt: string
  updatedAt: string
}

const POLL_INTERVAL_MS = 18_000

const SUBJECT_LABELS: Record<string, string> = {
  information: "Demande d'information",
  sur_mesure: "Création sur-mesure",
  partenariat: "Partenariat / Presse",
  autre: "Autre demande",
}

const STATUS_META: Record<
  MessageStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  NEW: {
    label: "Nouveau",
    badgeClass: "bg-[#FDF2F5] text-pink-700 border-pink-200/80",
    dotClass: "bg-pink-600",
  },
  READ: {
    label: "Lu",
    badgeClass: "bg-sky-50/90 text-sky-800 border-sky-200/70",
    dotClass: "bg-sky-400",
  },
  REPLIED: {
    label: "Répondu",
    badgeClass: "bg-emerald-50/90 text-emerald-800 border-emerald-200/70",
    dotClass: "bg-emerald-500",
  },
  ARCHIVED: {
    label: "Archivé",
    badgeClass: "bg-stone-100/90 text-stone-600 border-stone-200/80",
    dotClass: "bg-stone-400",
  },
}

function broadcastUnreadCount(unreadCount: number) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("fg:messages-updated", { detail: { unreadCount } })
    )
  }
}

function formatDateTime(iso: string) {
  const date = new Date(iso)
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

interface MessagesManagerProps {
  initialMessages: AdminContactMessage[]
  initialSelectedId?: string | null
}

export default function MessagesManager({
  initialMessages,
  initialSelectedId = null,
}: MessagesManagerProps) {
  const [messages, setMessages] = useState<AdminContactMessage[]>(initialMessages)
  const [statusFilter, setStatusFilter] = useState<"ALL" | MessageStatus>("ALL")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId || initialMessages[0]?.id || null
  )
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<AdminContactMessage | null>(null)
  const [replyPromptForId, setReplyPromptForId] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState("")
  const [isSavingNote, setIsSavingNote] = useState(false)
  const [noteSaved, setNoteSaved] = useState(false)
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>("")
  const autoMarkedRef = useRef<Set<string>>(new Set())

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) || null,
    [messages, selectedId]
  )

  // Synchronise le brouillon de note interne quand on change de message
  useEffect(() => {
    setNoteDraft(selectedMessage?.adminNote || "")
    setNoteSaved(false)
    setReplyPromptForId(null)
  }, [selectedMessage?.id, selectedMessage?.adminNote])

  // Compteurs dynamiques par statut
  const counts = useMemo(() => {
    const map: Record<"ALL" | MessageStatus, number> = {
      ALL: messages.length,
      NEW: 0,
      READ: 0,
      REPLIED: 0,
      ARCHIVED: 0,
    }
    for (const m of messages) {
      if (m.status in map) map[m.status] += 1
    }
    return map
  }, [messages])

  const refreshMessages = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true)
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" })
      if (!res.ok) return
      const data: { messages?: AdminContactMessage[]; unreadCount?: number } = await res.json()
      if (Array.isArray(data.messages)) {
        setMessages(data.messages)
        if (typeof data.unreadCount === "number") {
          broadcastUnreadCount(data.unreadCount)
        }
        setLastUpdatedLabel(
          new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
        )
      }
    } catch {
      // Erreur réseau ponctuelle ignorée
    } finally {
      if (!silent) setIsRefreshing(false)
    }
  }, [])

  // Polling automatique toutes les 18s (uniquement si l'onglet est visible)
  useEffect(() => {
    broadcastUnreadCount(counts.NEW)

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshMessages(true)
      }
    }, POLL_INTERVAL_MS)

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshMessages(true)
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshMessages])

  const updateMessage = useCallback(
    async (
      id: string,
      patch: { status?: MessageStatus; adminNote?: string }
    ): Promise<boolean> => {
      setActionLoadingId(id)
      try {
        const res = await fetch(`/api/admin/messages/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        })
        if (!res.ok) return false
        const data: { message: AdminContactMessage; unreadCount: number } = await res.json()
        setMessages((prev) => prev.map((m) => (m.id === id ? data.message : m)))
        if (typeof data.unreadCount === "number") {
          broadcastUnreadCount(data.unreadCount)
        }
        return true
      } catch {
        return false
      } finally {
        setActionLoadingId(null)
      }
    },
    []
  )

  // Passage automatique de NEW -> READ à l'ouverture d'un message
  useEffect(() => {
    if (
      selectedMessage &&
      selectedMessage.status === "NEW" &&
      !autoMarkedRef.current.has(selectedMessage.id)
    ) {
      autoMarkedRef.current.add(selectedMessage.id)
      updateMessage(selectedMessage.id, { status: "READ" })
    }
  }, [selectedMessage, updateMessage])

  const handleSelectMessage = (msg: AdminContactMessage) => {
    setSelectedId(msg.id)
    if (msg.status === "NEW" && !autoMarkedRef.current.has(msg.id)) {
      autoMarkedRef.current.add(msg.id)
      updateMessage(msg.id, { status: "READ" })
    }
  }

  const handleSaveNote = async () => {
    if (!selectedMessage) return
    setIsSavingNote(true)
    setNoteSaved(false)
    const ok = await updateMessage(selectedMessage.id, { adminNote: noteDraft })
    setIsSavingNote(false)
    if (ok) {
      setNoteSaved(true)
      setTimeout(() => setNoteSaved(false), 2500)
    }
  }

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return
    const id = confirmDelete.id
    setActionLoadingId(id)
    try {
      const res = await fetch(`/api/admin/messages/${id}`, { method: "DELETE" })
      if (res.ok) {
        const data: { unreadCount?: number } = await res.json()
        setMessages((prev) => {
          const next = prev.filter((m) => m.id !== id)
          if (selectedId === id) {
            setSelectedId(next[0]?.id || null)
          }
          return next
        })
        if (typeof data.unreadCount === "number") {
          broadcastUnreadCount(data.unreadCount)
        }
        setConfirmDelete(null)
      }
    } finally {
      setActionLoadingId(null)
    }
  }

  // Filtrage onglet + recherche instantanée
  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase()
    return messages.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false
      if (!q) return true
      const subjectLabel = (SUBJECT_LABELS[m.subject] || m.subject).toLowerCase()
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.phone || "").toLowerCase().includes(q) ||
        subjectLabel.includes(q) ||
        m.message.toLowerCase().includes(q)
      )
    })
  }, [messages, statusFilter, search])

  const tabs: { key: "ALL" | MessageStatus; label: string }[] = [
    { key: "ALL", label: "Tous" },
    { key: "NEW", label: "Nouveaux" },
    { key: "READ", label: "Lus" },
    { key: "REPLIED", label: "Répondus" },
    { key: "ARCHIVED", label: "Archivés" },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-stone-900 tracking-tight">
            Messages
          </h1>
          <p className="text-stone-500 text-sm mt-1 tabular-nums">
            {counts.NEW > 0
              ? `${counts.NEW} demande${counts.NEW > 1 ? "s" : ""} non lue${counts.NEW > 1 ? "s" : ""} · ${counts.ALL} au total`
              : `${counts.ALL} demande${counts.ALL > 1 ? "s" : ""} de contact au total`}
            {lastUpdatedLabel && (
              <span className="text-stone-400"> · Actualisé à {lastUpdatedLabel}</span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => refreshMessages(false)}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#EAE0E2] hover:border-pink-200 hover:bg-[#FDF2F5]/60 text-stone-700 hover:text-pink-700 text-xs font-medium shadow-[0_1px_2px_rgba(24,16,20,0.03)] transition-all self-start sm:self-auto disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-pink-600" : ""}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Barre de recherche + onglets de statut */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto bg-[#F5EEF0]/80 p-1 rounded-xl border border-[#EFE4E6]/80 scrollbar-hide">
          {tabs.map((tab) => {
            const isActive = statusFilter === tab.key
            const count = counts[tab.key]
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  isActive
                    ? "bg-white text-stone-900 shadow-[0_1px_3px_rgba(24,16,20,0.08)]"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                      isActive
                        ? tab.key === "NEW"
                          ? "bg-[#FDF2F5] text-pink-700"
                          : "bg-stone-100 text-stone-700"
                        : tab.key === "NEW"
                          ? "bg-[#FDF2F5] text-pink-700"
                          : "bg-white/70 text-stone-500"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher nom, e-mail, sujet..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-[#EAE0E2] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 transition-all"
          />
        </div>
      </div>

      {/* Corps principal : Liste à gauche + Détail à droite */}
      {filteredMessages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EFE4E6] text-center py-16 px-4 shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)]">
          <div className="w-12 h-12 bg-[#FDF7F6] border border-[#F2E7E9] rounded-2xl flex items-center justify-center mx-auto mb-3.5">
            <Mail className="w-5 h-5 text-stone-400" />
          </div>
          <p className="text-base font-semibold text-stone-900 mb-1">Aucun message</p>
          <p className="text-sm text-stone-500">
            {search || statusFilter !== "ALL"
              ? "Aucune demande ne correspond à votre filtre actuel."
              : "Les messages envoyés depuis la page /contact apparaîtront ici automatiquement."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Liste des messages */}
          <div
            className={`lg:col-span-5 bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden divide-y divide-[#F3ECEE] ${
              selectedMessage ? "hidden lg:block" : "block"
            }`}
          >
            {filteredMessages.map((msg) => {
              const isNew = msg.status === "NEW"
              const isSelected = selectedMessage?.id === msg.id
              const subjectLabel = SUBJECT_LABELS[msg.subject] || msg.subject
              const meta = STATUS_META[msg.status]

              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => handleSelectMessage(msg)}
                  className={`relative w-full text-left p-4 transition-colors block ${
                    isSelected
                      ? "bg-[#FDF2F5]/75"
                      : isNew
                        ? "bg-[#FDF7F6]/60 hover:bg-[#FDF2F5]/50"
                        : "bg-white hover:bg-[#FDF9FA]"
                  }`}
                >
                  {isSelected && (
                    <span
                      className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-pink-600"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      {isNew && (
                        <span
                          className="w-2 h-2 rounded-full bg-pink-600 shrink-0"
                          aria-label="Nouveau message"
                        />
                      )}
                      <span
                        className={`text-sm truncate ${
                          isNew ? "font-semibold text-stone-900" : "font-medium text-stone-700"
                        }`}
                      >
                        {msg.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-stone-400 shrink-0 tabular-nums">
                      {new Date(msg.createdAt).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-medium text-pink-700 truncate">
                      {subjectLabel}
                    </span>
                    <span
                      className={`ml-auto inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                        meta?.badgeClass || "bg-stone-100 text-stone-600"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${meta?.dotClass || "bg-stone-400"}`} />
                      {meta?.label || msg.status}
                    </span>
                  </div>

                  <p
                    className={`text-xs line-clamp-2 ${
                      isNew ? "text-stone-700 font-medium" : "text-stone-500 font-normal"
                    }`}
                  >
                    {msg.message}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Panneau de détail */}
          <div className="lg:col-span-7">
            {selectedMessage ? (
              <div className="bg-white rounded-2xl border border-[#EFE4E6] shadow-[0_1px_3px_rgba(24,16,20,0.03),0_8px_24px_-12px_rgba(24,16,20,0.05)] overflow-hidden">
                {/* Barre retour mobile */}
                <div className="lg:hidden px-4 py-3 border-b border-[#EFE4E6] bg-[#FAF7F6]">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-pink-600"
                  >
                    <ArrowLeft className="w-4 h-4" /> Retour à la liste
                  </button>
                </div>

                {/* En-tête du message */}
                <div className="p-5 sm:p-6 border-b border-[#F3ECEE] space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="font-serif text-xl font-semibold text-stone-900">
                          {selectedMessage.name}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                            STATUS_META[selectedMessage.status]?.badgeClass
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${STATUS_META[selectedMessage.status]?.dotClass}`}
                          />
                          {STATUS_META[selectedMessage.status]?.label}
                        </span>
                      </div>
                      <p className="text-xs text-stone-400 mt-1.5 inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Reçu le {formatDateTime(selectedMessage.createdAt)}</span>
                      </p>
                    </div>

                    <span className="inline-flex items-center rounded-full bg-[#FDF2F5] border border-pink-100 px-3 py-1 text-xs font-medium text-pink-700">
                      {SUBJECT_LABELS[selectedMessage.subject] || selectedMessage.subject}
                    </span>
                  </div>

                  {/* Coordonnées cliquables */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <a
                      href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                        `Re: ${SUBJECT_LABELS[selectedMessage.subject] || selectedMessage.subject} — Fleurs Gourmandes 54`
                      )}`}
                      onClick={() => {
                        if (selectedMessage.status !== "REPLIED") {
                          setReplyPromptForId(selectedMessage.id)
                        }
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-medium shadow-[0_2px_10px_-2px_rgba(219,39,119,0.4)] transition-all"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      <span>Répondre par e-mail</span>
                    </a>

                    <a
                      href={`mailto:${selectedMessage.email}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F6] hover:bg-[#FDF2F5] border border-[#EFE4E6] text-stone-700 text-xs font-medium transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-pink-600" />
                      <span>{selectedMessage.email}</span>
                    </a>

                    {selectedMessage.phone && (
                      <a
                        href={`tel:${selectedMessage.phone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F6] hover:bg-[#FDF2F5] border border-[#EFE4E6] text-stone-700 text-xs font-medium tabular-nums transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-pink-600" />
                        <span>{selectedMessage.phone}</span>
                      </a>
                    )}
                  </div>

                  {/* Invitation rapide après clic sur Répondre par e-mail */}
                  {replyPromptForId === selectedMessage.id &&
                    selectedMessage.status !== "REPLIED" && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200/80 px-4 py-2.5 text-xs text-emerald-800">
                        <span>Avez-vous répondu à {selectedMessage.name} ?</span>
                        <button
                          type="button"
                          onClick={() => {
                            updateMessage(selectedMessage.id, { status: "REPLIED" })
                            setReplyPromptForId(null)
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Passer en « Répondu »
                        </button>
                      </div>
                    )}
                </div>

                {/* Contenu du message */}
                <div className="p-5 sm:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-400 mb-2.5">
                    Message
                  </p>
                  <div className="rounded-xl bg-[#FDF7F6]/70 border border-[#F2E7E9] p-4 sm:p-5 text-sm text-stone-800 leading-relaxed whitespace-pre-wrap">
                    {selectedMessage.message}
                  </div>
                </div>

                {/* Actions rapides */}
                <div className="px-5 sm:px-6 pb-5 flex flex-wrap items-center gap-2 border-b border-[#F3ECEE]">
                  {selectedMessage.status !== "NEW" ? (
                    <button
                      type="button"
                      disabled={actionLoadingId === selectedMessage.id}
                      onClick={() => {
                        autoMarkedRef.current.add(selectedMessage.id)
                        updateMessage(selectedMessage.id, { status: "NEW" })
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#EAE0E2] hover:border-pink-200 hover:bg-[#FDF2F5]/60 text-stone-700 text-xs font-medium transition-colors"
                    >
                      <MailOpen className="w-3.5 h-3.5 text-pink-600" />
                      Marquer non lu
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionLoadingId === selectedMessage.id}
                      onClick={() => updateMessage(selectedMessage.id, { status: "READ" })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#EAE0E2] hover:border-sky-200 hover:bg-sky-50/50 text-stone-700 text-xs font-medium transition-colors"
                    >
                      <Check className="w-3.5 h-3.5 text-sky-600" />
                      Marquer comme lu
                    </button>
                  )}

                  {selectedMessage.status !== "REPLIED" && (
                    <button
                      type="button"
                      disabled={actionLoadingId === selectedMessage.id}
                      onClick={() => updateMessage(selectedMessage.id, { status: "REPLIED" })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-emerald-200/80 hover:bg-emerald-50 text-emerald-700 text-xs font-medium transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Marquer répondu
                    </button>
                  )}

                  {selectedMessage.status !== "ARCHIVED" && (
                    <button
                      type="button"
                      disabled={actionLoadingId === selectedMessage.id}
                      onClick={() => updateMessage(selectedMessage.id, { status: "ARCHIVED" })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#EAE0E2] hover:bg-stone-50 text-stone-600 text-xs font-medium transition-colors"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      Archiver
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={actionLoadingId === selectedMessage.id}
                    onClick={() => setConfirmDelete(selectedMessage)}
                    className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-rose-200/70 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-medium transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                </div>

                {/* Note interne */}
                <div className="p-5 sm:p-6 bg-[#FAF7F6]/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="adminNote"
                      className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500 inline-flex items-center gap-1.5"
                    >
                      <StickyNote className="w-3.5 h-3.5 text-pink-600" />
                      Note interne (visible uniquement en admin)
                    </label>
                    {noteSaved && (
                      <span className="text-xs font-medium text-emerald-600 inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Enregistrée
                      </span>
                    )}
                  </div>

                  <textarea
                    id="adminNote"
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Ex: Devis envoyé le 02/12, rappel prévu vendredi..."
                    className="w-full rounded-xl bg-white border border-[#EAE0E2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 resize-y transition-all"
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      disabled={
                        isSavingNote || noteDraft === (selectedMessage.adminNote || "")
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-pink-600 text-white text-xs font-medium transition-colors disabled:opacity-40"
                    >
                      {isSavingNote ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Enregistrer la note
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="hidden lg:flex flex-col items-center justify-center bg-white rounded-2xl border border-[#EFE4E6] p-12 text-center text-stone-400 min-h-[360px]">
                <div className="w-12 h-12 rounded-2xl bg-[#FDF7F6] border border-[#F2E7E9] flex items-center justify-center mb-3">
                  <Mail className="w-5 h-5 text-stone-400" />
                </div>
                <p className="text-sm font-medium text-stone-600">
                  Sélectionnez un message dans la liste pour afficher son détail.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modale de confirmation de suppression */}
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
                  Supprimer le message de {confirmDelete.name} ?
                </h3>
                <p className="text-sm text-stone-500 mt-1">
                  Cette action est définitive. Vous pouvez aussi simplement l&apos;archiver pour garder une trace.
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
                disabled={actionLoadingId === confirmDelete.id}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 flex items-center gap-2 transition-colors"
              >
                {actionLoadingId === confirmDelete.id && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
