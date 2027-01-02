import React, { useState } from "react"
import { DmInput, DmView } from "@tappler/shared/src/components/UI"
import { MainModal } from "@tappler/shared/src/components"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import DeleteIcon from "assets/icons/Delete.svg"
import { RootStackScreenProps } from "navigation/types"
import { AppKeyboardAwareScrollView } from "components/scroll"
import { Text, Button, a, color } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import styles from "./styles"

type Props = RootStackScreenProps<"DeleteAccountScreen">

const DeleteAccountScreen: React.FC<Props> = () => {
  const { t } = useTranslation()
  const bottom = useBottomSpace()

  const [reason, setReason] = useState("")
  const [isModalVisible, setModalVisible] = useState(false)

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader title={t("delete_account")} />

      {/*
        The reason field is MULTILINE, so its return key inserts a newline
        instead of dismissing — and the Delete button below is pinned to the
        physical bottom by the flex-1 spacer. Without a scroller the keyboard
        covered the button with no gesture to get it back, so the flow could
        not be completed at all.

        `flexGrow: 1` is what keeps that spacer doing its job inside a scroll
        view. Same shape as RegisterScreen and SignInEmailScreen; no
        enableOnAndroid, because this app mounts no KeyboardProvider so the
        manifest's adjustResize still shrinks the window on Android.
      */}
      <AppKeyboardAwareScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <DmView style={[a.flex_1, a.px_16, a.pt_20]}>
          {/* Warning text */}
          <DmView style={a.flex_row}>
            <Text size={13} leading="loose">
              {t("delete_account_warning")}
            </Text>
          </DmView>

          {/* Reason field */}
          <DmInput
            value={reason}
            onChangeText={setReason}
            placeholder={t("reason_for_cancelling")}
            staticPlaceholder={t("delete_account_reason_placeholder")}
            placeholderTextColor={color.text.placeholder}
            isTextAnimAlways
            multiline
            multilineHeight={100}
            autoCapitalize="sentences"
            containerStyle={a.mt_24}
          />

          {/* Spacer */}
          <DmView style={a.flex_1} />

          {/* Delete button, pinned: it ends at the bottom inset (the
              bottom-inset standard) */}
          <DmView style={{ paddingBottom: bottom.footer }}>
            <Button
              onPress={() => setModalVisible(true)}
              size="lg"
              shape="r5"
              label="sm"
              labelWeight="semibold"
              style={a.w_full}
              title={t("delete_my_account")}
            />
          </DmView>
        </DmView>
      </AppKeyboardAwareScrollView>

      {/* Confirmation Modal */}
      <MainModal
        isVisible={isModalVisible}
        onClose={() => setModalVisible(false)}
        Icon={<DeleteIcon width={48} height={48} />}
        title={t("confirm_delete_account")}
        isBtnsTwo
        titleBtn={t("yes")}
        titleBtnSecond={t("no")}
        onPress={() => {}}
        onPressSecond={() => setModalVisible(false)}
      />
    </SafeAreaView>
  )
}

export default DeleteAccountScreen
