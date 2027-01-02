import React, { useCallback, useState } from "react"
import { DmInput, DmView } from "@tappler/shared/src/components/UI"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import PasswordErrorIcon from "assets/icons/password-error.svg"
import { RootStackScreenProps } from "navigation/types"
import { useUpdateCustomerMutation } from "services/api"
import ErrorModal from "components/ErrorModal"
import SuccessModal from "components/SuccessModal"
import { AppScrollView } from "components/scroll"
import { Text, Button, a, GUTTER } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import styles from "./styles"

const MAX_LENGTH = 1000

type Props = RootStackScreenProps<"ChangePasswordScreen">

const ChangePasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation()
  const bottom = useBottomSpace()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")

  const [updateCustomer, { isLoading }] = useUpdateCustomerMutation()
  const [isErrorModalVisible, setErrorModalVisible] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [isSuccessModalVisible, setSuccessModalVisible] = useState(false)

  const onGoBack = useCallback(() => {
    navigation.goBack()
  }, [navigation])

  const isFilled = currentPassword && newPassword && repeatPassword
  const showMinLengthError = newPassword.length > 0 && newPassword.length < 6
  const showMismatchError =
    repeatPassword.length > 0 && newPassword !== repeatPassword
  const hasClientError = showMinLengthError || showMismatchError

  const handleSave = async () => {
    if (hasClientError) return
    try {
      await updateCustomer({
        password: { currentPassword, newPassword },
      }).unwrap()
      setCurrentPassword("")
      setNewPassword("")
      setRepeatPassword("")
      setSuccessModalVisible(true)
    } catch (error: any) {
      const validationErrors = error?.data?.validationErrors
      if (validationErrors) {
        const firstErrors = Object.values(validationErrors)[0]
        const firstMsg = Array.isArray(firstErrors)
          ? firstErrors[0]
          : firstErrors
        setErrorMessage(
          typeof firstMsg === "string" ? firstMsg : t("an_error_occurred")
        )
      } else {
        setErrorMessage(
          error?.data?.message || error?.message || t("an_error_occurred")
        )
      }
      setErrorModalVisible(true)
    }
  }

  const handleSuccessClose = () => {
    setSuccessModalVisible(false)
  }

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader title={t("change_password")} onBack={onGoBack} />

      <AppScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: GUTTER,
          paddingTop: 20,
          paddingBottom: bottom.footer,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Current Password */}
        <DmInput
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder={t("current_password")}
          maxLength={MAX_LENGTH}
          secureTextEntry
          textContentType="oneTimeCode"
          autoComplete="off"
          containerStyle={a.mb_10}
        />

        {/* Enter New Password */}
        <DmView style={a.mb_10}>
          <DmInput
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder={t("enter_new_password")}
            maxLength={MAX_LENGTH}
            secureTextEntry
            textContentType="oneTimeCode"
            autoComplete="off"
            error={showMinLengthError ? t("password_min_length") : undefined}
          />
          {showMinLengthError && (
            <Text size={11} leading="tight" color="brand" style={a.mt_4}>
              {t("password_min_length")}
            </Text>
          )}
        </DmView>

        {/* Repeat new Password */}
        <DmView style={a.mb_10}>
          <DmInput
            value={repeatPassword}
            onChangeText={setRepeatPassword}
            placeholder={t("repeat_new_password")}
            maxLength={MAX_LENGTH}
            secureTextEntry
            textContentType="oneTimeCode"
            autoComplete="off"
            error={showMismatchError ? t("passwords_do_not_match") : undefined}
          />
          {showMismatchError && (
            <Text size={11} leading="tight" color="brand" style={a.mt_4}>
              {t("passwords_do_not_match")}
            </Text>
          )}
        </DmView>

        {/* Send Button */}
        <DmView style={a.mt_32}>
          <Button
            onPress={handleSave}
            size="lg"
            shape="r5"
            label="sm"
            labelWeight="semibold"
            style={a.w_full}
            title={t("send")}
            disabled={!isFilled || hasClientError || isLoading}
            isLoading={isLoading}
          />
        </DmView>
      </AppScrollView>
      <ErrorModal
        isVisible={isErrorModalVisible}
        onClose={() => setErrorModalVisible(false)}
        descr={errorMessage}
        Icon={<PasswordErrorIcon width={70} height={57} />}
      />
      <SuccessModal
        isVisible={isSuccessModalVisible}
        onClose={handleSuccessClose}
        onModalHide={onGoBack}
        title={t("password_changed")}
        descr={t("password_changed_successfully")}
      />
    </SafeAreaView>
  )
}

export default ChangePasswordScreen
