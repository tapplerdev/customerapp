import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  container: {
    paddingTop: 80,
  },
  safeArea: {
    backgroundColor: colors.white,
  },
  row: {
    paddingLeft: 16,
    paddingRight: 16,
    borderTopColor: colors.grey4,
    borderRightColor: colors.grey4,
    borderBottomColor: colors.grey4,
    borderLeftColor: colors.grey4,
  },
  archived: {
    color: colors.grey30,
  },
})

export const messagesSkeletonStyles = StyleSheet.create({
  boxWrap: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 14,
  },
})
