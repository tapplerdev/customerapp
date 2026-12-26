// tappler-shared's pop-up slot (hooks/popupSlot.ts) and its sheet state
// (components/NativeSheet/sheetPresence.ts) are module stores. What a test
// leaves in them would hold every later pop-up of its file back: a pop-up
// still up when the test ends keeps the slot, and one unmounted while up
// holds it as dismissing for 1 s on a fake clock the next test replaces, so
// the release never runs. jest.setup.js hands each registry's copy of the
// two modules (the real ones) here as it loads, since the parity kit loads
// the app once per platform registry and a file can hold several, and empties
// them all after every test and when a kit session unmounts (engine.tsx).
// With the slot off nothing asks there, so emptying them changes nothing.

import { appendFileSync } from "fs"
import { expect } from "@jest/globals"

type SlotModule = typeof import("@tappler/shared/src/hooks/popupSlot")
type SheetModule =
  typeof import("@tappler/shared/src/components/NativeSheet/sheetPresence")

type Copies = { slots: Set<SlotModule>; sheets: Set<SheetModule> }

// On the test file's global, not in this module: this module has a copy in
// each registry too.
const copies = (): Copies => {
  const scope = globalThis as { __popupSlotCopies?: Copies }
  if (!scope.__popupSlotCopies) {
    scope.__popupSlotCopies = { slots: new Set(), sheets: new Set() }
  }
  return scope.__popupSlotCopies
}

export const trackPopupSlot = (slot: SlotModule) => {
  copies().slots.add(slot)
  return slot
}

export const trackSheetPresence = (sheets: SheetModule) => {
  copies().sheets.add(sheets)
  return sheets
}

// Opt in with POPUP_SLOT_LEAKS=<file>: before each reset, a pop-up that has
// the turn and isn't dismissing (still granted, presenting or shown when its
// test or its session ended) is appended to that file as a JSON line, with
// the test and where the reset ran. One that is dismissing is a pop-up
// unmounted while up, which the reset is there for. The reset empties the
// store either way.
const reportLeakedTurns = (at: string) => {
  // Not `process.env.POPUP_SLOT_LEAKS`: react-native-dotenv replaces that
  // with its value when babel transforms the file, and jest caches the
  // transform, so a later run would write where an earlier one asked.
  const { env } = process
  const file = env.POPUP_SLOT_LEAKS
  if (!file) return
  const { testPath, currentTestName } = expect.getState()
  copies().slots.forEach((slot) => {
    const { current, waiting, isSheetUp } = slot.popupSlotSnapshot()
    if (!current || current.state === "dismissing") return
    const row = {
      testPath,
      test: currentTestName,
      at,
      current,
      waiting,
      isSheetUp,
    }
    appendFileSync(file, `${JSON.stringify(row)}\n`)
  })
}

// The slot first, so a sheet's clear finds no waiting pop-up to give the turn
// to.
export const resetPopupSlots = (at = "the test's own reset") => {
  reportLeakedTurns(at)
  const { slots, sheets } = copies()
  slots.forEach((slot) => slot.resetPopupSlotForTests())
  sheets.forEach((presence) =>
    presence.sheetsPresenting().forEach(presence.clearSheetPresenting)
  )
}
