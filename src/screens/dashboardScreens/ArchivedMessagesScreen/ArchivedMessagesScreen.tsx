import React, { useCallback, useMemo } from "react"
import { DmView } from "@tappler/shared/src/components/UI"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import { RootStackScreenProps } from "navigation/types"
import { ChatPreviewType } from "types/chat"
import { isArchivedChatVisible } from "helpers/chatVisibility"
import { useGetChatsQuery } from "services/api"
import { useTypedSelector } from "store"
import LoadFailed from "components/LoadFailed/LoadFailed"
import MessagesComponent from "components/MessagesComponent/MessagesComponent"
import MessagesSkeleton from "screens/dashboardScreens/MessagesScreen/MessagesSkeleton"

import { AppFlatList } from "components/scroll"
import { Text, a } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import styles from "./styles"

type Props = RootStackScreenProps<"ArchivedMessagesScreen">

const ArchivedMessagesScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation()
  const bottom = useBottomSpace()

  const { isAuth } = useTypedSelector((store) => store.auth)
  // The chats the backend lists as archived for this customer, newest
  // archived first. Fetched fresh on every visit: a chat archived from the
  // Messages tab invalidates the cache, but a failed earlier read must not
  // linger as an empty list.
  const { data, isLoading, isError, isFetching, refetch } = useGetChatsQuery(
    { statuses: ["archived"] },
    { skip: !isAuth, refetchOnMountOrArgChange: true }
  )
  // The same engagement gate as the main list (and as the Messages tab's
  // archived count): an archived cold pitch the customer never saw stays out.
  const archivedChats = useMemo(
    () => (data?.data ?? []).filter(isArchivedChatVisible),
    [data]
  )

  const handleChatPress = useCallback(
    (item: ChatPreviewType) => {
      navigation.navigate("MessagesDetailsScreen", { chatPreview: item })
    },
    [navigation]
  )

  const renderItem = useCallback(
    ({ item }: { item: ChatPreviewType }) => (
      <MessagesComponent item={item} onPress={() => handleChatPress(item)} />
    ),
    [handleChatPress]
  )

  const renderEmpty = useCallback(
    () => (
      <DmView
        style={[a.flex_1, a.items_center, a.justify_center, styles.container]}
      >
        <Text size={14} weight="bold" align="center" style={a.px_24}>
          {t("no_archived_messages")}
        </Text>
      </DmView>
    ),
    [t]
  )

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader title={t("archived")} />

      {/* Archived list */}
      {isLoading ? (
        <MessagesSkeleton />
      ) : isError && !data ? (
        // The load failed with nothing cached: not "no archived messages".
        <LoadFailed
          title={t("archived_load_error")}
          descr={t("archived_load_error_descr")}
          isTrying={isFetching}
          onTryAgain={refetch}
        />
      ) : (
        <AppFlatList
          data={archivedChats}
          keyExtractor={(item) => String(item.chat.id)}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={
            archivedChats.length === 0
              ? { flex: 1 }
              : { paddingBottom: bottom.scrollEnd }
          }
        />
      )}
    </SafeAreaView>
  )
}

export default ArchivedMessagesScreen
