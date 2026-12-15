import React, { useCallback, useRef, useState } from "react"
import { DmView } from "@tappler/shared/src/components/UI"
import { MainModal } from "@tappler/shared/src/components"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import DeleteIcon from "assets/icons/Delete.svg"
import { RootStackScreenProps } from "navigation/types"
import { useDeleteCustomerAddressMutation } from "services/api"
import colors from "@tappler/shared/src/styles/colors"
import { HIT_SLOP_DEFAULT } from "@tappler/shared/src/styles/helpersStyles"
import { AppScrollView } from "components/scroll"
import ErrorModal from "components/ErrorModal"
import { Divider, Text, a, px } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import styles from "./styles"

type Props = RootStackScreenProps<"ViewAddressScreen">

const ViewAddressScreen: React.FC<Props> = ({ route, navigation }) => {
  const { t } = useTranslation()
  const { addressId, name, streetAddress, city, governorate, type } =
    route.params

  const [deleteAddress] = useDeleteCustomerAddressMutation()
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false)
  const [isDeleting, setDeleting] = useState(false)
  const [isDeleteErrorVisible, setDeleteErrorVisible] = useState(false)
  // Set once the address is gone: the card's hide then takes the screen back.
  const deletedRef = useRef(false)

  const onGoBack = useCallback(() => {
    navigation.goBack()
  }, [navigation])

  // The confirm rule: Yes keeps the card up with its dots until the delete
  // settles. Then the card closes; a success goes back once it has gone (its
  // onModalHide), and a failure opens the error card, which the pop-up slot
  // presents only once the confirm has gone.
  const handleDelete = async () => {
    try {
      setDeleting(true)
      await deleteAddress(addressId).unwrap()
      deletedRef.current = true
      setDeleteModalVisible(false)
    } catch (error) {
      setDeleting(false)
      setDeleteModalVisible(false)
      setDeleteErrorVisible(true)
    }
  }

  const handleDeleteModalHide = () => {
    if (deletedRef.current) navigation.goBack()
  }

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader
        title={name}
        onBack={onGoBack}
        right={
          <DmView
            onPress={() => setDeleteModalVisible(true)}
            hitSlop={HIT_SLOP_DEFAULT}
          >
            <Text size={14} weight="semibold" leading="loose" color="brand">
              {t("delete")}
            </Text>
          </DmView>
        }
      />
      <Divider color={colors.grey19} />

      <AppScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Place Nick Name */}
        <DmView style={a.mb_20}>
          <Text
            size={11}
            weight="bold"
            leading="tight"
            style={[a.mb_6, a.px_16]}
          >
            {t("place_nick_name")}
          </Text>
          <Text size={14} leading="loose" style={[a.pb_8, a.px_16]}>
            {name}
          </Text>
          <Divider color={colors.grey19} />
        </DmView>

        {/* Address */}
        <DmView style={a.mb_20}>
          <Text
            size={11}
            weight="bold"
            leading="tight"
            style={[a.mb_6, a.px_16]}
          >
            {t("address")}
          </Text>
          <Text size={14} leading="loose" style={[a.pb_8, a.px_16]}>
            {streetAddress || "-"}
          </Text>
          <Divider color={colors.grey19} />
        </DmView>

        {/* City */}
        <DmView style={a.mb_20}>
          <Text
            size={11}
            weight="bold"
            leading="tight"
            style={[a.mb_6, a.px_16]}
          >
            {t("city")}
          </Text>
          <Text size={14} leading="loose" style={[a.pb_8, a.px_16]}>
            {city || "-"}
          </Text>
          <Divider color={colors.grey19} />
        </DmView>

        {/* Governorate */}
        <DmView style={a.mb_20}>
          <Text
            size={11}
            weight="bold"
            leading="tight"
            style={[a.mb_6, a.px_16]}
          >
            {t("governorate")}
          </Text>
          <Text size={14} leading="loose" style={[a.pb_8, a.px_16]}>
            {governorate || "-"}
          </Text>
          <Divider color={colors.grey19} />
        </DmView>

        {/* Place Type */}
        <DmView style={a.mb_20}>
          <Text
            size={11}
            weight="bold"
            leading="tight"
            style={[a.mb_6, a.px_16]}
          >
            {t("place_type")}
          </Text>
          <Text size={14} leading="loose" style={[a.pb_8, a.px_16]}>
            {type || "-"}
          </Text>
          <Divider color={colors.grey19} />
        </DmView>
      </AppScrollView>

      {/* Delete Confirmation Modal */}
      <MainModal
        isVisible={isDeleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        Icon={<DeleteIcon width={48} height={48} />}
        title={t("confirm_delete_address")}
        titleType={{ size: 14, leading: px(22) }}
        titleStyle={styles.mainModalTitle}
        isBtnsTwo
        titleBtn={t("yes")}
        titleBtnSecond={t("no")}
        onPress={handleDelete}
        onPressSecond={() => setDeleteModalVisible(false)}
        onModalHide={handleDeleteModalHide}
        isLoading={isDeleting}
      />
      <ErrorModal
        isVisible={isDeleteErrorVisible}
        onClose={() => setDeleteErrorVisible(false)}
      />
    </SafeAreaView>
  )
}

export default ViewAddressScreen
