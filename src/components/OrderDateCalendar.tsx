"use client"

import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { Calendar as CalendarIcon, Clock, Sparkles } from "lucide-react"
import type { DayButtonProps } from "react-day-picker"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "cn"

type CalendarLayoutMode = "single" | "split" | "dual"

interface OrderDateCalendarProps {
  selectedDate: Date | undefined
  onSelectDate: (date: Date | undefined) => void
  minNoticeHours: number
  blockedDates: string[]
  hasError?: boolean
}

function capitalizeFirst(str: string): string {
  if (!str) return ""
  return str.charAt(0).toUpperCase() + str.slice(1)
}

function formatNoticeText(minNoticeHours: number): string {
  if (minNoticeHours >= 24 && minNoticeHours % 24 === 0) {
    const days = minNoticeHours / 24
    return `${days} jour${days > 1 ? "s" : ""}`
  }
  return `${minNoticeHours}h`
}

function CoutureDayButton({
  day,
  modifiers,
  className,
  disabled,
  ...props
}: DayButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  const isSelected = Boolean(modifiers.selected)
  const isToday = Boolean(modifiers.today)
  const isBlocked = Boolean(modifiers.blocked)
  const isOutside = Boolean(modifiers.outside)
  const isDisabled = Boolean(disabled || modifiers.disabled)

  return (
    <button
      ref={ref}
      type="button"
      disabled={isDisabled}
      title={isBlocked ? "Complet / Indisponible" : undefined}
      className={cn(
        "relative mx-auto flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-1 select-none",
        // État sélectionné (prioritaire)
        isSelected &&
          "bg-pink-600 text-white font-semibold shadow-md shadow-pink-600/25 hover:bg-pink-700 cursor-pointer",
        // État complet / indisponible
        !isSelected &&
          isBlocked &&
          "bg-rose-50/95 text-rose-400 line-through decoration-rose-300/90 font-normal cursor-not-allowed",
        // État aujourd'hui (non sélectionné, non bloqué)
        !isSelected &&
          !isBlocked &&
          isToday &&
          (isDisabled
            ? "ring-1 ring-inset ring-pink-200/80 bg-pink-50/40 text-stone-400 font-medium cursor-not-allowed"
            : "ring-1 ring-inset ring-pink-300 bg-pink-50/60 text-pink-700 font-semibold hover:bg-pink-100/70 cursor-pointer"),
        // État hors délai / passé (non bloqué, non aujourd'hui)
        !isSelected &&
          !isBlocked &&
          !isToday &&
          isDisabled &&
          "text-stone-300 font-light cursor-not-allowed",
        // État disponible normal
        !isSelected &&
          !isBlocked &&
          !isToday &&
          !isDisabled &&
          (isOutside
            ? "text-stone-400 hover:bg-pink-50/70 hover:text-pink-700 cursor-pointer"
            : "text-stone-800 font-normal hover:bg-pink-50 hover:text-pink-700 hover:font-medium cursor-pointer"),
        className
      )}
      {...props}
    >
      <span>{day.date.getDate()}</span>
      {/* Petit point rouge discret sur les dates complètes / indisponibles */}
      {isBlocked && !isSelected && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-rose-400"
        />
      )}
    </button>
  )
}

