/* The kit loads each render's modules in the render's registry: the screen,
   React and the pop-up are all required inside the row's. */
import { describe, expect, it } from "@jest/globals"

import { copy, openScreen, pressText } from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA } from "testing/screenKit/fixtures/api"
import { JOB } from "testing/screenKit/fixtures/entities"
import { PARITY_MATRIX, type ParityEnv } from "testing/hostTreeParity"
import {
  SUSPENDED_ANSWER,
  SUSPENDED_MESSAGE,
  cardsShown,
} from "testing/suspendedPopup"

import { JOB_OPPORTUNITIES, SVG_ART } from "../../__fixtures__/jobStates"

/*
 * A suspended customer's hire (Select on an Other Pros card) is refused with
 * a 403 CUSTOMER_SUSPENDED and the app answers it with one app-wide pop-up
 * (the pop-up is mounted beside the navigator in App.tsx; here it sits beside
 * the screen). The request's screen adds no error card of its own on top,
 * which the pop-up slot would otherwise show right after the first one
 * closed, and still puts the pro's card back.
 */
const load = () => {
  const React = require("react")
  const Screen = require("../JobDetailScreen").default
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
      getCustomerJobById: { data: JOB_OPPORTUNITIES },
      respondToOpportunity: SUSPENDED_ANSWER,
    },
    http: () => ({ text: SVG_ART }),
    lang: env.language,
    platform: env.platform,
    route: { name: "JobDetailScreen", params: { jobId: JOB.id } },
  })

describe("JobDetailScreen: a hire refused for a suspended account", () => {
  it.each(PARITY_MATRIX)(
    "only the app-wide pop-up appears, and the pro's card is put back [$language $platform]",
    async (env) => {
      const session = await open(env)
      try {
        await session.act(() => {
          pressText(session.root, copy(env, "other_pros_tab"))
        })
        const selectMe = JSON.stringify(copy(env, "select_me").toUpperCase())
        const cards = () =>
          JSON.stringify(session.tree()).split(selectMe).length
        const before = cards()

        await session.act(() => {
          pressText(session.root, copy(env, "select_me").toUpperCase(), {
            nth: 0,
          })
        }, 1500)
        expect(
          session
            .requests()
            .filter((request) => request.endpoint === "respondToOpportunity")
        ).toHaveLength(1)
        expect(cards()).toBe(before)
        expect(JSON.stringify(session.tree())).not.toContain(
          copy(env, "pro_moved_to_selected")
        )

        const popups = await cardsShown(session, env)
        expect(popups).toHaveLength(1)
        expect(popups[0]).toContain(copy(env, "account_suspended_indefinite"))
        expect(popups[0]).not.toContain(SUSPENDED_MESSAGE)
        expect(popups[0]).not.toContain(copy(env, "an_error_occurred"))
      } finally {
        session.unmount()
      }
    }
  )
})
