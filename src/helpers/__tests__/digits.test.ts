import { describe, expect, it } from "@jest/globals"

import { formatDay } from "helpers/digits"

/*
 * The one way the app draws a calendar day: the chat list's older rows and
 * the suspended pop-up's end date.
 */

// Midday UTC: the same calendar day on any phone from Hawaii to Tokyo.
const DAY = new Date("2026-12-09T12:00:00.000Z")

describe("formatDay", () => {
  it("draws the day the way the chat list does: 09/12/2026 in English", () => {
    expect(formatDay(DAY, false)).toBe("09/12/2026")
  })

  it("draws it year first with Arabic digits in Arabic", () => {
    expect(formatDay(DAY, true)).toBe("٢٠٢٦/١٢/٠٩")
  })
})
