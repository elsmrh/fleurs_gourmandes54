export interface BookingAddonSnapshot {
  id?: string
  addonId?: string | null
  name: string
  price: number
  quantity: number
}

export function calculateBookingTotal(booking: {
  prestationPrice: number
  quantity: number
  supplements?: unknown
  addons?: { price: number; quantity?: number }[]
  discountAmount?: number | null
}): number {
  const mainTotal = booking.prestationPrice * booking.quantity
  let supplementsTotal = 0
  try {
    const supps =
      typeof booking.supplements === "string"
        ? JSON.parse(booking.supplements)
        : booking.supplements
    if (Array.isArray(supps)) {
      supplementsTotal = supps.reduce(
        (acc: number, s: { price?: number | string }) => acc + (Number(s?.price) || 0),
        0
      )
    }
  } catch {
    // Ignorer un JSON malformé
  }

  const addonsTotal = Array.isArray(booking.addons)
    ? booking.addons.reduce(
        (acc, a) => acc + (Number(a.price) || 0) * (Number(a.quantity) || 1),
        0
      )
    : 0

  return Math.max(0, mainTotal + supplementsTotal + addonsTotal - (booking.discountAmount || 0))
}
