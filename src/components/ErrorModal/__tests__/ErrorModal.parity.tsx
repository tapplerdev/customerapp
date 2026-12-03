import { describe, it } from "@jest/globals"
import path from "path"

/*
 * ErrorModal (the red-cross error card), pinned to what it drew before its
 * conversion, for every prop set its call sites hand it, visible and not.
 *
 * The prop sets are harvested from the call sites (testing/harvest) and
 * frozen in __fixtures__/ErrorModal.cases.json; the sites pass no class
 * names. The card is shared's MainModal. The trees in __parity__ were
 * captured from ErrorModal before its conversion, and the shown rows again
 * on a8c369b, when MainModal's OK became shared's ModalButtons single (each
 * case names the commit). Both languages, both platforms.
 *
 *   DS_HARVEST=1 jest -c jest.parity.config.js <this file>   re-harvest (writes the cases)
 *   yarn ds:parity:capture <this file> --force -t <rows>     recapture, for a
 *     change to the card's look made on purpose
 */

/* eslint-disable import/first */
import { renderScreen, rowsByPlatform } from "testing/screenKit"
import {
  PARITY_MATRIX,
  captureCommit,
  expectParity,
  parityName,
} from "testing/hostTreeParity"
import {
  componentImport,
  expectClassFree,
  harvestFilesFor,
  harvesting,
  readHarvest,
  writeHarvest,
  type HarvestOptions,
  type HarvestedCase,
} from "testing/harvest"
/* eslint-enable import/first */

const FILES = harvestFilesFor(__dirname, "ErrorModal")

const OPTIONS: HarvestOptions = {
  srcRoot: path.resolve(__dirname, "../../.."),
  importFrom: componentImport("ErrorModal"),
  props: {
    isVisible: "bool",
    onClose: "fn",
    title: "text",
    descr: "text",
    Icon: "node",
  },
}

/** A row's component, loaded in the row's own registry (the kit's rule). */
const loaderFor = (entry: HarvestedCase) => () => {
  /* eslint-disable global-require, @typescript-eslint/no-var-requires */
  const React = require("react") as typeof import("react")
  const { buildProps } =
    require("testing/harvest") as typeof import("testing/harvest")
  const { DmText, DmView } = require("@tappler/shared/src/components/UI")
  const ELEMENTS = { DmText, DmView }
  const Component = require("../ErrorModal").default
  /* eslint-enable global-require, @typescript-eslint/no-var-requires */
  const Harness = () =>
    React.createElement(
      Component,
      buildProps(entry.props, { elements: ELEMENTS, opaque: () => undefined })
    )
  return { default: Harness }
}

if (harvesting()) {
  describe("the harvest", () => {
    it("writes the cases", () => {
      writeHarvest(FILES, "ErrorModal", OPTIONS, captureCommit())
    })
  })
} else {
  const harvested = readHarvest(FILES)

  it("the cases hand it no class, no DmText and no ActionBtn", () => {
    expectClassFree(harvested.cases)
  })

  const cases: Record<string, HarvestedCase> = harvested.cases
  const rows = rowsByPlatform(
    Object.entries(cases).map(([id, entry]) => ({
      id,
      site: entry.sites[0],
      entry,
    })),
    PARITY_MATRIX
  )
  describe("ErrorModal draws as before", () => {
    it.each(rows)("$id ($site) [$env.language $env.platform]", async (row) => {
      const { id, entry, env } = row
      const tree = await renderScreen(loaderFor(entry), {
        lang: env.language,
        platform: env.platform,
        navigation: "none",
      })
      expectParity(parityName(id, env), tree)
    })
  })
}
