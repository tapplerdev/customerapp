import { describe, expect, it, jest } from "@jest/globals"

// jest.setup.js empties tappler-shared's pop-up slot and sheet state after
// every test, in every module registry (testing/popupSlotReset). The two
// rows run in order: the first leaves both held, in a registry this file
// left behind (jest.resetModules, as the parity kit does on a platform
// switch) and in the current one, and the second finds them empty.

type Slot = typeof import("@tappler/shared/src/hooks/popupSlot")
type Sheets =
  typeof import("@tappler/shared/src/components/NativeSheet/sheetPresence")

// A registry's copies as the app's code gets them: through jest.setup.js's
// mocks, which hand each copy to the reset as it loads.
const load = () => ({
  slot: jest.requireMock<Slot>("@tappler/shared/src/hooks/popupSlot"),
  sheets: jest.requireMock<Sheets>(
    "@tappler/shared/src/components/NativeSheet/sheetPresence"
  ),
})

const before = load()
jest.resetModules()
const current = load()
const copies = () => [before, current]

describe("tappler-shared's pop-up slot between tests", () => {
  it("a test leaves the slot held, a pop-up waiting and a sheet presenting, in two registries", () => {
    expect(current.slot).not.toBe(before.slot)
    copies().forEach(({ slot, sheets }) => {
      const onTurn = () => undefined
      slot.askForTurn(slot.newPopupId(), { isReadyForTurn: true, onTurn })
      slot.askForTurn(slot.newPopupId(), { isReadyForTurn: true, onTurn })
      sheets.markSheetPresenting(1)
      expect(slot.popupSlotSnapshot()).toMatchObject({
        current: { state: "granted" },
        isSheetUp: true,
      })
      expect(slot.popupSlotSnapshot().waiting).toHaveLength(1)
    })
  })

  it("the next test finds both empty in both registries", () => {
    copies().forEach(({ slot, sheets }) => {
      expect(slot.popupSlotSnapshot()).toEqual({
        current: null,
        waiting: [],
        isSheetUp: false,
      })
      expect(sheets.sheetsPresenting()).toEqual([])
    })
  })
})
