import React from "react"
import { SafeAreaView } from "react-native-safe-area-context"
import { useTranslation } from "react-i18next"

import { DmView } from "@tappler/shared/src/components/UI"
import { RootStackScreenProps } from "navigation/types"
import { ServiceCategoryType } from "types/cms"
import colors from "@tappler/shared/src/styles/colors"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import { useServiceAddressFlow } from "hooks/useServiceAddressFlow"

import ChevronRightIcon from "assets/icons/chevron-right.svg"
import { AppFlatList } from "components/scroll"
import { Text, a } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import styles from "./styles"

type Props = RootStackScreenProps<"SubCategoriesScreen">

const SubCategoriesScreen: React.FC<Props> = ({ route }) => {
  const { service } = route.params
  const { i18n } = useTranslation()
  const isAr = i18n.language === "ar"
  const bottom = useBottomSpace()

  // The whole "pick an address for this category → go to results" flow (modal,
  // proceed, PickAddress/MySavedAddresses return-listeners) lives in the hook
  // so CategoriesScreen can open the same sheet in place.
  const { openAddressFor, addressModal } = useServiceAddressFlow()

  const renderItem = ({ item }: { item: ServiceCategoryType }) => {
    const name = isAr ? item.nameAr : item.nameEn
    return (
      <DmView onPress={() => openAddressFor(item, service)}>
        <DmView
          style={[a.flex_row, a.items_center, a.justify_between, styles.row]}
        >
          <Text size={12} weight="medium" leading="tight" style={a.flex_1}>
            {name}
          </Text>
          <ChevronRightIcon
            width={16}
            height={16}
            color={colors.black}
            style={isAr ? { transform: [{ rotate: "180deg" }] } : undefined}
          />
        </DmView>
        <DmView style={[a.mr_16, a.border_b_1, styles.box]} />
      </DmView>
    )
  }

  const serviceName = isAr ? service.nameAr : service.nameEn

  return (
    <SafeAreaView
      style={[a.flex_1, styles.safeArea]}
      edges={["top", "left", "right"]}
    >
      {/* Header */}
      <ScreenHeader title={serviceName} />

      {/* Subcategories list */}
      <AppFlatList
        data={service.categories}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom.scrollEnd }}
      />

      {addressModal}
    </SafeAreaView>
  )
}

export default SubCategoriesScreen
