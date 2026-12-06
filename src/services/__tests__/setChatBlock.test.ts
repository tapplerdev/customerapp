import { afterEach, describe, expect, it, jest } from "@jest/globals"
import { configureStore } from "@reduxjs/toolkit"

import { isChatVisible } from "helpers/chatVisibility"
import type { ChatMessageType, ChatPreviewType } from "types/chat"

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
import { applyIncomingMessage } from "services/chatCache"

const PITCH = { id: 5, ownerType: "pro", createdAt: "2026-12-01T10:00:00Z" }

/** A job chat the pro pitched in and the customer never answered: hidden. */
const pitched = (
  id: number,
  blockedBy: "customer" | "pro" | null,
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
 * test answers it. Once told to, it holds the lists too, each until the test
 * answers it with the list as it stands then.
 */
const serve = (
  lists: { blockedBy: "customer" | null },
  chats = () => [pitched(1, lists.blockedBy), pitched(2, lists.blockedBy, 3)]
) => {
  let answerToggle: ((answer: Answer) => void) | null = null
  let isHoldingLists = false
  const heldLists: ((answer: Answer) => void)[] = []
  global.fetch = jest.fn(async (input: unknown) => {
    const request = input as Request
    if (request.method === "PATCH") {
      const answer = await new Promise<Answer>((resolve) => {
        answerToggle = resolve
      })
      return answer()
    }
    if (isHoldingLists) {
      const answer = await new Promise<Answer>((resolve) => {
        heldLists.push(resolve)
      })
      return answer()
    }
    return json({ data: chats() })
  }) as unknown as typeof fetch
  return {
    answer: async (answer: Answer) => {
      while (!answerToggle) await Promise.resolve()
      const answerHeld = answerToggle
      answerToggle = null
      answerHeld(answer)
    },
    holdLists: () => {
      isHoldingLists = true
    },
    /** The oldest held list, answered as the server stands now. */
    answerList: async () => {
      while (!heldLists.length) await Promise.resolve()
      heldLists.shift()!(() => json({ data: chats() }))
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

  it("puts back only the chat it wrote when a message has moved the list while the toggle was out", async () => {
    const server = serve({ blockedBy: null }, () => [
      pitched(10, null),
      pitched(11, "pro"),
      pitched(12, null),
      pitched(13, null),
    ])
    const { store, preview } = await storeWithChats()

    const toggle = store.dispatch(
      api.endpoints.setChatBlock.initiate({
        chatId: 12,
        isBlocked: true,
        optimistic: true,
      })
    )
    // The pro writes in another chat, which goes to the top of the list.
    applyIncomingMessage(store.dispatch, store.getState, {
      id: 501,
      chatId: 13,
      ownerType: "pro",
      text: "Still free on Sunday?",
      createdAt: "2026-12-01T11:00:00Z",
    } as unknown as ChatMessageType)
    expect(
      api.endpoints.getChats
        .select()(store.getState())
        .data?.data?.map((item) => item.chat.id)
    ).toEqual([13, 10, 11, 12])

    // The failure's refetch is held, as on a connection that hangs.
    server.holdLists()
    await server.answer(() => json({}, 500))
    await toggle
    expect(preview(12)?.chat.blockedBy).toBeNull()
    expect(preview(11)?.chat.blockedBy).toBe("pro")
    expect(preview(10)?.chat.blockedBy).toBeNull()
    expect(preview(13)?.chat.blockedBy).toBeNull()
    await server.answerList()
  })

  it.each([
    ["while the toggle is still out", false],
    ["after the toggle has gone through", true],
  ])(
    "keeps the write when a list asked for before the tap lands %s",
    async (_, isToggleDone) => {
      const lists: { blockedBy: "customer" | null } = { blockedBy: null }
      const server = serve(lists, () => [pitched(21, lists.blockedBy)])
      const { store, preview, settle } = await storeWithChats()

      // A refetch out at the tap (a foreground, a reconnect, a send).
      server.holdLists()
      store.dispatch(
        api.endpoints.getChats.initiate(undefined, {
          forceRefetch: true,
          subscribe: false,
        })
      )
      const toggle = store.dispatch(
        api.endpoints.setChatBlock.initiate({
          chatId: 21,
          isBlocked: true,
          optimistic: true,
        })
      )
      expect(preview(21)?.chat.blockedBy).toBe("customer")
      if (isToggleDone) {
        await server.answer(() => json({ id: 21, blockedBy: "customer" }))
        await toggle
      }

      // It answers with the chat as it stood when it was asked for.
      await server.answerList()
      await settle()
      expect(preview(21)?.chat.blockedBy).toBe("customer")

      lists.blockedBy = "customer"
      if (!isToggleDone) {
        await server.answer(() => json({ id: 21, blockedBy: "customer" }))
        await toggle
      }
      // The toggle's own refetch, which RTK held behind the one that was out.
      await server.answerList()
      await settle()
      expect(preview(21)?.chat.blockedBy).toBe("customer")
    }
  )

  it.each([
    ["goes through", () => json({ id: 31, blockedBy: "customer" }), "customer"],
    ["fails", () => json({}, 500), null],
  ])(
    "lists a bare chat the list didn't hold yet, blocked, last, and keeps it there when the toggle %s",
    async (_, answer, settled) => {
      const server = serve({ blockedBy: null })
      const { store, preview } = await storeWithChats()
      // A pro's Message opens a chat with nothing in it, and no job.
      const bare = {
        chat: { id: 31, status: "active", proId: 8, customerId: 2 },
        notReadMessages: 0,
      } as unknown as ChatPreviewType

      const toggle = store.dispatch(
        api.endpoints.setChatBlock.initiate({
          chatId: 31,
          isBlocked: true,
          optimistic: true,
          preview: bare,
        })
      )
      const ids = () =>
        api.endpoints.getChats
          .select()(store.getState())
          .data?.data?.map((item) => item.chat.id)
      expect(ids()).toEqual([1, 2, 31])
      expect(preview(31)?.chat.blockedBy).toBe("customer")
      // Its card is the only way back, so the Messages list draws it.
      expect(isChatVisible(preview(31)!)).toBe(true)

      server.holdLists()
      await server.answer(answer)
      await toggle
      expect(ids()).toEqual([1, 2, 31])
      expect(preview(31)?.chat.blockedBy).toBe(settled)
      await server.answerList()
    }
  )

  it("shows the report's Also block sent just after the confirm's unblock went through", async () => {
    const lists: { blockedBy: "customer" | null } = { blockedBy: "customer" }
    const server = serve(lists, () => [pitched(41, lists.blockedBy)])
    const { store, preview } = await storeWithChats()
    server.holdLists()
    // settle() waits only on lists asked for with initiate(), not on the
    // refetch a toggle's invalidation starts: wait on the list itself.
    const landed = async () => {
      while (
        api.endpoints.getChats.select()(store.getState()).status === "pending"
      ) {
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }

    const unblock = store.dispatch(
      api.endpoints.setChatBlock.initiate({
        chatId: 41,
        isBlocked: false,
        optimistic: true,
      })
    )
    lists.blockedBy = null
    await server.answer(() => json({ id: 41, blockedBy: null }))
    await unblock
    await server.answerList()
    await landed()
    expect(preview(41)?.chat.blockedBy).toBeNull()

    // Report, with Also block, within the unblock's guard window.
    const alsoBlock = store.dispatch(
      api.endpoints.setChatBlock.initiate({ chatId: 41, isBlocked: true })
    )
    lists.blockedBy = "customer"
    await server.answer(() => json({ id: 41, blockedBy: "customer" }))
    await alsoBlock
    await server.answerList()
    await landed()
    expect(preview(41)?.chat.blockedBy).toBe("customer")
  })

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
