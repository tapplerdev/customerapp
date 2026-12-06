/* The kit loads each render's modules in the render's registry: the screen,
   React and the pop-up are all required inside the row's. */
import { describe, expect, it } from "@jest/globals"

import { copy, openScreen, pressIcon, pressTitled } from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA } from "testing/screenKit/fixtures/api"
import { JOB } from "testing/screenKit/fixtures/entities"
import { PARITY_MATRIX, type ParityEnv } from "testing/hostTreeParity"
import {
  SUSPENDED_ANSWER,
  SUSPENDED_MESSAGE,
  cardsShown,
} from "testing/suspendedPopup"

import { JOB_REVIEWABLE } from "../../__fixtures__/jobStates"

/*
 * A suspended customer's review is refused with a 403 CUSTOMER_SUSPENDED and
 * the app answers it with one app-wide pop-up (the pop-up is mounted beside
 * the navigator in App.tsx; here it sits beside the screen). The form adds no
 * card of its own on top, which the pop-up slot would otherwise show right
 * after the first one closed, and keeps what was filled in.
 */
const load = () => {
  const React = require("react")
  const Screen = require("../ReviewFormScreen").default
  const Popup = require("components/CustomerSuspendedModal").default
  const WithPopup = (props: Record<string, unknown>) =>
    React.createElement(
      React.Fragment,
      null,
      React.createElement(Screen, props),
      React.createElement(Popup)
    )
  return { default: WithPopup }
}

const open = (env: ParityEnv) =>
  openScreen(load, {
    ...screenState("data"),
    api: {
      ...DATA,
      getCustomerJobById: { data: JOB_REVIEWABLE },
      createReview: SUSPENDED_ANSWER,
    },
    lang: env.language,
    platform: env.platform,
    route: { name: "ReviewFormScreen", params: { jobId: JOB.id, proId: 1001 } },
  })

describe("ReviewFormScreen: a review refused for a suspended account", () => {
  it.each(PARITY_MATRIX)(
    "only the app-wide pop-up appears, and the filled form can be sent again [$language $platform]",
    async (env) => {
      const session = await open(env)
      try {
        await session.act(() => {
          pressTitled(session.root, copy(env, "yes"))
          // five stars a row, in screen order
          for (let row = 0; row < 5; row += 1) {
            pressIcon(session.root, { icon: "svg:star", nth: row * 5 + row })
          }
        })
        const sends = () =>
          session
            .requests()
            .filter((request) => request.endpoint === "createReview")

        await session.act(() => {
          pressTitled(session.root, copy(env, "submit_review"))
        })
        expect(sends()).toHaveLength(1)
        const cards = await cardsShown(session, env)
        expect(cards).toHaveLength(1)
        expect(cards[0]).toContain(copy(env, "account_suspended_indefinite"))
        expect(cards[0]).not.toContain(SUSPENDED_MESSAGE)
        expect(session.navigation.actions).toEqual([])

        // Nothing filled in is lost, and Submit is not left spinning.
        await session.act(() => {
          pressTitled(session.root, copy(env, "submit_review"))
        })
        expect(sends()).toHaveLength(2)
        expect(await cardsShown(session, env)).toHaveLength(1)
      } finally {
        session.unmount()
      }
    }
  )
})
