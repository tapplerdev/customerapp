import React, { useCallback, useState } from "react"
import { DmInput, DmView } from "@tappler/shared/src/components/UI"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import EmailExistIcon from "assets/icons/email-exist.svg"
import { RootStackScreenProps } from "navigation/types"
import { useTypedSelector } from "store"
import { useUpdateCustomerMutation } from "services/api"
import ErrorModal from "components/ErrorModal"
import SuccessModal from "components/SuccessModal"
import { AppScrollView } from "components/scroll"
import { Text, Button, a, GUTTER } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import styles from "./styles"

const MAX_LENGTH = 1000

type Props = RootStackScreenProps<"UpdateEmailScreen">

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

const UpdateEmailScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation()
  const bottom = useBottomSpace()

  const user = useTypedSelector((store) => store.auth.user)
  const currentEmail = user?.email || ""

  const [newEmail, setNewEmail] = useState("")
  const [password, setPassword] = useState("")

  const [updateCustomer, { isLoading }] = useUpdateCustomerMutation()
  const [isErrorModalVisible, setErrorModalVisible] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [isSuccessModalVisible, setSuccessModalVisible] = useState(false)

  const onGoBack = useCallback(() => {
    navigation.goBack()
  }, [navigation])

  const isFilled = newEmail && password
  const showEmailFormatError = newEmail.length > 0 && !isValidEmail(newEmail)
  const showSameEmailError =
    newEmail.length > 0 &&
    isValidEmail(newEmail) &&
    newEmail.toLowerCase() === currentEmail.toLowerCase()
  const hasClientError = showEmailFormatError || showSameEmailError
  const newEmailError = showEmailFormatError
    ? t("invalid_email_format")
    : showSameEmailError
      ? t("same_email_error")
      : undefined

  const handleSave = async () => {
    if (hasClientError) return
    try {
      await updateCustomer({ email: newEmail.toLowerCase() }).unwrap()
      setNewEmail("")
      setPassword("")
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
      <ScreenHeader title={t("change_email_address")} onBack={onGoBack} />

      <AppScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: GUTTER,
          paddingTop: 20,
          paddingBottom: bottom.footer,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Your current email address */}
        <DmInput
          value={currentEmail}
          placeholder={t("your_current_email_address")}
          maxLength={MAX_LENGTH}
          editable={false}
          style={styles.locked}
          containerStyle={a.mb_10}
        />

        {/* Your new email address */}
        <DmView style={a.mb_10}>
          <DmInput
            value={newEmail}
            onChangeText={setNewEmail}
            placeholder={t("your_new_email_address")}
            maxLength={MAX_LENGTH}
            keyboardType="email-address"
            autoCapitalize="none"
            textContentType="none"
            autoComplete="off"
            error={newEmailError}
          />
          {!!newEmailError && (
            <Text size={11} leading="tight" color="brand" style={a.mt_4}>
              {newEmailError}
            </Text>
          )}
        </DmView>

        {/* Your Password */}
        <DmInput
          value={password}
          onChangeText={setPassword}
          placeholder={t("your_password")}
          maxLength={MAX_LENGTH}
          secureTextEntry
          textContentType="oneTimeCode"
          autoComplete="off"
          containerStyle={a.mb_10}
        />

        {/* Change Email Button */}
        <DmView style={a.mt_32}>
          <Button
            onPress={handleSave}
            size="lg"
            shape="r5"
            label="sm"
            labelWeight="semibold"
            style={a.w_full}
            title={t("change_email")}
            disabled={!isFilled || hasClientError || isLoading}
            isLoading={isLoading}
          />
        </DmView>
      </AppScrollView>
      <ErrorModal
        isVisible={isErrorModalVisible}
        onClose={() => setErrorModalVisible(false)}
        descr={errorMessage}
        Icon={<EmailExistIcon width={67} height={64} />}
      />
      <SuccessModal
        isVisible={isSuccessModalVisible}
        onClose={handleSuccessClose}
        onModalHide={onGoBack}
        title={t("email_updated")}
        descr={t("email_updated_successfully")}
      />
    </SafeAreaView>
  )
}

export default UpdateEmailScreen
