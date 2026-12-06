import React from "react"

// Components
import { DmView } from "@tappler/shared/src/components/UI"
import { Button, Text, a, color } from "@tappler/shared/src/ds"
import Animated from "react-native-reanimated"

// Hooks & Redux
import { useTranslation } from "react-i18next"

// Libs & Utils
import { BLOCK_ENTERING, BLOCK_EXITING } from "../../blockMotion"

// Styles & Assets
import BlockIcon from "assets/icons/block.svg"
import LockIcon from "assets/icons/lock.svg"
import styles from "./styles"

interface Props {
  blockedBy: "customer" | "pro"
  name: string
  onUnblock: () => void
}

/**
 * What takes the composer's place in a blocked chat. The customer's own
 * block names the pro and offers the way back; the pro's is never called a
 * block, only that the customer can't reply.
 */
const BlockedChatCard: React.FC<Props> = ({ blockedBy, name, onUnblock }) => {
  // Variables
  const { t } = useTranslation()
  const isMine = blockedBy === "customer"

  // Render Methods
  return (
    <Animated.View
      entering={BLOCK_ENTERING}
      exiting={BLOCK_EXITING}
      style={[a.items_center, a.px_20, a.pt_18]}
    >
      <DmView
        style={[
          a.items_center,
          a.justify_center,
          styles.chip,
          isMine && styles.chipBrand,
        ]}
      >
        {isMine ? (
          <BlockIcon width={22} height={22} fill={color.brand.primary} />
        ) : (
          <LockIcon width={15} height={20} fill={color.text.secondary} />
        )}
      </DmView>
      {isMine && (
        <Text size={15} weight="semibold" align="center" style={a.mt_12}>
          {t("you_blocked_name", { name })}
        </Text>
      )}
      <Text
        size={13}
        color="secondary"
        align="center"
        style={isMine ? a.mt_4 : a.mt_12}
      >
        {t(isMine ? "blocked_pro_descr" : "chat_cant_reply")}
      </Text>
      {isMine && (
        <Button
          variant="white"
          title={t("unblock")}
          onPress={onUnblock}
          size="md"
          shape="r8"
          label="md"
          labelWeight="semibold"
          style={[a.w_full, a.mt_16]}
        />
      )}
    </Animated.View>
  )
}

export default BlockedChatCard
