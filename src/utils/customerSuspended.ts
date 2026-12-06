import { format } from "date-fns"

import { localizeDateString } from "helpers/digits"

/**
 * The 403 the backend answers a suspended customer's new activity with
 * (sending a message, a request or an order, hiring a pro, a review). The
 * end of the suspension rides beside the code, null when it has none.
 */
export const CUSTOMER_SUSPENDED = "CUSTOMER_SUSPENDED"

export type CustomerSuspension = {
  /** An ISO instant, or null for a suspension only an admin lifts. */
  suspendedUntil: string | null
}

/**
 * The suspension a failed request carries, or undefined for any other
 * failure. An end date that is not a date reads as none, so the pop-up never
 * says "until Invalid Date".
 */
export const customerSuspensionOf = (
  error: unknown
): CustomerSuspension | undefined => {
  const data = (error as { data?: unknown } | null | undefined)?.data as
    { code?: unknown; suspendedUntil?: unknown } | null | undefined
  if (data?.code !== CUSTOMER_SUSPENDED) return undefined

  const until = data.suspendedUntil
  const isDate = typeof until === "string" && !Number.isNaN(Date.parse(until))
  return { suspendedUntil: isDate ? until : null }
}

/**
 * The day a suspension ends, as the chat list draws a date: 09/12/2026, and
 * in Arabic year first with Arabic digits. On the phone's own clock.
 */
export const suspendedDay = (suspendedUntil: string, isAr: boolean): string => {
  const date = new Date(suspendedUntil)
  return isAr
    ? localizeDateString(format(date, "yyyy/MM/dd"), true)
    : format(date, "dd/MM/yyyy")
}
