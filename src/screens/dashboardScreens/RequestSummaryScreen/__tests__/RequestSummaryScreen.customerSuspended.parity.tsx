/* The kit loads each render's modules in the render's registry: the screen,
   React and the pop-up are all required inside the row's. */
import { describe, expect, it } from "@jest/globals"

import { copy, openScreen, pressTitled } from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA } from "testing/screenKit/fixtures/api"
import { ROUTE_PARAMS } from "testing/screenKit/fixtures/routes"
import { PARITY_MATRIX, type ParityEnv } from "testing/hostTreeParity"
import {
  SUSPENDED_ANSWER,
  SUSPENDED_MESSAGE,
  cardsShown,
} from "testing/suspendedPopup"

/*
 * A suspended customer's request is refused with a 403 CUSTOMER_SUSPENDED
 * and the app answers it with one app-wide pop-up (the pop-up is mounted
 * beside the navigator in App.tsx; here it sits beside the screen). The
 * summary adds no card of its own on top, which the pop-up slot would
 * otherwise show right after the first one closed.
 */
const load = () => {
  const React = require("react")
  const Screen = require("../RequestSummaryScreen").default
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

const PARAMS = ROUTE_PARAMS.RequestSummaryScreen as Record<string, unknown>
const open = (env: ParityEnv) =>
  openScreen(load, {
    ...screenState("data"),
    api: {
      ...DATA,
      createJob: SUSPENDED_ANSWER,
    },
    lang: env.language,
    platform: env.platform,
    route: { name: "RequestSummaryScreen", params: PARAMS },
  })

describe("RequestSummaryScreen: a request refused for a suspended account", () => {
  it.each(PARITY_MATRIX)(
    "only the app-wide pop-up appears, and nothing follows it [$language $platform]",
    async (env) => {
      const session = await open(env)
      try {
        await session.act(() => {
          pressTitled(session.root, copy(env, "send_request"))
        })
        expect(
          session.requests().filter((r) => r.endpoint === "createJob")
        ).toHaveLength(1)

        const cards = await cardsShown(session, env)
        expect(cards).toHaveLength(1)
        expect(cards[0]).toContain(copy(env, "account_suspended_indefinite"))
        expect(cards[0]).not.toContain(SUSPENDED_MESSAGE)
        expect(session.navigation.actions).toEqual([])
      } finally {
        session.unmount()
      }
    }
  )
})
