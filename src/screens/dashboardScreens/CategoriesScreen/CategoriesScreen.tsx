import React, { useCallback, useMemo, useRef, useState } from "react"
import { TextInput } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"
import { SafeAreaView } from "react-native-safe-area-context"
import { useTranslation } from "react-i18next"

import { DmView } from "@tappler/shared/src/components/UI"
import { RootStackScreenProps } from "navigation/types"
import { useGetServicesQuery } from "services/api"
import { ServiceCategoryType, ServiceType } from "types/cms"
import SkeletonLoader from "components/SkeletonLoader/SkeletonLoader"
import { useAfterTransition } from "@tappler/shared/src/hooks/useAfterTransition"
import { HIT_SLOP_DEFAULT } from "@tappler/shared/src/styles/helpersStyles"
import { takeFontStyles } from "@tappler/shared/src/helpers/helpers"
import colors from "@tappler/shared/src/styles/colors"
import ChevronLeftIcon from "assets/icons/chevron-left.svg"
import SearchIcon from "assets/icons/search-red.svg"
import CloseIcon from "@tappler/shared/src/assets/icons/close.svg"
import { useServiceAddressFlow } from "hooks/useServiceAddressFlow"
import { AppFlatList } from "components/scroll"
import { Divider, Text, a, shadow, textStyle } from "@tappler/shared/src/ds"
import styles from "./styles"

type Props = RootStackScreenProps<"CategoriesScreen">

