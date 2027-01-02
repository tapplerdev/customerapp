import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { borderColors, color, corners, radius } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  box: {
    alignSelf: "stretch",
  },
  list: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 12,
  },
  close: {
    top: -25,
    end: 10,
  },
  input: {
    ...borderColors(color.divider),
    ...corners(radius.r5),
    fontSize: 13,
    lineHeight: 18,
    minHeight: 64,
  },
})