export default function OrderDateCalendar({
  selectedDate,
  onSelectDate,
  minNoticeHours,
  blockedDates,
  hasError = false,
}: OrderDateCalendarProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [layoutMode, setLayoutMode] = useState<CalendarLayoutMode>("single")

  // Mesure réelle de la largeur disponible du conteneur calendrier
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const updateMode = (width: number) => {
      if (width >= 620) {
        setLayoutMode("dual")
      } else if (width >= 490) {
        setLayoutMode("split")
      } else {
        setLayoutMode("single")
      }
    }

    updateMode(el.getBoundingClientRect().width)

    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateMode(entry.contentRect.width)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const isDual = layoutMode === "dual"
  const isSplit = layoutMode === "split"
  const noticeText = formatNoticeText(minNoticeHours)

  const formattedFullDate = selectedDate
    ? capitalizeFirst(format(selectedDate, "EEEE d MMMM yyyy", { locale: fr }))
    : null

  const minSelectableDate = React.useMemo(() => {
    const minDate = new Date()
    minDate.setHours(minDate.getHours() + minNoticeHours)
    minDate.setHours(0, 0, 0, 0)
    return minDate
  }, [minNoticeHours])

  const firstAvailableHint = capitalizeFirst(
    format(minSelectableDate, "EEEE d MMMM", { locale: fr })
  )

  return (
    <div
      ref={containerRef}
      className={cn(
        "overflow-hidden rounded-2xl border bg-white shadow-[0_6px_28px_-18px_rgba(28,25,23,0.12)] transition-colors",
        hasError ? "border-red-300 ring-1 ring-red-200" : "border-pink-100/90"
      )}
    >
      {/* Barre supérieure discrète avec date sélectionnée (hors mode split qui a son panneau dédié) */}
      {!isSplit && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100/70 bg-[#FDFBF9]/70 px-4 py-3 sm:px-6">
          <div className="inline-flex items-center gap-2 text-xs text-stone-500">
            <CalendarIcon className="w-3.5 h-3.5 text-pink-600 flex-shrink-0" aria-hidden="true" />
            <span>
              {formattedFullDate ? "Date retenue :" : "Sélectionnez une date disponible"}
            </span>
          </div>
          {formattedFullDate ? (
            <span className="inline-flex items-center rounded-full bg-pink-50 border border-pink-200/80 px-3 py-1 text-xs font-semibold text-pink-700">
              {formattedFullDate}
            </span>
          ) : (
            <span className="text-[11px] font-light text-stone-400">
              À partir du {firstAvailableHint}
            </span>
          )}
        </div>
      )}

      {/* Corps principal : 2 mois côte à côte (≥ 620px), 2 zones (490-619px), ou 1 mois (< 490px) */}
      <div className={cn(isSplit ? "grid grid-cols-12 items-stretch" : "block")}>
        <div className={cn(isSplit ? "col-span-7 p-4 sm:p-5" : "p-4 sm:p-6")}>
          <Calendar
            mode="single"
            numberOfMonths={isDual ? 2 : 1}
            showOutsideDays={!isDual}
            selected={selectedDate}
            onSelect={onSelectDate}
            defaultMonth={selectedDate || minSelectableDate}
            disabled={(date) => {
              const minDate = new Date()
              minDate.setHours(minDate.getHours() + minNoticeHours)
              minDate.setHours(0, 0, 0, 0)
              if (date < minDate) return true

              const dateStr = format(date, "yyyy-MM-dd")
              return blockedDates.includes(dateStr)
            }}
            modifiers={{
              blocked: (date) => {
                const dateStr = format(date, "yyyy-MM-dd")
                return blockedDates.includes(dateStr)
              },
            }}
            formatters={{
              formatCaption: (date) =>
                capitalizeFirst(format(date, "MMMM yyyy", { locale: fr })),
              formatWeekdayName: (date) =>
                capitalizeFirst(format(date, "EEEEEE", { locale: fr })),
            }}
            locale={fr}
            className="w-full bg-transparent p-0 pointer-events-auto"
            classNames={{
              root: "w-full",
              months: cn(
                "relative flex w-full",
                isDual ? "flex-row items-start gap-0" : "flex-col"
              ),
              month: "flex w-full flex-col gap-3",
              nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex w-full items-center justify-between",
              button_previous:
                "pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-pink-100/90 bg-white text-stone-600 shadow-2xs transition-all hover:border-pink-200 hover:bg-pink-50 hover:text-pink-700 aria-disabled:opacity-35 aria-disabled:cursor-not-allowed p-0 select-none",
              button_next:
                "pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-pink-100/90 bg-white text-stone-600 shadow-2xs transition-all hover:border-pink-200 hover:bg-pink-50 hover:text-pink-700 aria-disabled:opacity-35 aria-disabled:cursor-not-allowed p-0 select-none",
              month_caption: "flex h-9 w-full items-center justify-center px-10",
              caption_label: "font-serif text-base font-medium tracking-wide text-stone-900 select-none",
              month_grid: "w-full table-fixed border-collapse",
              weekdays: "",
              weekday:
                "text-center text-[11px] font-medium uppercase tracking-wider text-stone-400 pb-2.5 select-none",
              weeks: "",
              week: "",
              day: "p-0.5 sm:p-1 text-center align-middle",
              today: "",
              outside: "",
              disabled: "",
            }}
            components={{
              Month: ({ calendarMonth: _calendarMonth, displayIndex, className, ...monthProps }) => {
                void _calendarMonth
                return (
                  <div
                    className={cn(
                      className,
                      isDual && displayIndex === 0 && "pr-5 lg:pr-6",
                      isDual &&
                        displayIndex === 1 &&
                        "border-l border-pink-100/80 pl-5 lg:pl-6"
                    )}
                    {...monthProps}
                  />
                )
              },
              DayButton: CoutureDayButton,
            }}
          />
        </div>

        {/* Panneau latéral dédié lorsque la largeur est intermédiaire (490px–619px) */}
        {isSplit && (
          <div className="col-span-5 flex flex-col justify-between border-l border-pink-100/80 bg-[#FDFBF9]/90 p-5">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-600/85">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Votre date</span>
              </span>

              {formattedFullDate ? (
                <div className="rounded-xl border border-pink-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="text-[11px] uppercase tracking-wider text-stone-400">
                    Date sélectionnée
                  </p>
                  <p className="mt-1 font-serif text-lg leading-snug text-stone-900">
                    {formattedFullDate}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-pink-200 bg-white/70 p-3.5">
                  <p className="font-serif text-sm text-stone-700 leading-relaxed">
                    Choisissez la date souhaitée dans le calendrier.
                  </p>
                  <p className="mt-1.5 text-[11px] text-stone-400">
                    Prochaine date ouverte : {firstAvailableHint}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-4 border-t border-pink-100/80 text-xs text-stone-500">
              <div className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-pink-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
                <span>Commande {noticeText} à l&apos;avance minimum.</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-600 flex-shrink-0" aria-hidden="true" />
                <span>Sélectionné</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400 flex-shrink-0" aria-hidden="true" />
                <span className="text-rose-600 font-medium">Complet / Indisponible</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pied de carte intégré (modes 2 mois & mobile 1 mois) */}
      {!isSplit && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-pink-100/80 bg-[#FDFBF9] px-4 py-3 sm:px-6 text-xs">
          <div className="inline-flex items-center gap-2 text-stone-600">
            <Clock className="w-3.5 h-3.5 text-pink-600 flex-shrink-0" aria-hidden="true" />
            <span>
              Commande <strong className="font-medium text-stone-800">{noticeText}</strong> à
              l&apos;avance minimum.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-stone-600 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-600 shadow-2xs" aria-hidden="true" />
              <span>Sélectionné</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-100 px-2.5 py-0.5 text-rose-600 font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-400" aria-hidden="true" />
              <span>Complet / Indisponible</span>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
