import { StyleSheet } from "react-native"
import { RULE_WEIGHT, color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  container: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
    borderWidth: RULE_WEIGHT,
  },
  containerSelected: {
    borderColor: color.brand.primary,
    backgroundColor: color.brand.tint,
  },
  containerNotSelected: {
    borderColor: color.text.primary,
    backgroundColor: color.surface.screen,
  },
  gapRow: {
    gap: 8,
  },
})
