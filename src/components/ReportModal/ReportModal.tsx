import React, { useRef, useState } from "react"
import { TextInput } from "react-native"
import { useTranslation } from "react-i18next"

import { MainModal } from "@tappler/shared/src/components"
import { DmChecbox, DmView } from "@tappler/shared/src/components/UI"
import { ChatReportReason } from "types/chat"
import CloseIcon from "@tappler/shared/src/assets/icons/close.svg"
import { Text, Button, a, color } from "@tappler/shared/src/ds"
import { HIT_SLOP_DEFAULT } from "@tappler/shared/src/styles/helpersStyles"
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
  /** Resolves true once the report has gone, false when it failed. */
  onSend: (report: ChatReport) => Promise<boolean>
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

  // Refs
  // Set once the report has gone. Only then does the card, which stays
  // mounted with the screen, clear as it hides: a failed send, the dim and
  // back keep the reason and the note for another try.
  const isSentRef = useRef(false)

  // Handlers
  const handleSend = async () => {
    if (!reason) return
    isSentRef.current = await onSend({
      reason,
      note: trimmedNote || undefined,
      alsoBlock: canAlsoBlock && isAlsoBlocking,
    })
  }

  const handleModalHide = () => {
    if (!isSentRef.current) return
    isSentRef.current = false
    setReason(null)
    setNote("")
    setAlsoBlocking(true)
  }

  return (
    <MainModal
      bare
      isVisible={isVisible}
      onClose={onClose}
      onModalHide={handleModalHide}
      preventBackdropPressable={isSending}
      onBackButtonPress={isSending ? undefined : onClose}
      // Full-width frame on purpose: the content's own a.mx_24 sets the card
      // width (window - 48), not MainModal's default min(window - 32, 400).
      modalStyle={[a.px_0, a.items_center]}
      // The note is multiline, so its return key can't dismiss the keyboard
      // that would cover Send.
      avoidKeyboard
    >
      {/* Stretched, unlike the cancel card's box: the report's content is
          short, and sized to it the card came out half the screen wide. */}
      <DmView style={a.w_full}>
        <DmView style={a.mx_24}>
          <DmView style={[styles.card, a.px_20, a.pt_24, a.pb_20]}>
            <DmView style={[a.flex_row, a.items_center]}>
              <Text size={16} weight="semibold" style={a.flex_1}>
                {t("report_name", { name })}
              </Text>
              <DmView
                onPress={onClose}
                disabled={isSending}
                hitSlop={HIT_SLOP_DEFAULT}
                accessibilityRole="button"
                accessibilityLabel={t("close")}
                style={a.ml_12}
              >
                <CloseIcon width={13} height={13} />
              </DmView>
            </DmView>

            {/* The app's single-choice row, as the question flow draws it.
                DmChecbox carries no role or checked state, so the row is
                the radio a screen reader hears and it only draws here. */}
            {(Object.keys(REASONS) as ChatReportReason[]).map((key) => (
              <DmView
                key={key}
                onPress={() => setReason(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: reason === key }}
                style={a.mt_12}
              >
                <DmChecbox
                  variant="circle"
                  isChecked={reason === key}
                  title={t(REASONS[key])}
                  textType={{ size: 13, leading: "normal", weight: "regular" }}
                  textStyle={a.flex_1}
                />
              </DmView>
            ))}

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t("report_note_placeholder")}
              placeholderTextColor={color.text.placeholder}
              maxLength={NOTE_MAX_LENGTH}
              multiline
              style={[a.mt_12, a.border_1, a.px_12, a.py_10, styles.note]}
            />

            {canAlsoBlock && (
              <DmView
                onPress={() => setAlsoBlocking(!isAlsoBlocking)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isAlsoBlocking }}
                style={a.mt_12}
              >
                <DmChecbox
                  variant="square"
                  isChecked={isAlsoBlocking}
                  title={t("also_block_name", { name })}
                  textType={{ size: 13, leading: "normal" }}
                />
              </DmView>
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
