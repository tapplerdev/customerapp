import React from "react"
import { DmView } from "@tappler/shared/src/components/UI"
import { RULE_WEIGHT, Text, a, color } from "@tappler/shared/src/ds"
import styles from "./styles"

interface ChipButtonProps {
  label: string
  isSelected: boolean
  onPress: () => void
}

const ChipButton: React.FC<ChipButtonProps> = ({
  label,
  isSelected,
  onPress,
}) => {
  return (
    <DmView
      onPress={onPress}
      style={[
        a.px_16,
        a.py_10,
        a.self_start,
        isSelected ? styles.selected : styles.notSelected,
        {
          borderColor: isSelected ? color.brand.primary : color.text.primary,
          borderWidth: RULE_WEIGHT,
          borderRadius: 8,
          overflow: "hidden",
        },
      ]}
    >
      <Text
        size={13}
        leading="loose"
        weight="medium"
        align="center"
        color={isSelected ? "primary" : "secondary"}
        numberOfLines={1}
      >
        {label}
      </Text>
    </DmView>
  )
}

export default ChipButton
