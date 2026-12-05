import { useState } from "react"

import type { ChatReport } from "components/ReportModal"
import { useReportChatMutation, useSetChatBlockMutation } from "services/api"

/**
 * Block, unblock and report the pro from the chat's ••• menu: the confirm,
 * the report card and its thanks, and the two requests behind them. The
 * error card stays with the screen, which shares it with the cancel flow.
 */
export const useChatBlockReport = (params: {
  chatId: number
  onError: () => void
}) => {
  const { chatId, onError } = params

  // Whether the confirm blocks is kept apart from its visibility, so the card
  // reads the same while it fades out after blockedBy has flipped under it.
  const [isConfirmVisible, setConfirmVisible] = useState(false)
  const [isBlocking, setIsBlocking] = useState(true)
  const [isReportVisible, setReportVisible] = useState(false)
  const [isReportSentVisible, setReportSentVisible] = useState(false)
  const [isBlockFailedVisible, setBlockFailedVisible] = useState(false)

  const [setChatBlock, { isLoading: isSettingBlock }] =
    useSetChatBlockMutation()
  const [reportChat, { isLoading: isReporting }] = useReportChatMutation()

  const openConfirm = (blocking: boolean) => {
    setIsBlocking(blocking)
    setConfirmVisible(true)
  }

  // The confirm stays up with its dots while the toggle is out. The answer
  // has no job or pro in it, so the Chats refetch the toggle invalidates is
  // what brings the new blockedBy.
  const confirm = async () => {
    try {
      await setChatBlock({ chatId, isBlocked: isBlocking }).unwrap()
    } catch {
      onError()
    } finally {
      setConfirmVisible(false)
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
      onError()
      return false
    }
    let hasBlockFailed = false
    if (alsoBlock) {
      try {
        await setChatBlock({ chatId, isBlocked: true }).unwrap()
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
    isSettingBlock,
    openConfirm,
    closeConfirm: () => setConfirmVisible(false),
    confirm,
    isReportVisible,
    isSendingReport: isReporting || isSettingBlock,
    openReport: () => setReportVisible(true),
    closeReport: () => setReportVisible(false),
    sendReport,
    isReportSentVisible,
    closeReportSent: () => setReportSentVisible(false),
    isBlockFailedVisible,
    closeBlockFailed: () => setBlockFailedVisible(false),
  }
}
