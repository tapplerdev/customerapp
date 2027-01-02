import React from "react"

import { DmView } from "@tappler/shared/src/components/UI"
import { Text, a } from "@tappler/shared/src/ds"
import styles from "./styles"

interface Props {
  title: string
  isSelected: boolean
  role: "radio" | "checkbox"
  onPress: () => void
}

const ReasonRow: React.FC<Props> = ({ title, isSelected, role, onPress }) => (
  <DmView
    onPress={onPress}
    accessibilityRole={role}
    accessibilityState={{ checked: isSelected }}
    style={[a.flex_row, a.items_center, a.mt_12]}
  >
    <DmView
      style={[
        styles.ring,
        a.items_center,
        a.justify_center,
        isSelected && styles.ringSelected,
      ]}
    >
      {isSelected && <DmView style={styles.dot} />}
    </DmView>
    <Text
      size={13}
      weight="semibold"
      leading="tight"
      style={[a.ml_12, a.flex_1]}
    >
      {title}
    </Text>
  </DmView>
)

export default ReasonRow
