// A write made ahead of its request, by chat id: the guard behind
// chatReadRegistry and chatBlockRegistry, which getChats' transformResponse
// consults so a list already on its way can't undo the write.
//
// No imports, so api.ts and chatCache.ts can use the registries without an
// import cycle. Each registry module makes its own instance. Entries expire:
// once the request has committed, a list asked for after it agrees anyway,
// and on failure the caller removes the entry.

const TTL_MS = 20_000

export const createPendingRegistry = <T>() => {
  // committedAt null = PENDING (the request is out: never expires, however
  // slow it is). A timestamp = COMMITTED: expires TTL_MS after the server
  // took it, covering lists that were asked for before.
  const entries = new Map<number, { value: T; committedAt: number | null }>()

  return {
    /** The request is out: guard until commit()/remove(). */
    add(chatId: number, value: T): void {
      entries.set(chatId, { value, committedAt: null })
    },

    /** The request went through: start the expiry window. */
    commit(chatId: number): void {
      const entry = entries.get(chatId)
      if (entry) entry.committedAt = Date.now()
    },

    /** The request failed: the refetch restores the server's word. */
    remove(chatId: number): void {
      entries.delete(chatId)
    },

    /** The guarded value, or undefined when there is no guard. */
    get(chatId: number): T | undefined {
      const entry = entries.get(chatId)
      if (!entry) return undefined
      if (
        entry.committedAt !== null &&
        Date.now() - entry.committedAt > TTL_MS
      ) {
        entries.delete(chatId)
        return undefined
      }
      return entry.value
    },
  }
}
