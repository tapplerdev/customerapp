/* The kit loads each render's modules in the render's registry: the screen,
   React and the pop-up are all required inside the row's. */
/* eslint-disable global-require, @typescript-eslint/no-var-requires */
import { describe, expect, it } from "@jest/globals"

import {
  copy,
  openScreen,
  pressIcon,
  pressTitled,
  rowsByPlatform,
  typeInto,
  type BackendFixtures,
  type EndpointAnswer,
} from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA } from "testing/screenKit/fixtures/api"
import {
  PARITY_MATRIX,
  type HostChild,
  type ParityEnv,
} from "testing/hostTreeParity"

import { THREAD, WITH_OFFER } from "../__fixtures__/chat"
import { spyOnKeyboard } from "../__fixtures__/keyboard"

/*
 * A suspended customer's new activity is refused by the backend with a 403
 * CUSTOMER_SUSPENDED, and the app answers any request that gets it with one
 * pop-up, wherever it was sent from. Sent here from the chat: the message
 * stays in the composer, no "failed to send" banner repeats the pop-up, and
 * nothing else on the screen is lost. The pop-up is mounted beside the
 * navigator in App.tsx; here it sits beside the screen.
 */

const load = () => {
  const React = require("react")
  const Screen = require("../MessagesDetailsScreen").default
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
const envs = rowsByPlatform([{}], PARITY_MATRIX)

// Midday UTC, so Cairo and every other zone draw the same day.
const UNTIL = "2026-12-09T12:00:00.000Z"
const refusal = (suspendedUntil?: string | null): EndpointAnswer => ({
  error: {
    status: 403,
    data: {
      statusCode: 403,
      code: "CUSTOMER_SUSPENDED",
      message: "Your account is suspended.",
      ...(suspendedUntil === undefined ? {} : { suspendedUntil }),
    },
  },
})

const open = (
  env: ParityEnv,
  extra: BackendFixtures = {},
  loader: () => unknown = load
) =>
  openScreen(loader, {
    ...screenState("data"),
    api: {
      ...DATA,
      getChats: { data: { data: [WITH_OFFER] } },
      getChatMessages: {
        data: { data: THREAD, page: 1, perPage: 20, total: THREAD.length },
      },
      markAllAsRead: { data: [] },
      ...extra,
    },
    lang: env.language,
    platform: env.platform,
    route: {
      name: "MessagesDetailsScreen",
      params: { chatPreview: WITH_OFFER },
    },
  })
type Session = Awaited<ReturnType<typeof open>>

/** Every text the screen draws, whole. */
const texts = (session: Session) => {
  const found: string[] = []
  const walk = (node: HostChild | null) => {
    if (!node) return
    if (typeof node === "string") {
      found.push(node)
      return
    }
    node.children?.forEach(walk)
  }
  walk(session.tree())
  return found
}

const composerValue = (session: Session) =>
  session.root.findAll((node) => (node.type as unknown) === "TextInput")[0]
    .props.value

const send = async (session: Session, words: string) => {
  await session.act(() => {
    typeInto(session.root, 0, words)
  })
  await session.act(() => {
    pressIcon(session.root, { icon: "svg:sendArrow" })
  }, 3000)
}

const sends = (session: Session) =>
  session.requests().filter((request) => request.endpoint === "sendMessage")

describe("a refused send from the chat: the app-wide suspended pop-up", () => {
  it.each(envs)(
    "a suspension with an end date says until when, keeps the message, and OK closes it [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, { sendMessage: refusal(UNTIL) })
      try {
        await send(session, "On my way")
        const date = env.language === "ar" ? "٢٠٢٦/١٢/٠٩" : "09/12/2026"
        const line = copy(env, "account_suspended_until").replace(
          "{{date}}",
          date
        )
        expect(texts(session)).toContain(line)
        if (env.language === "en") {
          expect(line).toBe("Your account is suspended until 09/12/2026.")
        }
        expect(sends(session)).toHaveLength(1)
        // Nothing typed is lost, and the pop-up is the only thing that speaks.
        expect(composerValue(session)).toBe("On my way")
        expect(texts(session).join("\n")).not.toContain(
          copy(env, "failed_to_send")
        )

        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        }, 3000)
        expect(texts(session)).not.toContain(line)
        expect(composerValue(session)).toBe("On my way")
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the pop-up is titled Account suspended, not the default Error, whether or not there is an end date [$env.language $env.platform]",
    async ({ env }) => {
      const title = env.language === "ar" ? "الحساب موقوف" : "Account suspended"
      for (const answer of [refusal(UNTIL), refusal(null)]) {
        const session = await open(env, { sendMessage: answer })
        try {
          await send(session, "On my way")
          const shown = texts(session)
          expect(shown).toContain(title)
          expect(shown).not.toContain(copy(env, "error"))
        } finally {
          session.unmount()
        }
      }
    }
  )

  it.each(envs)(
    "the keyboard goes down as the pop-up opens, as for the chat's other refusals, and the message stays [$env.language $env.platform]",
    async ({ env }) => {
      const keyboard = spyOnKeyboard(load, { countDismissals: true })
      const show =
        env.platform === "android" ? "keyboardDidShow" : "keyboardWillShow"
      const session = await open(
        env,
        { sendMessage: refusal(UNTIL) },
        keyboard.loader
      )
      try {
        await session.act(() => {
          keyboard.handlers[show]()
          typeInto(session.root, 0, "On my way")
        })
        const before = keyboard.dismissals
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:sendArrow" })
        }, 3000)
        expect(texts(session)).toContain(
          copy(env, "account_suspended_until").replace(
            "{{date}}",
            env.language === "ar" ? "٢٠٢٦/١٢/٠٩" : "09/12/2026"
          )
        )
        expect(keyboard.dismissals).toBeGreaterThan(before)
        expect(composerValue(session)).toBe("On my way")
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "an indefinite suspension, with no end date or a null one, says to contact us [$env.language $env.platform]",
    async ({ env }) => {
      for (const answer of [refusal(null), refusal()]) {
        const session = await open(env, { sendMessage: answer })
        try {
          await send(session, "Hello?")
          const shown = texts(session)
          expect(shown).toContain(copy(env, "account_suspended_indefinite"))
          expect(
            shown.filter((text) =>
              text.startsWith(
                copy(env, "account_suspended_until").split("{{date}}")[0]
              )
            )
          ).toEqual([])
          if (env.language === "en") {
            expect(copy(env, "account_suspended_indefinite")).toBe(
              "Your account is suspended. Contact us to learn more."
            )
          }
          expect(composerValue(session)).toBe("Hello?")
        } finally {
          session.unmount()
        }
      }
    }
  )

  it.each(envs)(
    "the pop-up comes back for the next refusal, once each [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, { sendMessage: refusal(UNTIL) })
      try {
        const words = copy(env, "account_suspended_until").split("{{date}}")[0]
        const lines = () =>
          texts(session).filter((shown) => shown.startsWith(words))

        await send(session, "First")
        expect(lines()).toHaveLength(1)
        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        }, 3000)
        expect(lines()).toHaveLength(0)

        await session.act(() => {
          pressIcon(session.root, { icon: "svg:sendArrow" })
        }, 3000)
        expect(sends(session)).toHaveLength(2)
        expect(lines()).toHaveLength(1)
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "any other refusal keeps its own banner and raises no suspended pop-up [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, {
        sendMessage: {
          error: { status: 403, data: { code: "PRO_ACCOUNT_NOT_ACTIVE" } },
        },
      })
      try {
        await send(session, "On my way")
        const shown = texts(session).join("\n")
        expect(shown).toContain(copy(env, "failed_to_send"))
        expect(shown).not.toContain(copy(env, "account_suspended_indefinite"))
        expect(shown).not.toContain(
          copy(env, "account_suspended_until").split("{{date}}")[0]
        )
      } finally {
        session.unmount()
      }
    }
  )
})
