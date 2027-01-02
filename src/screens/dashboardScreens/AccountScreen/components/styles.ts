import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  row: {
    height: 50,
  },
  iconWrap: {
    width: 50,
  },
  box: {
    borderBottomColor: colors.grey19,
  },
  // The 18pt chevron draws its ink 6 inside each side of its box (8 of 24,
  // scaled): pulled 6 to the end, the ink ends on the 16 gutter, where the
  // rows' text values end. The flip in Arabic mirrors a symmetric box, so
  // the same pull holds.
  chevronPull: { marginEnd: -6 },
  chevronFlip: { transform: [{ rotate: "180deg" }] },
})
