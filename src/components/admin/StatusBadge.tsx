import { getStatusConfig } from "@/lib/booking-status"

const PASTEL_STYLES: Record<string, string> = {
  PENDING: "bg-amber-50/90 text-amber-800 border-amber-200/70",
  DEVIS_SENT: "bg-sky-50/90 text-sky-800 border-sky-200/70",
  CONFIRMED: "bg-emerald-50/90 text-emerald-800 border-emerald-200/70",
  CANCELLED: "bg-rose-50/90 text-rose-700 border-rose-200/70",
}

export default function StatusBadge({ status, className = "" }: { status: string; className?: string }) {
  const cfg = getStatusConfig(status)
  const pastel = PASTEL_STYLES[status] ?? cfg.badge
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border whitespace-nowrap ${pastel} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  )
}
