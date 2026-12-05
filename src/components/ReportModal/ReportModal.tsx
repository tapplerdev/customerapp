import React, { useState } from "react"
import { TextInput } from "react-native"
import { useTranslation } from "react-i18next"

import { MainModal } from "@tappler/shared/src/components"
import { DmChecbox, DmView } from "@tappler/shared/src/components/UI"
import { ChatReportReason } from "types/chat"
import CloseIcon from "assets/icons/close.svg"
import { Text, Button, a, color } from "@tappler/shared/src/ds"
// The cancel reasons card's frame, rows and field, so the two cards match.
import cardStyles from "components/CancelJobFeedbackModal/styles"
import styles from "./styles"

// The reasons in the order they are listed, each with its line.
const REASONS: Record<ChatReportReason, string> = {
  harassment: "report_reason_harassment",
  offPlatform: "report_reason_off_platform",
  scam: "report_reason_scam",
  noShow: "report_reason_no_show",
  inappropriate: "report_reason_inappropriate",
  other: "report_reason_other",
}
const NOTE_MAX_LENGTH = 500

export type ChatReport = {
  reason: ChatReportReason
  note?: string
  alsoBlock: boolean
}

interface Props {
  isVisible: boolean
  onClose: () => void
  /** The pro's name, for the title and the block row. */
  name: string
  /** False once there is a block, whoever placed it: blocking changes nothing then. */
  canAlsoBlock: boolean
  isSending: boolean
  onSend: (report: ChatReport) => void
}

/** The customer's report of a pro, from the chat's ••• menu. */
const ReportModal: React.FC<Props> = ({
  isVisible,
  onClose,
  name,
  canAlsoBlock,
  isSending,
  onSend,
}) => {
  // State
  const [reason, setReason] = useState<ChatReportReason | null>(null)
  const [note, setNote] = useState("")
  const [isAlsoBlocking, setAlsoBlocking] = useState(true)

  // Variables
  const { t } = useTranslation()
  const trimmedNote = note.trim()
  // Other needs a note; a blank one is none, as the server reads it.
  const canSend = !!reason && (reason !== "other" || !!trimmedNote)

  // Methods
  // The card stays mounted with the screen, so the next report starts afresh
  // once this one has gone.
  const reset = () => {
    setReason(null)
    setNote("")
    setAlsoBlocking(true)
  }

  // Handlers
  const handleSend = () => {
    if (!reason) return
    onSend({
      reason,
      note: trimmedNote || undefined,
      alsoBlock: canAlsoBlock && isAlsoBlocking,
    })
  }

  return (
    <MainModal
      bare
      isVisible={isVisible}
      onClose={onClose}
      onModalHide={reset}
      preventBackdropPressable={isSending}
      onBackButtonPress={isSending ? undefined : onClose}
      modalStyle={[a.px_0, a.items_center]}
      // The note is multiline, so its return key can't dismiss the keyboard
      // that would cover Send.
      avoidKeyboard
    >
      {/* Stretched, unlike the cancel card's box: the report's content is
          short, and sized to it the card came out half the screen wide. */}
      <DmView style={a.w_full}>
        <DmView style={[a.mx_24, cardStyles.box]}>
          <DmView style={[cardStyles.list, a.px_20, a.pt_24, a.pb_20]}>
            <DmView style={[a.flex_row, a.items_center]}>
              <Text size={16} weight="bold" style={a.flex_1}>
                {t("report_name", { name })}
              </Text>
              <DmView onPress={onClose} disabled={isSending} style={a.ml_12}>
                <CloseIcon width={13} height={13} />
              </DmView>
            </DmView>

            {(Object.keys(REASONS) as ChatReportReason[]).map((key) => (
              <DmView
                key={key}
                style={[a.flex_row, a.items_center, a.mt_12]}
                onPress={() => setReason(key)}
              >
                <DmView
                  style={[
                    cardStyles.box2,
                    a.border_1,
                    a.items_center,
                    a.justify_center,
                    reason === key
                      ? cardStyles.boxReason
                      : cardStyles.boxNotReason,
                  ]}
                >
                  {reason === key && <DmView style={cardStyles.box3} />}
                </DmView>
                <Text size={13} style={[a.ml_10, a.flex_1]}>
                  {t(REASONS[key])}
                </Text>
              </DmView>
            ))}

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t("report_note_placeholder")}
              placeholderTextColor={color.text.placeholder}
              maxLength={NOTE_MAX_LENGTH}
              multiline
              style={[
                a.mt_12,
                a.border_1,
                cardStyles.input,
                a.px_12,
                a.py_10,
                styles.note,
              ]}
            />

            {canAlsoBlock && (
              <DmChecbox
                variant="square"
                isChecked={isAlsoBlocking}
                onPress={() => setAlsoBlocking(!isAlsoBlocking)}
                title={t("also_block_name", { name })}
                textType={{ size: 13, leading: "normal" }}
                style={a.mt_12}
              />
            )}

            <DmView style={a.mt_16}>
              <Button
                title={t("send_report")}
                onPress={handleSend}
                disabled={!canSend}
                isLoading={isSending}
                size="sm"
                label="sm"
                labelWeight="semibold"
              />
            </DmView>
          </DmView>
        </DmView>
      </DmView>
    </MainModal>
  )
}

export default ReportModal
