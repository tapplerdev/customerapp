/* The kit loads each render's modules in the render's registry: the screen,
   React and the pop-up are all required inside the row's. */
import { describe, expect, it } from "@jest/globals"

import { copy, openScreen, pressTitled } from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA } from "testing/screenKit/fixtures/api"
import { ADDRESS, ROUTE_PARAMS } from "testing/screenKit/fixtures/routes"
import { PRO_FOOD } from "testing/screenKit/fixtures/entities"
import { PARITY_MATRIX, type ParityEnv } from "testing/hostTreeParity"
import {
  SUSPENDED_ANSWER,
  SUSPENDED_MESSAGE,
  cardsShown,
} from "testing/suspendedPopup"

import {
  DRAFT_ONE_LINE,
  RICH_MENU,
  cartState,
} from "../../FoodMenuScreen/__fixtures__/food"

/*
 * A suspended customer's order is refused with a 403 CUSTOMER_SUSPENDED and
 * the app answers it with one app-wide pop-up (the pop-up is mounted beside
 * the navigator in App.tsx; here it sits beside the screen). The review adds
 * no card of its own on top, which the pop-up slot would otherwise show right
 * after the first one closed. The basket stays for another try once the
 * suspension is over.
 */
const load = () => {
  const React = require("react")
  const Screen = require("../FoodOrderReviewScreen").default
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
    state: cartState(
      screenState("data").state.auth!,
      [DRAFT_ONE_LINE],
      ADDRESS
    ),
    api: {
      ...DATA,
      getProMenu: { data: RICH_MENU },
      createJob: SUSPENDED_ANSWER,
    },
    lang: env.language,
    platform: env.platform,
    route: {
      name: "FoodOrderReviewScreen",
      params: ROUTE_PARAMS.FoodOrderReviewScreen!,
    },
  })

describe("FoodOrderReviewScreen: an order refused for a suspended account", () => {
  it.each(PARITY_MATRIX)(
    "only the app-wide pop-up appears, and the basket stays [$language $platform]",
    async (env) => {
      const session = await open(env)
      try {
        await session.act(() => {
          pressTitled(session.root, copy(env, "submit_order"))
        })
        const sent = session
          .requests()
          .filter((r) => r.endpoint === "createJob")
        expect(sent).toHaveLength(1)

        const cards = await cardsShown(session, env)
        expect(cards).toHaveLength(1)
        expect(cards[0]).toContain(copy(env, "account_suspended_indefinite"))
        expect(cards[0]).not.toContain(SUSPENDED_MESSAGE)
        expect(session.navigation.actions).toEqual([])

        // The basket is kept, its key marked refused as for any 4xx.
        const carts = (
          session.store.getState() as {
            cart: {
              carts: Record<number, { submitKeyRefused?: boolean }>
            }
          }
        ).cart.carts
        expect(Object.keys(carts)).toEqual([String(PRO_FOOD.id)])
        expect(carts[PRO_FOOD.id].submitKeyRefused).toBe(true)
      } finally {
        session.unmount()
      }
    }
  )
})
