/* eslint-disable global-require, @typescript-eslint/no-var-requires --
   the kit loads each render's modules in the render's registry. */
import { describe, expect, it } from "@jest/globals"

import {
  copy,
  deliverHeldDismiss,
  holdModalDismiss,
  openScreen,
  pressIcon,
  pressText,
  pressTitled,
  rowsByPlatform,
  treeAfter,
  type Step,
} from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { ROUTE_PARAMS } from "testing/screenKit/fixtures/routes"
import {
  PARITY_MATRIX,
  expectParity,
  parityName,
  type ParityEnv,
} from "testing/hostTreeParity"

/*
 * View address: the name in the header and the field, four read-only rows
 * (a dash for a missing value), the Delete link and its confirmation card
 * (MainModal: icon, title, Yes and No, the screen's own title and card
 * styles), and Yes while the delete is in flight. The presses: No, a
 * delete that goes back once the card has gone, and a refused one that
 * closes the card and shows the error card.
 */

const load = () => require("../ViewAddressScreen")

const COMPLETE = ROUTE_PARAMS.ViewAddressScreen as object
const BARE = {
  addressId: 777,
  name: "Cottage",
  streetAddress: "",
  city: "",
  governorate: "",
  type: "",
}
const LONG_NAME = {
  ...COMPLETE,
  name: "My mother's second flat near the Nile, fourth floor",
}

const base = screenState("data")
const optionsFor = (
  env: ParityEnv,
  params: object = COMPLETE,
  answer: "pending" | "accepted" | "refused" = "pending"
) => ({
  ...base,
  api: {
    ...base.api,
    deleteCustomerAddress:
      answer === "pending"
        ? ("loading" as const)
        : answer === "accepted"
          ? { data: {} }
          : { error: { status: 500, data: { message: "no" } } },
  },
  lang: env.language,
  platform: env.platform ?? "ios",
  route: { name: "ViewAddressScreen", params },
})

const askDelete: Step = (root, env) => pressText(root, copy(env, "delete"))
const yes: Step = (root, env) => pressTitled(root, copy(env, "yes"))
const no: Step = (root, env) => pressTitled(root, copy(env, "no"))
const ok: Step = (root, env) => pressTitled(root, copy(env, "OK"))

const CASES: { label: string; params?: object; steps?: Step[] }[] = [
  { label: "as opened" },
  { label: "missing values draw dashes", params: BARE },
  { label: "a long name", params: LONG_NAME },
  { label: "delete asked", steps: [askDelete] },
  { label: "delete confirmed, in flight", steps: [askDelete, yes] },
]

/*
 * The rows that show a pop-up with shared MainModal's own buttons were
 * captured again on a8c369b, when those buttons became shared's ModalButtons
 * (a full-width 44pt single, a pair of 40pt halves). Every other row is as it
 * was.
 */
describe("ViewAddressScreen", () => {
  it.each(rowsByPlatform(CASES, PARITY_MATRIX))(
    "$label [$env.language $env.platform]",
    async ({ label, params, steps, env }) => {
      expectParity(
        parityName(label, env),
        await treeAfter(load, optionsFor(env, params), env, steps)
      )
    }
  )
})

describe("ViewAddressScreen presses", () => {
  const envs = rowsByPlatform([{}], PARITY_MATRIX)
  const card = (session: Awaited<ReturnType<typeof openScreen>>) =>
    session.root.findAll(
      (node) =>
        typeof node.type !== "string" &&
        "isVisible" in node.props &&
        "isBtnsTwo" in node.props
    )[0].props
  const run = async (
    session: Awaited<ReturnType<typeof openScreen>>,
    env: ParityEnv,
    steps: Step[]
  ) => {
    for (const step of steps) {
      // eslint-disable-next-line no-await-in-loop
      await session.act(() => {
        step(session.root, env)
      })
    }
  }

  it.each(envs)(
    "Delete asks, No closes the card [$env.language $env.platform]",
    async ({ env }) => {
      const session = await openScreen(load, optionsFor(env))
      try {
        expect(card(session).isVisible).toBe(false)
        await run(session, env, [askDelete])
        expect(card(session).isVisible).toBe(true)
        await run(session, env, [no])
        expect(card(session).isVisible).toBe(false)
        expect(session.requests().filter((r) => r.type === "mutation")).toEqual(
          []
        )
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Yes deletes this address, closes the card, and goes back once it has gone [$env.language $env.platform]",
    async ({ env }) => {
      const session = await openScreen(
        load,
        optionsFor(env, COMPLETE, "accepted")
      )
      try {
        await run(session, env, [askDelete])
        // The screen leaves once the card has gone, which on iOS is the end
        // of its close (its hide report, held back here while the fade would
        // run), not the answer.
        holdModalDismiss(true)
        await run(session, env, [yes])
        const sent = session
          .requests()
          .filter((r) => r.endpoint === "deleteCustomerAddress")
        expect(sent).toHaveLength(1)
        expect(JSON.stringify(sent[0].args)).toContain(
          String((COMPLETE as { addressId: number }).addressId)
        )
        expect(card(session).isVisible).toBe(false)
        if (env.platform === "ios") {
          expect(session.navigation.actions).toEqual([])
        }
        await session.act(() => deliverHeldDismiss(session.root))
        expect(session.navigation.actions).toEqual([
          expect.objectContaining({ type: "GO_BACK" }),
        ])
      } finally {
        holdModalDismiss(false)
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a refused delete closes the card, then the error card says so, and the screen stays [$env.language $env.platform]",
    async ({ env }) => {
      const session = await openScreen(
        load,
        optionsFor(env, COMPLETE, "refused")
      )
      try {
        await run(session, env, [askDelete, yes])
        expect(card(session).isVisible).toBe(false)
        expect(JSON.stringify(session.tree())).toContain(
          copy(env, "an_error_occurred")
        )
        await run(session, env, [ok])
        expect(JSON.stringify(session.tree())).not.toContain(
          copy(env, "an_error_occurred")
        )
        expect(session.navigation.actions).toEqual([])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the chevron goes back [$env.language $env.platform]",
    async ({ env }) => {
      const session = await openScreen(load, optionsFor(env))
      try {
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:chevron-left" })
        })
        expect(session.navigation.actions).toEqual([
          expect.objectContaining({ type: "GO_BACK" }),
        ])
      } finally {
        session.unmount()
      }
    }
  )
})
