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
  // that fails blocks nobody. True as soon as the report has gone, before the
  // block, so the card knows to clear before it has finished hiding.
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
    setReportVisible(false)
    setReportSentVisible(true)
    if (alsoBlock) {
      setChatBlock({ chatId, isBlocked: true }).unwrap().catch(onError)
    }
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
    isReporting,
    openReport: () => setReportVisible(true),
    closeReport: () => setReportVisible(false),
    sendReport,
    isReportSentVisible,
    closeReportSent: () => setReportSentVisible(false),
  }
}
