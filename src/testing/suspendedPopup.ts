import {
  copy,
  pressTitled,
  type EndpointAnswer,
  type ScreenSession,
} from "testing/screenKit"
import type { ParityEnv } from "testing/hostTreeParity"

/*
 * What the screen tests of a suspended customer's refused request share (the
 * pop-up itself is CustomerSuspendedModal, mounted beside the navigator in
 * App.tsx; each test loads it beside the screen).
 */

/**
 * The server's own words, which only a screen's own card would show. Not the
 * pop-up's line, which a check for it would match inside.
 */
export const SUSPENDED_MESSAGE = "This customer may not send new requests."

/** The backend's answer to a suspended customer's new activity, no end date. */
export const SUSPENDED_ANSWER: EndpointAnswer = {
  error: {
    status: 403,
    data: {
      statusCode: 403,
      code: "CUSTOMER_SUSPENDED",
      message: SUSPENDED_MESSAGE,
      suspendedUntil: null,
    },
  },
}

/**
 * Every card the screen puts up, whole, in the order the pop-up slot shows
 * them: each is read, then closed with OK, which lets the next one in. One
 * card means the app-wide pop-up spoke alone.
 */
export const cardsShown = async (
  session: ScreenSession,
  env: ParityEnv
): Promise<string[]> => {
  const ok = copy(env, "OK")
  const cards: string[] = []
  for (let turn = 0; turn < 4; turn += 1) {
    const shown = JSON.stringify(session.tree())
    if (!shown.includes(JSON.stringify(ok))) break
    cards.push(shown)
    await session.act(() => {
      pressTitled(session.root, ok)
    }, 3000)
  }
  return cards
}
