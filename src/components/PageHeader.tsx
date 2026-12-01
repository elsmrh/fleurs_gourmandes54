import Link from "next/link"
import { ArrowLeft, ChevronRight, ShieldCheck } from "lucide-react"

export interface BreadcrumbItem {
  label: string
  href?: string
}

interface PageHeaderProps {
  breadcrumbs: BreadcrumbItem[]
  eyebrow: string
  title: string
  subtitle: string
  backLink?: {
    label: string
    href: string
  }
  reassuranceText?: string
  showBottomBorder?: boolean
  compactMobile?: boolean
}

export default function PageHeader({
  breadcrumbs,
  eyebrow,
  title,
  subtitle,
  backLink,
  reassuranceText,
  showBottomBorder = true,
  compactMobile = false,
}: PageHeaderProps) {
  return (
    <section
      className={`relative overflow-hidden w-full bg-gradient-to-b from-[#FDF5F3] via-[#FDFBF9] to-[#FDFBF9] ${
        compactMobile
          ? "py-4 sm:pt-5 sm:pb-7 md:pt-6 md:pb-9"
          : "pt-4 pb-6 sm:pt-5 sm:pb-7 md:pt-6 md:pb-9"
      } ${showBottomBorder ? "border-b border-pink-100/80" : ""}`}
    >
      {/* Halo radial rose poudré ultra-subtil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-64 max-w-3xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(236,72,153,0.10)_0%,rgba(253,245,243,0.04)_55%,transparent_75%)] blur-2xl"
      />

      <div className="container relative z-10 mx-auto max-w-7xl px-4 sm:px-6 md:px-10">
        {/* Ligne utilitaire discrète : fil d'Ariane à gauche + retour optionnel à droite */}
        <div
          className={`${
            compactMobile ? "hidden sm:flex" : "flex"
          } items-center justify-between gap-4`}
        >
          <nav aria-label="Fil d'Ariane">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1
                return (
                  <li key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                    {index > 0 && (
                      <ChevronRight
                        className="w-3.5 h-3.5 text-pink-300/90 flex-shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {isLast || !crumb.href ? (
                      <span
                        className="text-stone-800 font-medium"
                        aria-current={isLast ? "page" : undefined}
                      >
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="hover:text-pink-600 transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>

          {backLink && (
            <Link
              href={backLink.href}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-pink-600 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{backLink.label}</span>
            </Link>
          )}
        </div>

        {/* Composition éditoriale centrée */}
        <div
          className={`${
            compactMobile ? "mt-0 sm:mt-5" : "mt-4 sm:mt-5"
          } max-w-2xl mx-auto text-center`}
        >
          {/* Eyebrow discret encadré de deux fins filets */}
          <div
            className={`inline-flex items-center justify-center gap-3 ${
              compactMobile ? "mb-1.5 sm:mb-2.5" : "mb-2.5"
            }`}
          >
            <span aria-hidden="true" className="w-5 sm:w-7 h-px bg-pink-200/90" />
            <span className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#B84A6F]">
              {eyebrow}
            </span>
            <span aria-hidden="true" className="w-5 sm:w-7 h-px bg-pink-200/90" />
          </div>

          <h1
            className={`font-serif ${
              compactMobile
                ? "text-[1.75rem] sm:text-4xl md:text-[2.75rem]"
                : "text-3xl sm:text-4xl md:text-[2.75rem]"
            } tracking-tight text-stone-900 leading-[1.12]`}
          >
            {title}
          </h1>

          <p
            className={`${
              compactMobile
                ? "mt-2 sm:mt-3 text-[13px] sm:text-[15px] line-clamp-2 sm:line-clamp-none"
                : "mt-3 text-sm sm:text-[15px]"
            } text-[#6B5B5E] font-normal leading-relaxed max-w-xl mx-auto`}
          >
            {subtitle}
          </p>

          {reassuranceText && (
            <div className="mt-4 flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/85 border border-pink-100/90 px-3.5 py-1.5 text-xs text-[#6B5B5E] shadow-2xs">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-pink-500/85 flex-shrink-0"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>{reassuranceText}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
