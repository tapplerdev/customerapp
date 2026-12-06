// Block toggles the confirm has written ahead: the "in-flight toggle wins"
// guard, chatReadRegistry's twin for blockedBy.
//
// The confirm's block or unblock writes the new blockedBy into the cached
// chats before the PATCH goes out. A GET /chats already in flight at the tap
// (a foreground or reconnect refetch, the Messages tab's focus refetch, a
// send's invalidation) still carries the chat as it was, and landing after
// the write it put the composer back under a block on its way. RTK holds back
// a refetch that starts after the tap, not one already out, and while one is
// out it skips the toggle's own refetch, so the stale answer can land after
// the toggle has gone through too. getChats' transformResponse consults this
// registry and keeps such chats as the toggle left them.
//
// Standalone module (no imports), like chatReadRegistry. Entries expire: once
// the PATCH has committed, a list asked for after it agrees anyway, and on
// failure the caller removes the entry.

const TTL_MS = 20_000

// committedAt null = PENDING (the PATCH is out: never expires). A timestamp =
// COMMITTED: expires TTL_MS after the server took it, covering lists that
// were asked for before.
type Toggle = { isBlocked: boolean; committedAt: number | null }
const toggles = new Map<number, Toggle>()

export const chatBlockRegistry = {
  /** The confirm's toggle is out: guard until commit()/remove(). */
  add(chatId: number, isBlocked: boolean): void {
    toggles.set(chatId, { isBlocked, committedAt: null })
  },

  /** The PATCH went through: start the expiry window. */
  commit(chatId: number): void {
    const toggle = toggles.get(chatId)
    if (toggle) toggle.committedAt = Date.now()
  },

  /** The PATCH failed: the refetch restores the server's word, drop the guard. */
  remove(chatId: number): void {
    toggles.delete(chatId)
  },

  /** True for a guarded block, false for a guarded unblock, else undefined. */
  isBlocked(chatId: number): boolean | undefined {
    const toggle = toggles.get(chatId)
    if (!toggle) return undefined
    if (
      toggle.committedAt !== null &&
      Date.now() - toggle.committedAt > TTL_MS
    ) {
      toggles.delete(chatId)
      return undefined
    }
    return toggle.isBlocked
  },
}
