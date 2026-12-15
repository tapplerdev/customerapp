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
  // Where a row's 16pt chevron sits, kept by the skeleton rows
  chevronPlace: {
    width: 16,
    height: 16,
  },
  safeArea: {
    backgroundColor: colors.white,
  },
  iconWrap: {
    width: 32,
    height: 32,
  },
  chevronPull: {
    marginStart: -8,
  },
  row2: {
    height: 42,
    backgroundColor: colors.white,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  noResultsFoundWrap: {
    paddingTop: 80,
  },
})
