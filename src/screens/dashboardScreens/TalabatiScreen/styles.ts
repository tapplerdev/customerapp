import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { GUTTER, color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  titleRow: {
    minHeight: 56,
  },
  offersBadge: {
    backgroundColor: color.surface.muted,
    position: "absolute",
    right: 0,
  },
  row: {
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  offers: {
    marginRight: 6,
  },
  textWrap: {
    width: 18,
    height: 18,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.red,
  },
  row2: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  },
  leaveReviewWrap: {
    paddingTop: 6,
    paddingBottom: 6,
  },
  box: {
    height: 1,
    marginEnd: GUTTER,
    backgroundColor: colors.grey4,
  },
  safeArea: {
    backgroundColor: colors.white,
  },
})

export const talabatiSkeletonStyles = StyleSheet.create({
  box: {
    height: 1,
    marginEnd: GUTTER,
    backgroundColor: colors.grey4,
  },
})
