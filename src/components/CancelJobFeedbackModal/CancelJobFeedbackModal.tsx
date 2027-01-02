import React from "react"
import { TextInput } from "react-native"
import { useTranslation } from "react-i18next"

import { MainModal } from "@tappler/shared/src/components"
import { DmView } from "@tappler/shared/src/components/UI"
import ModalButtons from "@tappler/shared/src/components/ModalButtons"
import CloseIcon from "@tappler/shared/src/assets/icons/close.svg"
import ReasonRow from "components/ReasonRow/ReasonRow"
import CancelFeedbackIcon from "assets/icons/cancel-feedback.svg"
import { Text, a, color } from "@tappler/shared/src/ds"
import styles from "./styles"

type CancelState = {
  cancelReasons: readonly string[]
  selectedReasons: string[]
  toggleReason: (reason: string) => void
  otherReasonText: string
  setOtherReasonText: (text: string) => void
  handleSubmitCancel: () => void
  isSubmitting: boolean
  hasOtherSelected: boolean
  canSubmit: boolean
}

interface Props {
  isVisible: boolean
  onClose: () => void
  /** The useCancelJob return value. The hook stays with the caller so each
   *  screen owns what happens after a successful cancel. */
  cancel: CancelState
}

/**
 * "Why are you cancelling?" — the last step before the request is actually
 * cancelled, and the only place the reasons are collected.
 *
 * Lifted out of JobDetailScreen so the chat can reach it too. It was ~80 lines
 * inline there, which is exactly the shape that grows a second, slightly
 * different copy the moment a second screen needs it — the same way the food
 * branch grew its own ••• menu before JobMenuSheet existed.
 */
const CancelJobFeedbackModal: React.FC<Props> = ({
  isVisible,
  onClose,
  cancel,
}) => {
  const { t } = useTranslation()
  // Nothing closes the card while the cancel is in flight, so it is still up
  // when the result lands (the confirm rule): the caller closes it then and
  // opens what follows, which the pop-up slot holds until it has gone.
  const close = cancel.isSubmitting ? undefined : onClose

  return (
    <MainModal
      bare
      isVisible={isVisible}
      onClose={onClose}
      preventBackdropPressable={cancel.isSubmitting}
      onBackButtonPress={close}
      /*
       * The reason field is MULTILINE, so its return key inserts a newline
       * rather than dismissing, and Submit sits directly beneath it — so
       * without this the keyboard covered the button with no way to get it
       * back, and the cancellation could not be completed.
       *
       * `avoidKeyboard` shifts the whole card up, which is the right tool for a
       * short CENTRED dialog: there is room above and nothing pinned to the
       * bottom edge to fight over.
       */
      avoidKeyboard
    >
      {/* Stretched across the pop-up's column, so the card is the standard
          pop-up width in both languages. */}
      <DmView>
        <DmView style={styles.box}>
          <DmView style={[styles.list, a.px_20, a.pt_24, a.pb_20]}>
            <DmView style={a.items_center}>
              <CancelFeedbackIcon width={60} height={60} />
            </DmView>

            <Text
              size={16}
              weight="semibold"
              leading="tight"
              align="center"
              style={a.mt_12}
            >
              {t("your_opinion_matters")}
            </Text>

            <Text size={13} weight="semibold" leading="loose" style={a.mt_12}>
              {t("what_is_reason_cancellation")}
            </Text>

            {cancel.cancelReasons.map((reason) => (
              <ReasonRow
                key={reason}
                title={t(reason)}
                isSelected={cancel.selectedReasons.includes(reason)}
                role="checkbox"
                onPress={() => cancel.toggleReason(reason)}
              />
            ))}

            {cancel.hasOtherSelected && (
              <TextInput
                value={cancel.otherReasonText}
                onChangeText={cancel.setOtherReasonText}
                placeholder={t("write_other_reason")}
                placeholderTextColor={color.text.placeholder}
                multiline
                style={[
                  a.mt_12,
                  a.border_1,
                  styles.input,
                  a.px_12,
                  a.py_10,
                  { textAlignVertical: "top" },
                ]}
              />
            )}

            <ModalButtons
              primary={{
                title: t("submit"),
                onPress: cancel.handleSubmitCancel,
                disable: !cancel.canSubmit,
                isLoading: cancel.isSubmitting,
              }}
            />
          </DmView>

          {/* Close X — outside modal card */}
          {/* `disabled`, not a missing onPress: DmView swaps between a
              touchable and a plain View on onPress, which would remount it. */}
          <DmView
            style={[a.absolute, styles.close]}
            onPress={onClose}
            disabled={cancel.isSubmitting}
            hitSlop={16}
            accessibilityRole="button"
            accessibilityLabel={t("close")}
          >
            <CloseIcon width={12} height={12} color={color.text.inverse} />
          </DmView>
        </DmView>
      </DmView>
    </MainModal>
  )
}

export default CancelJobFeedbackModal