const CategoriesScreen: React.FC<Props> = ({ navigation }) => {
  const { t, i18n } = useTranslation()
  const isAr = i18n.language === "ar"
  const fontStyles = takeFontStyles("font-custom400", i18n.language)
  const [searchText, setSearchText] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { openAddressFor, addressModal } = useServiceAddressFlow()

  const handleSearchChange = useCallback((text: string) => {
    setSearchText(text)
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => setDebouncedSearch(text), 300)
  }, [])

  const searchTerm = debouncedSearch.trim()
  const isSearching = searchTerm.length > 0

  // Layout animations are only safe once the push has finished. While the
  // native stack is still animating this screen in there is no committed
  // layout for reanimated to enter FROM, so it draws the subtree at the
  // container origin for a frame — the rows over the search bar. Gating on
  // the screen's transitionEnd means the FIRST mount never animates, and
  // every remount after it (each new search key) does. That is the split we
  // want: no fade arriving on the screen, fade on every result change.
  const canAnimateResults = useAfterTransition()

  // Search goes to the server (full-text over service + category names and
  // keywords — same contract the pro app uses); the plain list stays on the
  // unfiltered cache. Both subscriptions stay warm so clearing the search is
  // instant and navigation payloads always carry the FULL service object.
  const { data, isLoading, isFetching } = useGetServicesQuery(
    isSearching ? searchTerm : undefined
  )
  const { data: allData } = useGetServicesQuery()
  const services = data?.data || []

  // One flat list: matching categories first, then matching subcategories
  type RowItem =
    | { kind: "category"; service: ServiceType }
    | {
        kind: "subCategory"
        category: ServiceCategoryType
        parentService: ServiceType
      }

  const listData = useMemo<RowItem[]>(() => {
    if (!isSearching) {
      return services.map((s) => ({ kind: "category" as const, service: s }))
    }
    const query = searchTerm.toLowerCase()
    const categoryHits = services
      .filter(
        (s) =>
          s.nameEn.toLowerCase().includes(query) ||
          s.nameAr.toLowerCase().includes(query)
      )
      .map((s) => ({ kind: "category" as const, service: s }))
    const subCategoryHits = services.flatMap((s) =>
      (s.categories || [])
        .filter(
          (c) =>
            c.nameEn?.toLowerCase().includes(query) ||
            c.nameAr?.toLowerCase().includes(query) ||
            c.keywords?.toLowerCase().includes(query)
        )
        .map((c) => ({
          kind: "subCategory" as const,
          category: c,
          parentService: s,
        }))
    )
    return [...categoryHits, ...subCategoryHits]
  }, [services, searchTerm, isSearching])

  const handleServicePress = (service: ServiceType) => {
    navigation.navigate("SubCategoriesScreen", { service })
  }

  const handleSubCategoryPress = (
    category: ServiceCategoryType,
    parentService: ServiceType
  ) => {
    // Prefer the full service from the unfiltered cache — the search response
    // may carry a pruned category list.
    const fullService =
      allData?.data?.find((s) => s.id === parentService.id) ?? parentService
    // Open the address sheet in place — no hop through SubCategoriesScreen.
    openAddressFor(category, fullService)
  }

  const renderItem = ({ item }: { item: RowItem }) => {
    const source = item.kind === "category" ? item.service : item.category
    const name = isAr ? source.nameAr : source.nameEn
    const onPress =
      item.kind === "category"
        ? () => handleServicePress(item.service)
        : () => handleSubCategoryPress(item.category, item.parentService)
    return (
      <DmView onPress={onPress}>
        <DmView style={[a.flex_row, a.items_center, styles.row]}>
          <Text size={12} weight="medium" leading="tight" style={a.flex_1}>
            {name}
          </Text>
          <ChevronLeftIcon
            width={16}
            height={16}
            color={colors.black}
            style={isAr ? undefined : { transform: [{ rotate: "180deg" }] }}
          />
        </DmView>
        <DmView style={[a.mr_16, a.border_b_1, styles.box]} />
      </DmView>
    )
  }

  // A row: the taller of its name's line (12 medium tight, as the row draws
  // it) and the 16pt chevron, 18 above and below, 1 divider
  const rowLine = textStyle(
    isAr ? "ar" : "en",
    12,
    "medium",
    "tight"
  ).lineHeight
  const rowLength = Math.max(rowLine, 16) + 36 + 1

  // Skeleton rows shown on initial load and while a search round-trips
  // (ported from the pro app's services search). Each is a row's own shape:
  // its line's height, the chevron's 16pt place, the same inset divider, so
  // the results land where the bars were.
  const renderSkeleton = () => (
    <DmView>
      {[60, 45, 70, 50, 65, 55, 72, 48].map((width, i) => (
        <DmView key={i}>
          <DmView style={[a.flex_row, a.items_center, styles.row]}>
            <DmView style={[a.flex_1, a.justify_center, { height: rowLine }]}>
              <SkeletonLoader
                width={`${width}%`}
                height={12}
                borderRadius={4}
              />
            </DmView>
            <DmView style={styles.chevronPlace} />
          </DmView>
          <DmView style={[a.mr_16, a.border_b_1, styles.box]} />
        </DmView>
      ))}
    </DmView>
  )

  const showSkeleton = (!data && isLoading) || (isSearching && isFetching)

  return (
    // No entering animation on the screen ROOT. The native stack is already
    // animating this screen in, and a reanimated `entering` applies its initial
    // style on the UI thread before React commits the subtree's layout — so for
    // a frame the header rendered at the container's origin, on top of itself,
    // then snapped down. The inner FadeIn below is fine: it sits under a header
    // whose position has already settled, and it earns its keep by re-fading
    // the results on every query.
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      {/* Header */}
      <DmView style={[a.flex_row, a.items_center, a.px_16, a.py_10]}>
        {/* The chevron at its box's start, pulled back 8: its ink lands on the
            16 gutter, as ScreenHeader draws it. */}
        <DmView
          style={[styles.iconWrap, styles.chevronPull, a.justify_center]}
          hitSlop={HIT_SLOP_DEFAULT}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeftIcon
            color={colors.red}
            style={isAr ? { transform: [{ rotate: "180deg" }] } : undefined}
          />
        </DmView>
        <DmView
          style={[
            a.flex_1,
            a.flex_row,
            a.items_center,
            a.ml_8,
            styles.row2,
            a.px_14,
            shadow.raised,
            { borderWidth: 1, borderColor: "#E0E0E0" },
          ]}
        >
          <SearchIcon width={14} height={14} />
          <TextInput
            value={searchText}
            onChangeText={handleSearchChange}
            placeholder={t("search_for_a_service")}
            placeholderTextColor={colors.grey3}
            style={[
              fontStyles,
              {
                flex: 1,
                marginHorizontal: 8,
                fontSize: 14,
                color: colors.black,
                textAlign: isAr ? "right" : "left",
                padding: 0,
              },
            ]}
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <DmView
              onPress={() => {
                setSearchText("")
                setDebouncedSearch("")
              }}
              hitSlop={HIT_SLOP_DEFAULT}
            >
              <CloseIcon width={12} height={12} fill={colors.grey3} />
            </DmView>
          )}
        </DmView>
      </DmView>
      <Divider color={colors.grey4} />

      {/* Content: skeleton while loading/searching, results fade in per query */}
      {showSkeleton ? (
        renderSkeleton()
      ) : (
        // key remounts this on every query, which is what makes the fade fire
        // per search. entering is withheld until the push settles — see
        // canAnimateResults.
        <Animated.View
          key={isSearching ? searchTerm : "all"}
          entering={canAnimateResults ? FadeIn.duration(300) : undefined}
          style={{ flex: 1 }}
        >
          <AppFlatList
            data={listData}
            renderItem={renderItem}
            keyExtractor={(item) =>
              item.kind === "category"
                ? `c-${item.service.id}`
                : `s-${item.category.id}`
            }
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
            getItemLayout={(_, index) => ({
              length: rowLength,
              offset: rowLength * index,
              index,
            })}
            ListEmptyComponent={
              <DmView
                style={[
                  a.flex_1,
                  a.items_center,
                  a.justify_center,
                  styles.noResultsFoundWrap,
                ]}
              >
                <Text
                  size={14}
                  weight="medium"
                  leading="loose"
                  color="tertiary"
                >
                  {t("no_results_found")}
                </Text>
              </DmView>
            }
          />
        </Animated.View>
      )}
      {addressModal}
    </SafeAreaView>
  )
}

export default CategoriesScreen
