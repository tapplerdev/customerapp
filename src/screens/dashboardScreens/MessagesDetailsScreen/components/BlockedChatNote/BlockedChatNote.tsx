import React from "react"

// Components
import { DmView } from "@tappler/shared/src/components/UI"
import { Text, a, color } from "@tappler/shared/src/ds"
import Animated from "react-native-reanimated"

// Hooks & Redux
import { useTranslation } from "react-i18next"

// Libs & Utils
import { BLOCK_ENTERING, BLOCK_EXITING } from "../../blockMotion"

// Styles & Assets
import BlockIcon from "assets/icons/block.svg"
import styles from "./styles"

interface Props {
  name: string
}

/**
 * The customer's own block, noted at the end of the thread. Nothing can be
 * posted while it holds, so it is always the newest item.
 */
const BlockedChatNote: React.FC<Props> = ({ name }) => {
  // Variables
  const { t } = useTranslation()

  // Render Methods
  return (
    <Animated.View
      entering={BLOCK_ENTERING}
      exiting={BLOCK_EXITING}
      style={[a.items_center, a.px_20, a.py_8]}
    >
      <DmView
        style={[a.flex_row, a.items_center, a.px_12, a.py_6, styles.pill]}
      >
        <BlockIcon width={12} height={12} fill={color.text.secondary} />
        <Text
          size={12}
          leading="tight"
          color="secondary"
          style={[a.ml_6, styles.name]}
        >
          {t("you_blocked_name", { name })}
        </Text>
      </DmView>
    </Animated.View>
  )
}

export default BlockedChatNote
