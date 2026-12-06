import { format } from "date-fns"

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"

/** Replace Latin digits with Arabic-Indic ones (١٢٣) for Arabic UI copy. */
export const toArabicDigits = (value: string): string =>
  value.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)])

/** Localize a formatted time/date string for Arabic: Arabic-Indic digits and
 *  the ص/م meridiem instead of AM/PM. No-op-safe for strings without either. */
export const localizeDateString = (value: string, isAr: boolean): string =>
  isAr ? toArabicDigits(value).replace(/am/i, "ص").replace(/pm/i, "م") : value

/** A calendar day as the chat list draws it: 09/12/2026, and in Arabic year
 *  first with Arabic-Indic digits (٢٠٢٦/١٢/٠٩). On the phone's own clock. */
export const formatDay = (date: Date, isAr: boolean): string =>
  isAr
    ? localizeDateString(format(date, "yyyy/MM/dd"), true)
    : format(date, "dd/MM/yyyy")
