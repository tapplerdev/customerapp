/* eslint-disable global-require, @typescript-eslint/no-var-requires -- the
   render registry's copy is required inside it. */
import { describe, expect, it } from "@jest/globals"

import { openScreen } from "testing/screenKit"

// The kit empties tappler-shared's pop-up slot and sheet state when a session
// unmounts (engine.tsx, testing/popupSlotReset), so a second session in the
// same row starts from nothing: a pop-up the first left up, or one it
// unmounted while up (held as dismissing on its fake clock), would hold every
// pop-up of the second back.

type Slot = typeof import("@tappler/shared/src/hooks/popupSlot")
type Sheets =
  typeof import("@tappler/shared/src/components/NativeSheet/sheetPresence")

// The render registry's copies (the kit loaded it for this platform).
const slotHere = () => require("@tappler/shared/src/hooks/popupSlot") as Slot
const sheetsHere = () =>
  require("@tappler/shared/src/components/NativeSheet/sheetPresence") as Sheets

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
          sheetsHere().markSheetPresenting(1)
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
