import { auth, signOut } from "@/auth"
import { LogOut, Megaphone, ExternalLink } from "lucide-react"
import Link from "next/link"
import AdminNav from "@/components/admin/AdminNav"
import { prisma } from "@/lib/prisma"

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  if (!session) {
    return null
  }

  let bannerActive = false
  try {
    const setting = await prisma.setting.findUnique({ where: { key: "public_banner_active" } })
    bannerActive = setting?.value === "true"
  } catch {}

  return (
    <div className="flex h-screen bg-[#FAF7F6] text-stone-900 flex-col md:flex-row">
      <AdminNav>
        <form action={async () => {
          "use server"
          await signOut()
        }}>
          <button className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-stone-500 hover:text-rose-700 hover:bg-rose-50/70 rounded-xl transition-colors font-medium">
            <LogOut className="h-4 w-4 text-stone-400" />
            Déconnexion
          </button>
        </form>
      </AdminNav>

      {/* Main content */}
      <main className="flex-1 overflow-auto pt-16 md:pt-0 flex flex-col">
        <header className="h-16 bg-[#FAF7F6]/85 backdrop-blur-md border-b border-[#EFE4E6]/80 items-center justify-between px-6 lg:px-8 hidden md:flex sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-2.5 text-xs font-medium text-stone-400">
            <span className="w-1.5 h-1.5 rounded-full bg-pink-500/80" />
            <span className="tracking-wide">Fleurs Gourmandes 54</span>
            <span className="text-stone-300">/</span>
            <span className="text-stone-600">Espace Atelier</span>
          </div>
          <div className="flex items-center gap-3">
            {bannerActive && (
              <Link
                href="/admin/settings"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FDF2F5] hover:bg-pink-100/80 border border-pink-200/70 text-pink-700 text-xs font-medium transition-colors"
                title="La bannière d'annonce est actuellement visible sur le site public"
              >
                <Megaphone className="w-3.5 h-3.5 text-pink-600" />
                Bannière active
              </Link>
            )}
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FDF7F6] border border-[#EAE0E2] text-stone-700 text-xs font-medium shadow-[0_1px_2px_rgba(24,16,20,0.03)] transition-colors"
            >
              Voir le site <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
            </Link>
          </div>
        </header>
        <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-[1440px] w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
