import { describe, expect, it } from "@jest/globals"

import { customerSuspensionOf, suspendedDay } from "utils/customerSuspended"

/*
 * What the base query reads off a failed request to raise the suspended
 * pop-up, and the day it draws.
 */

// Midday UTC: the same calendar day on any phone from Hawaii to Tokyo.
const UNTIL = "2026-12-09T12:00:00.000Z"

describe("customerSuspensionOf", () => {
  it("reads the end date off the 403 CUSTOMER_SUSPENDED body", () => {
    expect(
      customerSuspensionOf({
        status: 403,
        data: {
          statusCode: 403,
          code: "CUSTOMER_SUSPENDED",
          message: "Your account is suspended.",
          suspendedUntil: UNTIL,
        },
      })
    ).toEqual({ suspendedUntil: UNTIL })
  })

  it("reads an indefinite suspension, null or left out, as no end date", () => {
    expect(
      customerSuspensionOf({
        status: 403,
        data: { code: "CUSTOMER_SUSPENDED", suspendedUntil: null },
      })
    ).toEqual({ suspendedUntil: null })
    expect(
      customerSuspensionOf({
        status: 403,
        data: { code: "CUSTOMER_SUSPENDED" },
      })
    ).toEqual({ suspendedUntil: null })
  })

  it("reads an end date that is not a date as indefinite, never as 'until Invalid date'", () => {
    expect(
      customerSuspensionOf({
        status: 403,
        data: { code: "CUSTOMER_SUSPENDED", suspendedUntil: "soon" },
      })
    ).toEqual({ suspendedUntil: null })
    expect(
      customerSuspensionOf({
        status: 403,
        data: { code: "CUSTOMER_SUSPENDED", suspendedUntil: 42 },
      })
    ).toEqual({ suspendedUntil: null })
  })

  it("answers nothing for any other failure", () => {
    expect(
      customerSuspensionOf({
        status: 403,
        data: { code: "PRO_ACCOUNT_NOT_ACTIVE", accountStatus: "suspended" },
      })
    ).toBeUndefined()
    expect(
      customerSuspensionOf({ status: 403, data: { code: "CHAT_BLOCKED" } })
    ).toBeUndefined()
    expect(customerSuspensionOf({ status: 403, data: {} })).toBeUndefined()
    expect(
      customerSuspensionOf({ status: "FETCH_ERROR", error: "Network" })
    ).toBeUndefined()
    expect(customerSuspensionOf({ status: 500, data: null })).toBeUndefined()
    expect(customerSuspensionOf(undefined)).toBeUndefined()
    expect(customerSuspensionOf(null)).toBeUndefined()
  })
})

describe("suspendedDay", () => {
  it("draws the day the way the chat list does: 09/12/2026 in English", () => {
    expect(suspendedDay(UNTIL, false)).toBe("09/12/2026")
  })

  it("draws it year first with Arabic digits in Arabic", () => {
    expect(suspendedDay(UNTIL, true)).toBe("٢٠٢٦/١٢/٠٩")
  })
})
