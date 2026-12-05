import { describe, expect, it } from "@jest/globals"

import type { ChatPreviewType } from "types/chat"

import { isArchivedChatVisible, isChatVisible } from "../chatVisibility"

const preview = (
  status: "active" | "archived",
  overrides: Partial<ChatPreviewType> & { job?: unknown; proId?: number } = {}
): ChatPreviewType => {
  const { job, proId = 7, ...rest } = overrides
  return {
    chat: { id: 1, status, proId, customerId: 2, pro: { id: proId }, job },
    notReadMessages: 0,
    ...rest,
  } as unknown as ChatPreviewType
}

const jobWith = (selectionStatus: string) => ({
  id: 9,
  pros: [{ proId: 7, selectionStatus }],
})

const message = { id: 1, ownerType: "pro", createdAt: "2026-10-01T00:00:00Z" }

describe("the engagement gate, in the list and in the archive", () => {
  it("an archived cold pitch (job chat, no offer, no customer message) stays out of Archived, as it does of the list", () => {
    const cold = { job: jobWith("opportunity"), hasCustomerMessages: false }
    expect(isArchivedChatVisible(preview("archived", cold))).toBe(false)
    expect(isChatVisible(preview("active", cold))).toBe(false)
  })

  it("an archived job chat with an offer, or a customer message, is in Archived", () => {
    expect(
      isArchivedChatVisible(preview("archived", { job: jobWith("offer") }))
    ).toBe(true)
    expect(
      isArchivedChatVisible(
        preview("archived", {
          job: jobWith("customerRejected"),
          hasCustomerMessages: true,
        })
      )
    ).toBe(true)
  })

  it("a direct chat needs a message, archived or not", () => {
    expect(isArchivedChatVisible(preview("archived"))).toBe(false)
    expect(
      isArchivedChatVisible(
        preview("archived", { lastMessage: message as never })
      )
    ).toBe(true)
  })

  it("status splits the two lists: no chat is in both", () => {
    const engaged = { lastMessage: message as never }
    expect(isChatVisible(preview("archived", engaged))).toBe(false)
    expect(isArchivedChatVisible(preview("active", engaged))).toBe(false)
  })
})

describe("a blocked chat", () => {
  const blocked = (
    status: "active" | "archived",
    blockedBy: "customer" | "pro",
    overrides: Parameters<typeof preview>[1] = {}
  ) => {
    const item = preview(status, overrides)
    return { ...item, chat: { ...item.chat, blockedBy } }
  }
  const cold = { job: jobWith("opportunity"), hasCustomerMessages: false }
  // The chat the customer blocked from, Passed since: they had it open, so
  // nothing in it is unread.
  const blockedFrom = {
    job: jobWith("customerRejected"),
    hasHumanMessages: true,
    lastMessage: message as never,
  }

  it("the one the customer blocked from stays listed, archived or not, so its unblock bar is always reachable", () => {
    expect(isChatVisible(blocked("active", "customer", blockedFrom))).toBe(true)
    expect(
      isArchivedChatVisible(blocked("archived", "customer", blockedFrom))
    ).toBe(true)
    expect(isChatVisible(blocked("archived", "customer", blockedFrom))).toBe(
      false
    )
  })

  it("an empty direct chat the customer blocked from stays listed, archived or not, since nothing else leads back to its unblock bar", () => {
    // A pros-list card's Message opens a bare chat with no job and no message,
    // and its menu can block from there.
    expect(isChatVisible(blocked("active", "customer"))).toBe(true)
    expect(isArchivedChatVisible(blocked("archived", "customer"))).toBe(true)
  })

  it("the customer's block never surfaces the pair's unread pitch or empty job chat, nor adds them to the tab badge", () => {
    // A block is stored per customer and pro, so every chat of the pair
    // comes back with it.
    const withId = (id: number, item: ChatPreviewType) => ({
      ...item,
      chat: { ...item.chat, id },
    })
    const chats = [
      withId(1, blocked("active", "customer", { job: jobWith("offer") })),
      withId(
        2,
        blocked("active", "customer", {
          ...cold,
          lastMessage: message as never,
          notReadMessages: 2,
        })
      ),
      // An invite the pro never answered: empty, and its job's pro card
      // still leads to it.
      withId(
        3,
        blocked("active", "customer", {
          job: jobWith("lead"),
          hasCustomerMessages: false,
        })
      ),
    ]
    const visible = chats.filter(isChatVisible)
    expect(visible.map((item) => item.chat.id)).toEqual([1])
    // The tab badge's sum (HomeTabs), over the chats the list shows.
    expect(visible.reduce((sum, item) => sum + item.notReadMessages, 0)).toBe(0)
  })

  it("the customer's block never surfaces a job chat whose only line is a system one, archived or not", () => {
    // Opened from the job's pro card and left empty; the job's cancel later
    // drops a system line into it, which is never unread.
    const systemOnly = {
      job: jobWith("lead"),
      hasHumanMessages: false,
      hasCustomerMessages: false,
      lastMessage: {
        ...message,
        ownerType: "system",
        text: "job_cancelled_by_customer",
      } as never,
    }
    expect(isChatVisible(blocked("active", "customer", systemOnly))).toBe(false)
    expect(
      isArchivedChatVisible(blocked("archived", "customer", systemOnly))
    ).toBe(false)
  })

  it("the pro blocked is gated as any other, so a block alone never surfaces it", () => {
    expect(isChatVisible(blocked("active", "pro", cold))).toBe(false)
    expect(isChatVisible(blocked("active", "pro"))).toBe(false)
    expect(
      isChatVisible(blocked("active", "pro", { job: jobWith("offer") }))
    ).toBe(true)
  })
})
