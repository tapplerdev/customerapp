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

import { createPendingRegistry } from "services/pendingRegistry"

const toggles = createPendingRegistry<boolean>()

export const chatBlockRegistry = {
  add: toggles.add,
  commit: toggles.commit,
  remove: toggles.remove,

  /** True for a guarded block, false for a guarded unblock, else undefined. */
  isBlocked: toggles.get,
}
