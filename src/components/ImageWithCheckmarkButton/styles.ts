import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT, color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  borderBase: {
    borderWidth: RULE_WEIGHT,
    borderRadius: 10,
  },
  checkmarkText: { color: color.text.brand, fontSize: 16, fontWeight: "bold" },
  imageContainer: {
    width: 100,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  boxWrapSelected: {
    backgroundColor: colors.pink,
  },
  boxWrapNotSelected: {
    backgroundColor: colors.white,
  },
  box: {
    width: 60,
    height: 60,
    backgroundColor: colors.grey29,
  },
  gapRow: {
    gap: 8,
  },
})
