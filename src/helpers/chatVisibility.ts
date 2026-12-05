import { ChatPreviewType } from "types/chat"

/**
 * The single source of truth for which chats the customer can see.
 *
 * ENGAGEMENT-GATED (Upwork model, not Thumbtack): an opportunity pro's cold
 * pitch must NOT surface a thread — at scale that's 50 auto-born chats per
 * job colonizing the inbox. Offers are compared on the job's Other Pros tab;
 * a thread earns its place in Messages only once the customer acts.
 *
 * Rule:
 *  - job chats: visible iff the pro is in "offer" status OR the customer has
 *    actually said something (`hasCustomerMessages`, computed server-side).
 *      · Opportunity pros reach "offer" ONLY via customer action — Select on
 *        their card, or messaging them (the backend auto-upgrades
 *        opportunity → offer on the customer's first message).
 *      · Lead pros (explicitly invited at job creation) reach "offer" by
 *        responding — the customer picked them and awaits exactly that.
 *      · An un-actioned or Passed pitch (opportunity / customerRejected with
 *        no customer messages) therefore never surfaces.
 *      · A real conversation stays visible even after a later Pass
 *        (hasCustomerMessages) — history is never silently deleted.
 *  - direct chats (no job): something was actually said (WhatsApp-style),
 *    otherwise empty threads appear the moment a composer is opened.
 *  - except, checked first: a chat the customer blocked from, with nothing
 *    unread, is visible when someone wrote in it (`hasHumanMessages`) or it
 *    is a direct chat, because its bar is the only way to unblock. A block
 *    covers every chat of the pair, so an unread pitch or an untouched job
 *    chat stays gated. One the pro blocked follows the rules above:
 *    surfacing it would tell the customer about the block.
 *
 * Both the Messages list AND the tab unread badge MUST use this predicate.
 * They diverged once — the badge counted a pro message sitting in a hidden
 * chat the customer could never open, so a permanent "1" badge — and sharing
 * the function makes `badge ⊆ list` structural.
 */
/**
 * The engagement half of the rule: has this chat earned a place in the
 * customer's inbox (a direct chat has a message; a job chat has an offer or a
 * customer message; or the customer blocked from it, per the exception
 * above)? Status is not part of it, so the active list and the archive apply
 * the SAME gate: a cold pitch the customer never saw must not surface in
 * Archived either.
 */
const isChatEngaged = (item: ChatPreviewType): boolean => {
  // The block exception: a direct chat may be empty here because a pros-list
  // Message opens one that nothing else leads back to.
  if (
    item.chat.blockedBy === "customer" &&
    !item.notReadMessages &&
    (!!item.hasHumanMessages || !item.chat.job)
  ) {
    return true
  }
  if (!item.chat.job) return !!item.lastMessage

  const chatPro = item.chat.job.pros?.find((p) => p.proId === item.chat.proId)
  return chatPro?.selectionStatus === "offer" || !!item.hasCustomerMessages
}

export const isChatVisible = (item: ChatPreviewType): boolean =>
  item.chat.status === "active" && isChatEngaged(item)

/**
 * The Archived screen's rows AND the Archived row's count on the Messages
 * tab: archived chats that pass the same engagement gate as the main list.
 * Note status is one column per chat: the customer archiving it, a pro
 * archiving it, or a pro being suspended all land it here.
 */
export const isArchivedChatVisible = (item: ChatPreviewType): boolean =>
  item.chat.status === "archived" && isChatEngaged(item)
