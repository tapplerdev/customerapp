/* eslint-disable global-require, @typescript-eslint/no-var-requires -- each
   registry's copy is required inside it. */
import { describe, expect, it, jest } from "@jest/globals"

// jest.setup.js empties tappler-shared's pop-up slot and sheet state after
// every test, in every module registry (testing/popupSlotReset). The two
// rows run in order: the first leaves both held, in a registry this file
// left behind (jest.resetModules, as the parity kit does on a platform
// switch) and in the current one, and the second finds them empty.

type Slot = typeof import("@tappler/shared/src/hooks/popupSlot")
type Sheets =
  typeof import("@tappler/shared/src/components/NativeSheet/sheetPresence")

const load = () => ({
  slot: require("@tappler/shared/src/hooks/popupSlot") as Slot,
  sheets:
    require("@tappler/shared/src/components/NativeSheet/sheetPresence") as Sheets,
})

const before = load()
jest.resetModules()
const current = load()
const copies = () => [before, current]

describe("tappler-shared's pop-up slot between tests", () => {
  it("a test leaves the slot held, a request waiting and a sheet presenting, in two registries", () => {
    expect(current.slot).not.toBe(before.slot)
    copies().forEach(({ slot, sheets }) => {
      const onGrant = () => undefined
      slot.fileRequest(slot.nextPopupKey(), { eligible: true, onGrant })
      slot.fileRequest(slot.nextPopupKey(), { eligible: true, onGrant })
      sheets.markSheetPresenting(1)
      expect(slot.popupSlotSnapshot()).toMatchObject({
        holder: { state: "granted" },
        blocked: true,
      })
      expect(slot.popupSlotSnapshot().waiting).toHaveLength(1)
    })
  })

  it("the next test finds both empty in both registries", () => {
    copies().forEach(({ slot, sheets }) => {
      expect(slot.popupSlotSnapshot()).toEqual({
        holder: null,
        waiting: [],
        blocked: false,
      })
      expect(sheets.sheetsPresenting()).toEqual([])
    })
  })
})
