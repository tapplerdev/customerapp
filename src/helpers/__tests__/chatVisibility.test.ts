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

  it("the customer blocked stays listed, so its unblock bar is always reachable, archived or not", () => {
    expect(isChatVisible(blocked("active", "customer", cold))).toBe(true)
    expect(isChatVisible(blocked("active", "customer"))).toBe(true)
    expect(isArchivedChatVisible(blocked("archived", "customer", cold))).toBe(
      true
    )
    expect(isChatVisible(blocked("archived", "customer", cold))).toBe(false)
  })

  it("the pro blocked is gated as any other, so a block alone never surfaces it", () => {
    expect(isChatVisible(blocked("active", "pro", cold))).toBe(false)
    expect(isChatVisible(blocked("active", "pro"))).toBe(false)
    expect(
      isChatVisible(blocked("active", "pro", { job: jobWith("offer") }))
    ).toBe(true)
  })
})
