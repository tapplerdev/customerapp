import { afterEach, describe, expect, it, jest } from "@jest/globals"
import { configureStore } from "@reduxjs/toolkit"

import { isChatVisible } from "helpers/chatVisibility"
import type { ChatPreviewType } from "types/chat"

/*
 * The block toggle's write before the server answers, through the real api
 * over a fake fetch: the confirm's block or unblock shows in every cached
 * list at once and is put back when the request fails, and the Messages list
 * draws the chat during the wait as it will once the server answers. The
 * report's Also block writes nothing ahead of its answer.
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

const PITCH = { id: 5, ownerType: "pro", createdAt: "2026-12-01T10:00:00Z" }

/** A job chat the pro pitched in and the customer never answered: hidden. */
const pitched = (
  id: number,
  blockedBy: "customer" | null,
  notReadMessages = 0
): ChatPreviewType =>
  ({
    chat: {
      id,
      status: "active",
      proId: 7,
      customerId: 2,
      pro: { id: 7 },
      job: { id: 9, pros: [{ proId: 7, selectionStatus: "opportunity" }] },
      blockedBy,
    },
    lastMessage: PITCH,
    hasHumanMessages: true,
    hasCustomerMessages: false,
    notReadMessages,
  }) as unknown as ChatPreviewType

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

type Answer = () => Response

/**
 * The server: the chats list as it stands, and the toggle held until the
 * test answers it.
 */
const serve = (lists: { blockedBy: "customer" | null }) => {
  let answerToggle: ((answer: Answer) => void) | null = null
  global.fetch = jest.fn(async (input: unknown) => {
    const request = input as Request
    if (request.method === "PATCH") {
      const answer = await new Promise<Answer>((resolve) => {
        answerToggle = resolve
      })
      return answer()
    }
    return json({
      data: [pitched(1, lists.blockedBy), pitched(2, lists.blockedBy, 3)],
    })
  }) as unknown as typeof fetch
  return {
    answer: async (answer: Answer) => {
      while (!answerToggle) await Promise.resolve()
      answerToggle(answer)
    },
  }
}

const storeWithChats = async () => {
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
  const preview = (id: number) =>
    api.endpoints.getChats
      .select()(store.getState())
      .data?.data?.find((item) => item.chat.id === id)
  const settle = () =>
    Promise.all(store.dispatch(api.util.getRunningQueriesThunk()))
  return { store, preview, settle }
}

describe("setChatBlock from the confirm", () => {
  const realFetch = global.fetch
  afterEach(() => {
    global.fetch = realFetch
  })

  it("writes the customer's block before the server answers, and the Messages list draws the chat as the server's answer will", async () => {
    const lists: { blockedBy: "customer" | null } = { blockedBy: null }
    const server = serve(lists)
    const { store, preview, settle } = await storeWithChats()
    expect(isChatVisible(preview(1)!)).toBe(false)

    const toggle = store.dispatch(
      api.endpoints.setChatBlock.initiate({
        chatId: 1,
        isBlocked: true,
        optimistic: true,
      })
    )
    expect(preview(1)?.chat.blockedBy).toBe("customer")
    expect(preview(2)?.chat.blockedBy).toBeNull()
    const visibleWhileOut = isChatVisible(preview(1)!)

    lists.blockedBy = "customer"
    await server.answer(() => json({ id: 1, blockedBy: "customer" }))
    await toggle
    await settle()
    expect(preview(1)?.chat.blockedBy).toBe("customer")
    expect(visibleWhileOut).toBe(isChatVisible(preview(1)!))
    // The block covers the pair: the refetch brings the other chat's too,
    // and its unread pitch stays out of the list and the badge.
    expect(isChatVisible(preview(2)!)).toBe(false)
  })

  it("never lists an unread pitch while its block is out", async () => {
    const server = serve({ blockedBy: null })
    const { store, preview } = await storeWithChats()

    const toggle = store.dispatch(
      api.endpoints.setChatBlock.initiate({
        chatId: 2,
        isBlocked: true,
        optimistic: true,
      })
    )
    expect(preview(2)?.chat.blockedBy).toBe("customer")
    expect(isChatVisible(preview(2)!)).toBe(false)
    await server.answer(() => json({}, 500))
    await toggle
  })

  it.each([
    ["refused", () => json({ message: "Internal server error" }, 500)],
    [
      "never answered",
      () => {
        throw new TypeError("Network request failed")
      },
    ],
  ])(
    "puts the chat back as it was when the toggle is %s",
    async (_, answer) => {
      const server = serve({ blockedBy: "customer" })
      const { store, preview } = await storeWithChats()
      const visibleBefore = isChatVisible(preview(1)!)

      const toggle = store.dispatch(
        api.endpoints.setChatBlock.initiate({
          chatId: 1,
          isBlocked: false,
          optimistic: true,
        })
      )
      expect(preview(1)?.chat.blockedBy).toBeNull()

      await server.answer(answer)
      const result = await toggle
      expect("error" in result).toBe(true)
      expect(preview(1)?.chat.blockedBy).toBe("customer")
      expect(isChatVisible(preview(1)!)).toBe(visibleBefore)
    }
  )

  it("writes nothing ahead of the answer for the report's Also block", async () => {
    const server = serve({ blockedBy: null })
    const { store, preview } = await storeWithChats()

    const toggle = store.dispatch(
      api.endpoints.setChatBlock.initiate({ chatId: 1, isBlocked: true })
    )
    await Promise.resolve()
    expect(preview(1)?.chat.blockedBy).toBeNull()
    await server.answer(() => json({}, 500))
    await toggle
  })
})
