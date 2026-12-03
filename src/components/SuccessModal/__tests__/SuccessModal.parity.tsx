/* eslint-disable global-require, @typescript-eslint/no-var-requires --
   the kit loads each render's modules in the render's registry. */
import { describe, expect, it, jest } from "@jest/globals"
import path from "path"

import {
  copy,
  openScreen,
  pressTitled,
  renderScreen,
  rowsByPlatform,
} from "testing/screenKit"
import {
  PARITY_MATRIX,
  captureCommit,
  expectParity,
  parityName,
} from "testing/hostTreeParity"
import {
  buildProps,
  componentImport,
  expectClassFree,
  harvestFilesFor,
  harvesting,
  readHarvest,
  writeHarvest,
  type HarvestOptions,
} from "testing/harvest"

/*
 * SuccessModal as its three call sites draw it (ChangePassword, UpdateEmail,
 * UpdateMobileNumber: a title, a description, its OK button), shown and
 * hidden, plus the two optional lines left out (the component draws each only
 * when given). The kit, for the Modal, the check icon and i18next.
 *
 * The prop sets are harvested from the call sites (testing/harvest) and
 * frozen in __fixtures__/SuccessModal.cases.json (a `t("key")` is drawn as
 * `t:key`). The shown rows' trees in __parity__ are the card as one shared
 * MainModal, captured on 1f52a0d and again on a8c369b, when its OK became
 * MainModal's own single (shared's ModalButtons); the hidden rows draw
 * nothing, as they did before it (each case names the commit).
 *
 *   DS_HARVEST=1 jest -c jest.parity.config.js <this file>   re-harvest
 *   yarn ds:parity:capture <this file> --force -t <rows>   recapture, for a
 *     change to the card's look made on purpose
 */

const load = () => require("../SuccessModal")

const FILES = harvestFilesFor(__dirname, "SuccessModal")

const OPTIONS: HarvestOptions = {
  srcRoot: path.resolve(__dirname, "../../.."),
  importFrom: componentImport("SuccessModal"),
  props: {
    isVisible: "bool",
    onClose: "fn",
    onModalHide: "fn",
    title: "text",
    descr: "text",
  },
}

type Case = { name: string; props: Record<string, unknown> }

/** The optional lines, left out one by one. */
const HAND: Case[] = [
  {
    name: "title only",
    props: { isVisible: true, title: "Password changed" },
  },
  {
    name: "description only",
    props: { isVisible: true, descr: "Your password was changed." },
  },
  { name: "no text", props: { isVisible: true } },
]

if (harvesting()) {
  describe("the harvest", () => {
    it("writes the cases", () => {
      writeHarvest(FILES, "SuccessModal", OPTIONS, captureCommit())
    })
  })
} else {
  const cases = readHarvest(FILES)

  it("the cases hand it no class, no DmText and no ActionBtn", () => {
    expectClassFree(cases.cases)
  })

  const harvested: Case[] = Object.entries(cases.cases).map(([id, entry]) => ({
    name: `${id} (${entry.sites[0]})`,
    props: buildProps(entry.props),
  }))
  const rows = rowsByPlatform([...harvested, ...HAND], PARITY_MATRIX)

  describe("the card draws as captured", () => {
    it.each(rows)("$name [$env.language $env.platform]", async (row) => {
      const tree = await renderScreen(load, {
        lang: row.env.language,
        platform: row.env.platform,
        navigation: "none",
        props: { onClose: () => {}, ...row.props },
      })
      expectParity(parityName(row.name, row.env), tree)
    })
  })

  // The converted button's handler runs (a handler lost in the conversion
  // draws the same tree: functions don't show in it).
  describe("OK closes the modal", () => {
    it.each(PARITY_MATRIX)("[$language $platform]", async (env) => {
      const onClose = jest.fn()
      const session = await openScreen(load, {
        lang: env.language,
        platform: env.platform,
        navigation: "none",
        props: { isVisible: true, onClose, title: "Done" },
      })
      try {
        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        })
        expect(onClose).toHaveBeenCalledTimes(1)
      } finally {
        session.unmount()
      }
    })
  })

  // A screen that leaves from onModalHide leaves after the card has gone: OK
  // only asks to close, and the hide comes once the parent has closed it.
  describe("the card says when it has gone", () => {
    it.each(PARITY_MATRIX)(
      "onModalHide runs once, after the card is closed and not at the press [$language $platform]",
      async (env) => {
        const closed = jest.fn()
        const hidden = jest.fn()
        let setVisible: (visible: boolean) => void = () => undefined
        const loadHarness = () => {
          const React = require("react") as typeof import("react")
          const Card = require("../SuccessModal").default
          const Harness = () => {
            const [visible, set] = React.useState(true)
            setVisible = set
            return React.createElement(Card, {
              isVisible: visible,
              onClose: closed,
              onModalHide: hidden,
              title: "Done",
            })
          }
          return { default: Harness }
        }
        // Past the card's own present backstop (the kit's Modal reports no
        // onShow), so a close starts at once.
        const session = await openScreen(loadHarness, {
          lang: env.language,
          platform: env.platform,
          navigation: "none",
          settleMs: 2500,
        })
        try {
          await session.act(() => {
            pressTitled(session.root, copy(env, "OK"))
          })
          expect(closed).toHaveBeenCalledTimes(1)
          expect(hidden).not.toHaveBeenCalled()
          await session.act(() => {
            setVisible(false)
          })
          expect(hidden).toHaveBeenCalledTimes(1)
          await session.settle(2500)
          expect(hidden).toHaveBeenCalledTimes(1)
        } finally {
          session.unmount()
        }
      }
    )
  })
}
