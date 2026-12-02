// tappler-shared's pop-up slot (hooks/popupSlot.ts) and its sheet state
// (components/NativeSheet/sheetPresence.ts) are module stores. What a test
// leaves in them would hold every later pop-up of its file back: a pop-up
// still up when the test ends keeps the slot, and one unmounted while up
// holds it as dismissing for 2 s on a fake clock the next test replaces, so
// the release never runs. jest.setup.js hands each registry's copy of the
// two modules (the real ones) here as it loads, since the parity kit loads
// the app once per platform registry and a file can hold several, and empties
// them all after every test and when a kit session unmounts (engine.tsx).
// With the slot off nothing files there, so emptying them changes nothing.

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

// The slot first, so a sheet's clear finds no request to hand it to.
export const resetPopupSlots = () => {
  const { slots, sheets } = copies()
  slots.forEach((slot) => slot.resetPopupSlotForTests())
  sheets.forEach((presence) =>
    presence.sheetsPresenting().forEach(presence.clearSheetPresenting)
  )
}
