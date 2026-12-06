import { useState } from "react"

import type { ChatReport } from "components/ReportModal"
import { useReportChatMutation, useSetChatBlockMutation } from "services/api"
import type { ChatPreviewType } from "types/chat"
import { isUnreachable } from "utils/authErrors"

/** Why a request failed, as the error card tells it. */
export type ChatBlockFailure = "unreachable" | "failed"

/**
 * Block, unblock and report the pro from the chat's ••• menu: the confirm,
 * the report card and its thanks, and the two requests behind them. The
 * error card stays with the screen, which shares it with the cancel flow.
 */
export const useChatBlockReport = (params: {
  /** The open chat as the screen draws it. */
  chatPreview: ChatPreviewType
  onError: (failure: ChatBlockFailure) => void
}) => {
  const { chatPreview, onError } = params
  const chatId = chatPreview.chat.id

  // Whether the confirm blocks is kept apart from its visibility, so the card
  // reads the same while it fades out after blockedBy has flipped under it.
  const [isConfirmVisible, setConfirmVisible] = useState(false)
  const [isBlocking, setIsBlocking] = useState(true)
  const [isReportVisible, setReportVisible] = useState(false)
  const [isReportSentVisible, setReportSentVisible] = useState(false)
  const [isBlockFailedVisible, setBlockFailedVisible] = useState(false)

  const [setChatBlock, { isLoading: isSettingBlock }] =
    useSetChatBlockMutation()
  // The report's Also block on its own, so the report card is busy only with
  // its own requests: the confirm closes before its toggle is out, and the
  // menu's Report can be opened while it is.
  const [setAlsoBlock, { isLoading: isAlsoBlocking }] =
    useSetChatBlockMutation()
  const [reportChat, { isLoading: isReporting }] = useReportChatMutation()

  const openConfirm = (blocking: boolean) => {
    setIsBlocking(blocking)
    setConfirmVisible(true)
  }

  // The confirm closes at once and the chat swaps with it: the toggle writes
  // the new blockedBy before it is sent, and takes it back if it fails,
  // ahead of the error card. One toggle at a time. A confirm opened again
  // while it was out goes with a failure: the chat is back as it was, so
  // what that confirm offered no longer holds.
  const confirm = async () => {
    if (isSettingBlock) return
    setConfirmVisible(false)
    try {
      await setChatBlock({
        chatId,
        isBlocked: isBlocking,
        optimistic: true,
        preview: chatPreview,
      }).unwrap()
    } catch (error) {
      setConfirmVisible(false)
      onError(isUnreachable(error) ? "unreachable" : "failed")
    }
  }

  // The report goes first, and the block only once it has landed: a report
  // that fails blocks nobody. The card stays up with its dots until the block
  // has answered too, so one card says how both went. True once the report
  // has gone, so the card clears for the next one.
  const sendReport = async ({
    reason,
    note,
    alsoBlock,
  }: ChatReport): Promise<boolean> => {
    try {
      await reportChat({ chatId, reason, note }).unwrap()
    } catch {
      setReportVisible(false)
      onError("failed")
      return false
    }
    let hasBlockFailed = false
    if (alsoBlock) {
      try {
        await setAlsoBlock({ chatId, isBlocked: true }).unwrap()
      } catch {
        hasBlockFailed = true
      }
    }
    setReportVisible(false)
    if (hasBlockFailed) setBlockFailedVisible(true)
    else setReportSentVisible(true)
    return true
  }

  return {
    isConfirmVisible,
    isBlocking,
    // Dots only on a confirm opened again while a toggle is still out: the
    // one that sent it fades out as it was.
    isConfirmBusy: isConfirmVisible && isSettingBlock,
    openConfirm,
    closeConfirm: () => setConfirmVisible(false),
    confirm,
    isReportVisible,
    isSendingReport: isReporting || isAlsoBlocking,
    openReport: () => setReportVisible(true),
    closeReport: () => setReportVisible(false),
    sendReport,
    isReportSentVisible,
    closeReportSent: () => setReportSentVisible(false),
    isBlockFailedVisible,
    closeBlockFailed: () => setBlockFailedVisible(false),
  }
}
