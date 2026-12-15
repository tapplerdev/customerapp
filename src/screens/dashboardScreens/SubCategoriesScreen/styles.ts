import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  row: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 18,
    paddingBottom: 18,
  },
  box: {
    borderTopColor: colors.grey8,
    borderRightColor: colors.grey8,
    borderBottomColor: colors.grey8,
    borderLeftColor: colors.grey8,
  },
  safeArea: {
    backgroundColor: colors.white,
  },
  box3: {
    height: 1,
    backgroundColor: colors.grey4,
  },
})
