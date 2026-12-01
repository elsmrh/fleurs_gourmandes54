"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { FAQ_ITEMS } from "@/lib/faq"

export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <div className="max-w-3xl mx-auto space-y-3.5">
      {FAQ_ITEMS.map((item, index) => {
        const isOpen = openIndex === index
        const panelId = `faq-panel-${index}`
        const buttonId = `faq-button-${index}`

        return (
          <div
            key={item.question}
            className={`rounded-[1.5rem] bg-gradient-to-b from-white via-white to-pink-50/20 border transition-all duration-300 ${
              isOpen
                ? "border-pink-200 shadow-[0_14px_34px_-16px_rgba(219,39,119,0.16)]"
                : "border-pink-100/80 shadow-[0_4px_18px_-12px_rgba(28,25,23,0.06)] hover:border-pink-200/80"
            }`}
          >
            <button
              id={buttonId}
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="w-full flex items-center justify-between gap-4 px-6 py-5 sm:px-7 sm:py-6 text-left rounded-[1.5rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
            >
              <span className="font-serif text-lg sm:text-xl text-stone-900 leading-snug">
                {item.question}
              </span>
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 border transition-all duration-300 ${
                  isOpen
                    ? "bg-pink-600 border-pink-600 text-white rotate-180"
                    : "bg-pink-50 border-pink-100 text-pink-600"
                }`}
                aria-hidden="true"
              >
                <ChevronDown className="w-4 h-4" />
              </span>
            </button>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={`grid transition-all duration-300 ease-out ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="px-6 sm:px-7 pb-6 pt-0 text-sm sm:text-[15px] text-stone-600 font-light leading-relaxed border-t border-pink-100/60 mt-0 pt-4">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
