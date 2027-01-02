import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { color, shadow } from "@tappler/shared/src/ds"

export const CONTINUE_TOP = 12

export default StyleSheet.create({
  root: { flex: 1 },
  screenBg: { backgroundColor: color.surface.screen },
  searchPill: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    ...shadow.raised,
  },
  continueContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: CONTINUE_TOP,
    backgroundColor: color.surface.screen,
    ...shadow.bar,
  },
  row: {
    backgroundColor: colors.white,
  },
  iconWrap: {
    width: 32,
    height: 32,
  },
  chevronWrap: { marginStart: -8 },
  row2: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    height: 38,
  },
  shortlistUpdatedNoticeWrap: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderBottomLeftRadius: 10,
  },
})
