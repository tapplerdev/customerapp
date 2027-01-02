import React, { useCallback, useEffect, useRef, useState } from "react"
import { RefreshControl } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"
import { SafeAreaView } from "react-native-safe-area-context"
import { useTranslation } from "react-i18next"
import { useIsFocused } from "@react-navigation/native"

import { DmView } from "@tappler/shared/src/components/UI"
import colors from "@tappler/shared/src/styles/colors"

import {
  useGetNotificationsQuery,
  useLazyGetNotificationsQuery,
  useMarkAllNotificationsAsReadMutation,
  useMarkNotificationAsReadMutation,
} from "services/api"
import { NotificationsItemType } from "types/notification"
import { RootStackScreenProps } from "navigation/types"

import NotificationItem from "./components/NotificationItem"
import NotificationsSkeleton from "./NotificationsSkeleton"
import { AppFlatList } from "components/scroll"
import { LoadingDots, Text, a } from "@tappler/shared/src/ds"
import {
  ScreenHeader,
  ScreenHeaderAction,
} from "@tappler/shared/src/ds/ScreenHeader"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import styles from "./styles"

const PER_PAGE = 20
// Chat unread belongs to the Messages tab badge — keep system.messages rows
// out of this list (nothing ever marks them read; same rule as proapp's bell).
const EXCLUDE_PREFIX = "system.messages"

type Props = RootStackScreenProps<"NotificationsScreen">

const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation()
  const bottom = useBottomSpace()
  const isFocused = useIsFocused()

  const { data, refetch, isLoading, isFetching } = useGetNotificationsQuery({
    page: 1,
    perPage: PER_PAGE,
    excludeEventPrefix: EXCLUDE_PREFIX,
  })

  const [fetchMore] = useLazyGetNotificationsQuery()
  const [markAsRead] = useMarkNotificationAsReadMutation()
  const [markAllAsRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsAsReadMutation()

  // Page 1 lives in the RTK cache (socket invalidations refresh it); deeper
  // pages are appended locally and reset whenever page 1 changes.
  const [allNotifications, setAllNotifications] = useState<
    NotificationsItemType[]
  >([])
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMorePages, setHasMorePages] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    if (data?.data && data.page === 1) {
      setAllNotifications(data.data)
      setCurrentPage(1)
      setHasMorePages(data.total > data.perPage)
    }
  }, [data])

  // Revalidate when the customer returns to the screen (skip the mount focus —
  // the query itself already fetches then).
  const hasFocusedOnce = useRef(false)
  useEffect(() => {
    if (isFocused) {
      if (hasFocusedOnce.current) {
        refetch()
      }
      hasFocusedOnce.current = true
    }
  }, [isFocused, refetch])

  // Pull spinner tracks ONLY the user's pull, never background refetches.
  const [isPullRefreshing, setPullRefreshing] = useState(false)
  const handlePullRefresh = useCallback(async () => {
    setPullRefreshing(true)
    try {
      await refetch()
    } finally {
      setPullRefreshing(false)
    }
  }, [refetch])

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMorePages || isFetching || !data) return

    const nextPage = currentPage + 1
    setIsLoadingMore(true)
    try {
      const result = await fetchMore({
        page: nextPage,
        perPage: PER_PAGE,
        excludeEventPrefix: EXCLUDE_PREFIX,
      }).unwrap()

      setAllNotifications((prev) => {
        // Guard against dupes when a new notification shifted pagination
        const seen = new Set(prev.map((n) => n.id))
        return [...prev, ...result.data.filter((n) => !seen.has(n.id))]
      })
      setCurrentPage(nextPage)
      setHasMorePages(nextPage < Math.ceil(result.total / result.perPage))
    } catch {
      // Keep hasMorePages — a retry happens on the next end-reach
    } finally {
      setIsLoadingMore(false)
    }
  }, [isLoadingMore, hasMorePages, isFetching, data, currentPage, fetchMore])

  const handleNotificationPress = useCallback(
    (item: NotificationsItemType) => {
      if (!item.readAt) {
        // Fire-and-forget: the tag invalidation refreshes list + bell badge
        markAsRead(item.id)
      }
      navigation.navigate("NotificationDetailsScreen", { notification: item })
    },
    [markAsRead, navigation]
  )

  const unreadCount = allNotifications.reduce(
    (sum, n) => sum + (!n.readAt ? 1 : 0),
    0
  )

  const handleMarkAll = useCallback(() => {
    if (!isMarkingAll) {
      markAllAsRead()
    }
  }, [isMarkingAll, markAllAsRead])

  const renderItem = useCallback(
    ({ item }: { item: NotificationsItemType }) => (
      <NotificationItem item={item} onPress={handleNotificationPress} />
    ),
    [handleNotificationPress]
  )

  const renderFooter = useCallback(() => {
    if (!isLoadingMore) return null
    return (
      <DmView
        accessible
        accessibilityRole="progressbar"
        style={[a.mt_12, a.items_center]}
      >
        <LoadingDots color="brand" />
      </DmView>
    )
  }, [isLoadingMore])

  const renderEmpty = useCallback(
    () => (
      <DmView style={[a.flex_1, a.items_center, a.justify_center, a.px_24]}>
        <Text size={14} weight="bold" align="center">
          {t("no_notifications_yet")}
        </Text>
        <Text
          size={13}
          leading="normal"
          color="secondary"
          align="center"
          style={a.mt_6}
        >
          {t("no_notifications_yet_descr")}
        </Text>
      </DmView>
    ),
    [t]
  )

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader
        title={t("notifications")}
        right={
          unreadCount > 0 ? (
            <ScreenHeaderAction
              onPress={handleMarkAll}
              label={t("mark_all_read")}
              disabled={isMarkingAll}
            >
              <Text size={13} weight="semibold" leading="tight" color="brand">
                {t("mark_all_read")}
              </Text>
            </ScreenHeaderAction>
          ) : undefined
        }
      />

      {isLoading ? (
        <NotificationsSkeleton />
      ) : (
        // Same smooth reveal as proapp: content fades in over 300ms once
        // the skeleton is replaced (proapp animates fadeAnim 0→1).
        <Animated.View entering={FadeIn.duration(300)} style={a.flex_1}>
          <AppFlatList
            data={allNotifications}
            renderItem={renderItem}
            keyExtractor={(item) => String(item.id)}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={renderEmpty}
            contentContainerStyle={
              allNotifications.length === 0
                ? { flex: 1 }
                : { paddingBottom: bottom.scrollEnd }
            }
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isPullRefreshing}
                onRefresh={handlePullRefresh}
                tintColor={colors.red}
              />
            }
          />
        </Animated.View>
      )}
    </SafeAreaView>
  )
}

export default NotificationsScreen
