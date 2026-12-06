import { afterEach, describe, expect, it, jest } from "@jest/globals"
import React from "react"
import { Provider } from "react-redux"
import TestRenderer, { act } from "react-test-renderer"
import { configureStore } from "@reduxjs/toolkit"

import type { ChatPreviewType } from "types/chat"

/*
 * The chat's block and report, as the screen drives them, through the real
 * api over a fake fetch that holds the block toggle until the test answers
 * it: what the confirm and the report card do while a toggle is out, and
 * when it fails.
 */

jest.mock("@react-native-firebase/messaging", () => ({
  __esModule: true,
  getMessaging: () => ({}),
  deleteToken: () => Promise.resolve(),
}))
jest.mock("config", () => ({ API_URL: "https://api.test" }))
jest.mock("store/auth/slice", () => ({
  logout: () => ({ type: "auth/logout" }),
  setTokens: (payload: unknown) => ({ type: "auth/setTokens", payload }),
}))

import { api } from "services/api"
import { useChatBlockReport } from "hooks/useChatBlockReport"

const CHAT = {
  chat: {
    id: 7,
    status: "active",
    proId: 3,
    customerId: 2,
    pro: { id: 3, businessName: "Omar Hassan" },
    blockedBy: null,
  },
  lastMessage: { id: 1, ownerType: "pro", createdAt: "2026-12-01T10:00:00Z" },
  hasHumanMessages: true,
  hasCustomerMessages: true,
  notReadMessages: 0,
} as unknown as ChatPreviewType

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

type Answer = () => Response

/** The server: the chats list, a report that goes, and toggles held. */
const serve = () => {
  const toggles: ((answer: Answer) => void)[] = []
  global.fetch = jest.fn(async (input: unknown) => {
    const request = input as Request
    if (request.method === "PATCH") {
      const answer = await new Promise<Answer>((resolve) => {
        toggles.push(resolve)
      })
      return answer()
    }
    if (request.method === "POST") return json(null)
    return json({ data: [CHAT] })
  }) as unknown as typeof fetch
  return {
    /** The oldest toggle still out, answered. */
    answer: async (answer: Answer) => {
      while (!toggles.length) await Promise.resolve()
      toggles.shift()!(answer)
    },
  }
}

const mount = async () => {
  const store = configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      auth: () => ({ token: "t", refreshToken: "r", isAuth: true }),
    },
    middleware: (getDefault) =>
      getDefault({ serializableCheck: false, immutableCheck: false }).concat(
        api.middleware
      ),
    enhancers: (getDefault) => getDefault({ autoBatch: false }),
  })
  await store.dispatch(api.endpoints.getChats.initiate())
  const errors: string[] = []
  const hook: { current: ReturnType<typeof useChatBlockReport> } = {
    current: undefined as unknown as ReturnType<typeof useChatBlockReport>,
  }
  const Harness = () => {
    hook.current = useChatBlockReport({
      chatPreview: CHAT,
      onError: (failure) => errors.push(failure),
    })
    return null
  }
  let renderer: TestRenderer.ReactTestRenderer | undefined
  await act(async () => {
    renderer = TestRenderer.create(
      <Provider store={store}>
        <Harness />
      </Provider>
    )
  })
  return {
    hook,
    errors,
    /**
     * Runs a step of the hook's and lets React settle around it. What the
     * step gave back comes boxed, so a request still out isn't awaited.
     */
    step: async <T,>(fn: () => T) => {
      const box: { result?: T } = {}
      await act(async () => {
        box.result = fn()
      })
      return box
    },
    unmount: async () => {
      await act(async () => {
        renderer?.unmount()
      })
    },
  }
}

describe("useChatBlockReport", () => {
  const realFetch = global.fetch
  afterEach(() => {
    global.fetch = realFetch
  })

  it("closes a confirm opened again while the toggle was out once that toggle fails, so it offers nothing that no longer holds", async () => {
    const server = serve()
    const { hook, errors, step } = await mount()

    await step(() => hook.current.openConfirm(true))
    const blocking = await step(() => hook.current.confirm())
    expect(hook.current.isConfirmVisible).toBe(false)
    // Unblock on the card, while the block is still out.
    await step(() => hook.current.openConfirm(false))
    expect(hook.current.isConfirmVisible).toBe(true)
    expect(hook.current.isConfirmBusy).toBe(true)

    await step(async () => {
      await server.answer(() => json({}, 500))
      await blocking.result
    })
    expect(hook.current.isConfirmVisible).toBe(false)
    expect(errors).toEqual(["failed"])
  })

  it("opens the report card idle while the confirm's block is still out, and busy only while its own requests are", async () => {
    const server = serve()
    const { hook, step } = await mount()

    await step(() => hook.current.openConfirm(true))
    const blocking = await step(() => hook.current.confirm())
    // Report from the menu, right after Block.
    await step(() => hook.current.openReport())
    expect(hook.current.isReportVisible).toBe(true)
    expect(hook.current.isSendingReport).toBe(false)
    await step(async () => {
      await server.answer(() => json({ id: 7, blockedBy: "customer" }))
      await blocking.result
    })

    // Its own Also block holds the card until it has answered.
    const reporting = await step(() =>
      hook.current.sendReport({
        reason: "scam",
        note: "",
        alsoBlock: true,
      } as Parameters<typeof hook.current.sendReport>[0])
    )
    expect(hook.current.isSendingReport).toBe(true)
    await step(async () => {
      await server.answer(() => json({ id: 7, blockedBy: "customer" }))
      await reporting.result
    })
    expect(hook.current.isSendingReport).toBe(false)
    expect(hook.current.isReportSentVisible).toBe(true)
  })
})
