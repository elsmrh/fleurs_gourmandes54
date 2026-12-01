"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarDays,
  ClipboardList,
  Flower2,
  LayoutDashboard,
  Gift,
  Sparkles,
  Mail,
  Menu,
  X,
  Users,
  Tag,
  Settings,
  ExternalLink,
} from "lucide-react"
import { useNewOrders, NewOrderToasts, NotificationToggle } from "./NewOrderNotifications"

const MESSAGES_POLL_MS = 20_000

const NAV_GROUPS = [
  {
    title: "Activité",
    links: [
      { href: "/admin", icon: LayoutDashboard, label: "Tableau de bord" },
      { href: "/admin/commandes", icon: ClipboardList, label: "Commandes" },
      { href: "/admin/messages", icon: Mail, label: "Messages" },
      { href: "/admin/calendar", icon: CalendarDays, label: "Calendrier" },
      { href: "/admin/clients", icon: Users, label: "Clients" },
    ],
  },
  {
    title: "Atelier et Carte",
    links: [
      { href: "/admin/services", icon: Gift, label: "Prestations" },
      { href: "/admin/options", icon: Sparkles, label: "Options et Extras" },
      { href: "/admin/parfums", icon: Flower2, label: "Parfums" },
    ],
  },
  {
    title: "Gestion",
    links: [
      { href: "/admin/promos", icon: Tag, label: "Codes Promo" },
      { href: "/admin/settings", icon: Settings, label: "Paramètres" },
    ],
  },
]

export default function AdminNav({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0)
  const pathname = usePathname()
  const { pendingCount, toasts, dismissToast, permission, requestPermission } = useNewOrders()

  const fetchUnreadMessages = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/messages?countOnly=true", { cache: "no-store" })
      if (!res.ok) return
      const data: { unreadCount?: number } = await res.json()
      if (typeof data.unreadCount === "number") {
        setUnreadMessagesCount(data.unreadCount)
      }
    } catch {
      // Erreur réseau ponctuelle ignorée
    }
  }, [])

  useEffect(() => {
    fetchUnreadMessages()

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchUnreadMessages()
      }
    }, MESSAGES_POLL_MS)

    const onFocus = () => fetchUnreadMessages()
    const onMessagesUpdated = (event: Event) => {
      const custom = event as CustomEvent<{ unreadCount?: number }>
      if (typeof custom.detail?.unreadCount === "number") {
        setUnreadMessagesCount(custom.detail.unreadCount)
      } else {
        fetchUnreadMessages()
      }
    }

    window.addEventListener("focus", onFocus)
    window.addEventListener("fg:messages-updated", onMessagesUpdated)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", onFocus)
      window.removeEventListener("fg:messages-updated", onMessagesUpdated)
    }
  }, [fetchUnreadMessages])

  return (
    <>
      <NewOrderToasts toasts={toasts} onDismiss={dismissToast} />

      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between h-16 bg-white/95 backdrop-blur-md border-b border-[#EFE4E6] px-4 fixed top-0 w-full z-50">
        <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FDF2F5] border border-pink-100/80 flex items-center justify-center text-pink-600 shrink-0">
            <Flower2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-serif text-sm font-semibold text-stone-900 leading-tight truncate">
              Fleurs Gourmandes
            </p>
            <p className="text-[10px] uppercase tracking-[0.12em] text-stone-400 leading-tight">
              Espace Atelier
            </p>
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Voir le site public"
            className="w-8 h-8 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 flex items-center justify-center transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
          <NotificationToggle permission={permission} onRequest={requestPermission} />
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="relative p-2 -mr-1.5 text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100 transition-colors"
            aria-label="Menu"
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            {!isOpen && (pendingCount > 0 || unreadMessagesCount > 0) && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-pink-500 ring-2 ring-white" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-stone-900/25 backdrop-blur-[2px] z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar (Desktop + Mobile slide-in) */}
      <aside
        className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#EFE4E6] flex flex-col transform transition-transform duration-300 ease-in-out
        md:translate-x-0 md:static md:w-64 shrink-0
        ${isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
      `}
      >
        {/* Brand Header (Desktop) */}
        <div className="h-16 hidden md:flex items-center gap-2.5 px-4 border-b border-[#F3ECEE] shrink-0">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0 flex-1 group">
            <div className="w-9 h-9 rounded-xl bg-[#FDF2F5] border border-pink-100/80 flex items-center justify-center text-pink-600 shrink-0 group-hover:bg-pink-100/70 transition-colors">
              <Flower2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="font-serif text-[15px] font-semibold text-stone-900 leading-tight truncate">
                Fleurs Gourmandes
              </p>
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone-400 font-medium leading-tight mt-0.5">
                Espace Atelier
              </p>
            </div>
          </Link>
          <NotificationToggle permission={permission} onRequest={requestPermission} />
        </div>

        {/* Mobile Drawer Header */}
        <div className="md:hidden h-16 flex items-center justify-between px-5 border-b border-[#F3ECEE] bg-[#FDFBF9]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FDF2F5] border border-pink-100/80 flex items-center justify-center text-pink-600">
              <Flower2 className="h-4 w-4" />
            </div>
            <div>
              <p className="font-serif text-sm font-semibold text-stone-900 leading-tight">
                Fleurs Gourmandes
              </p>
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone-400">
                Espace Atelier
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Fermer le menu"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation par groupes */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone-400 font-medium px-3 mb-1.5">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.links.map((link) => {
                  const isActive =
                    link.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === link.href || pathname.startsWith(`${link.href}/`)
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setIsOpen(false)}
                      className={`relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] transition-colors ${
                        isActive
                          ? "bg-[#FDF2F5] text-pink-700 font-medium"
                          : "text-stone-600 hover:bg-stone-50 hover:text-stone-900 font-normal"
                      }`}
                    >
                      {isActive && (
                        <span
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-pink-600"
                          aria-hidden="true"
                        />
                      )}
                      <link.icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-pink-600" : "text-stone-400"
                        }`}
                      />
                      <span className="truncate">{link.label}</span>
                      {link.href === "/admin/commandes" && pendingCount > 0 && (
                        <span
                          className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-pink-600 text-white text-[11px] font-semibold tabular-nums flex items-center justify-center"
                          aria-label={`${pendingCount} commande${pendingCount > 1 ? "s" : ""} en attente`}
                        >
                          {pendingCount}
                        </span>
                      )}
                      {link.href === "/admin/messages" && unreadMessagesCount > 0 && (
                        <span
                          className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-pink-600 text-white text-[11px] font-semibold tabular-nums flex items-center justify-center"
                          aria-label={`${unreadMessagesCount} message${unreadMessagesCount > 1 ? "s" : ""} non lu${unreadMessagesCount > 1 ? "s" : ""}`}
                        >
                          {unreadMessagesCount}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Pied de sidebar épuré */}
        <div className="p-3 border-t border-[#F3ECEE]">
          {children}
        </div>
      </aside>
    </>
  )
}
