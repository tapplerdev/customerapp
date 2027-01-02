import React, { useMemo, useState } from "react"
import { HIT_SLOP_DEFAULT } from "@tappler/shared/src/styles/helpersStyles"
import { DmChecbox, DmInput, DmView } from "@tappler/shared/src/components/UI"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import { RootStackScreenProps } from "navigation/types"
import { useTypedSelector } from "store"
import { useUpdateCustomerMutation } from "services/api"
import ErrorModal from "components/ErrorModal"
import { AppScrollView } from "components/scroll"
import { Text, Button, a, GUTTER } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import ProfilePhotoPicker from "./components/ProfilePhotoPicker"
import styles from "./styles"

const MAX_LENGTH = 1000

type Props = RootStackScreenProps<"MyInformationScreen">

const MyInformationScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation()
  const bottom = useBottomSpace()
  const user = useTypedSelector((store) => store.auth.user)

  const [firstName, setFirstName] = useState(user?.firstName || "")
  const [lastName, setLastName] = useState(user?.lastName || "")
  const [gender, setGender] = useState<"female" | "male">(
    user?.gender || "male"
  )

  const [updateCustomer, { isLoading }] = useUpdateCustomerMutation()
  const [isErrorModalVisible, setErrorModalVisible] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const hasChanges = useMemo(() => {
    return (
      firstName !== (user?.firstName || "") ||
      lastName !== (user?.lastName || "") ||
      gender !== (user?.gender || "male")
    )
  }, [firstName, lastName, gender, user])

  const handleSave = async () => {
    try {
      await updateCustomer({ firstName, lastName, gender }).unwrap()
      navigation.goBack()
    } catch (error: any) {
      setErrorMessage(error?.data?.message || t("an_error_occurred"))
      setErrorModalVisible(true)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader title={t("my_information")} />

      <AppScrollView
        contentContainerStyle={{
          paddingHorizontal: GUTTER,
          paddingTop: 20,
          paddingBottom: bottom.footer,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ProfilePhotoPicker />

        {/* First Name */}
        <DmInput
          value={firstName}
          onChangeText={setFirstName}
          placeholder={t("first_name")}
          maxLength={MAX_LENGTH}
          autoCapitalize="sentences"
          containerStyle={a.mb_10}
        />

        {/* Last Name */}
        <DmInput
          value={lastName}
          onChangeText={setLastName}
          placeholder={t("last_name")}
          maxLength={MAX_LENGTH}
          autoCapitalize="sentences"
          containerStyle={a.mb_10}
        />

        {/* Email Address */}
        <DmInput
          value={user?.email || ""}
          placeholder={t("email_address")}
          maxLength={MAX_LENGTH}
          editable={false}
          style={styles.locked}
        />
        <DmView
          onPress={() => navigation.navigate("UpdateEmailScreen")}
          hitSlop={HIT_SLOP_DEFAULT}
          accessibilityRole="button"
          style={[a.self_end, a.mt_8, a.mb_20]}
        >
          <Text size={13} weight="semibold" leading="tight" color="brand">
            {t("change")}
          </Text>
        </DmView>

        {/* Gender */}
        <DmView style={a.mb_28}>
          <DmView style={[a.flex_row, a.items_center]}>
            <DmView style={a.flex_row}>
              <Text size={11} weight="bold" leading="tight">
                {t("gender")}
              </Text>
            </DmView>
            <DmView style={[a.flex_row, a.items_center, { marginStart: 20 }]}>
              <DmChecbox
                title={t("female")}
                onPress={() => setGender("female")}
                isChecked={gender === "female"}
                textType={{ size: 13, leading: "loose", weight: "regular" }}
              />
              <DmChecbox
                title={t("male")}
                onPress={() => setGender("male")}
                isChecked={gender === "male"}
                style={a.ml_20}
                textType={{ size: 13, leading: "loose", weight: "regular" }}
              />
            </DmView>
          </DmView>
        </DmView>

        {/* Save Button */}
        <Button
          onPress={handleSave}
          size="lg"
          shape="r5"
          label="sm"
          labelWeight="semibold"
          style={a.w_full}
          title={t("save")}
          disabled={!hasChanges || isLoading}
          isLoading={isLoading}
        />
      </AppScrollView>
      <ErrorModal
        isVisible={isErrorModalVisible}
        onClose={() => setErrorModalVisible(false)}
        descr={errorMessage}
      />
    </SafeAreaView>
  )
}

export default MyInformationScreen
