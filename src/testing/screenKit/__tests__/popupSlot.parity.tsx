import { describe, expect, it, jest } from "@jest/globals"

import { openScreen } from "testing/screenKit"

// The kit empties tappler-shared's pop-up slot and sheet state when a session
// unmounts (engine.tsx, testing/popupSlotReset), so a second session in the
// same row starts from nothing: a pop-up the first left up, or one it
// unmounted while up (held as dismissing on its fake clock), would hold every
// pop-up of the second back.

type Slot = typeof import("@tappler/shared/src/hooks/popupSlot")
type Sheets =
  typeof import("@tappler/shared/src/components/NativeSheet/sheetPresence")

// The render registry's copies (the kit loaded it for this platform), as the
// app's code gets them: through jest.setup.js's mocks.
const slotHere = () =>
  jest.requireMock<Slot>("@tappler/shared/src/hooks/popupSlot")
const sheetsHere = () =>
  jest.requireMock<Sheets>(
    "@tappler/shared/src/components/NativeSheet/sheetPresence"
  )

describe("screenKit: the pop-up slot across sessions", () => {
  it.each(["ios", "android"] as const)(
    "%s: a session that leaves the slot held and a sheet presenting leaves an empty store when it unmounts",
    async (platform) => {
      const session = await openScreen(
        () => {
          const slot = slotHere()
          const onGrant = () => undefined
          slot.fileRequest(slot.nextPopupKey(), { eligible: true, onGrant })
          slot.fileRequest(slot.nextPopupKey(), { eligible: true, onGrant })
          sheetsHere().markSheetPresenting("sheet")
          return () => null
        },
        { platform, navigation: "none" }
      )
      expect(slotHere().popupSlotSnapshot()).toMatchObject({
        holder: { state: "granted" },
        blocked: true,
      })
      session.unmount()
      expect(slotHere().popupSlotSnapshot()).toEqual({
        holder: null,
        waiting: [],
        blocked: false,
      })
      expect(sheetsHere().sheetsPresenting()).toEqual([])
    }
  )
})
