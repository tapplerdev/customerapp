import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT, color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  safeArea: {
    backgroundColor: colors.white,
  },
  container: {
    borderRadius: 8,
    borderWidth: RULE_WEIGHT,
  },
  containerSelected: {
    backgroundColor: color.brand.tint,
    borderColor: color.brand.primary,
  },
  containerNotSelected: {
    backgroundColor: color.surface.screen,
    borderColor: color.text.primary,
  },
})
