// Recently-read chat registry — the "in-flight-read wins" guard.
//
// When the pro reads a chat we zero its unread count locally and PATCH the
// server in the background. Any refetch of GET /chats that was already in
// flight (reconnect reconciliation, focus refetch, poll) can land AFTER the
// local zero but carry the PRE-read server state, silently resurrecting the
// unread pill. getChats' transformResponse consults this registry and keeps
// such chats at zero.

import { createPendingRegistry } from "services/pendingRegistry"

const reads = createPendingRegistry<true>()

export const chatReadRegistry = {
  /** Mark-as-read fired — guard until commit()/remove(). */
  add(chatId: number): void {
    reads.add(chatId, true)
  },

  /**
   * PATCH succeeded — start the post-commit expiry window, even when a
   * failed mark-as-read of the same chat removed the guard meanwhile.
   */
  commit(chatId: number): void {
    reads.add(chatId, true)
    reads.commit(chatId)
  },

  /** PATCH failed — server truth is restored by refetch, drop the guard. */
  remove: reads.remove,

  has(chatId: number): boolean {
    return reads.get(chatId) !== undefined
  },
}
