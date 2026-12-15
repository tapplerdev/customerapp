import { StyleSheet } from "react-native"
import { GUTTER } from "@tappler/shared/src/ds"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  inputHeight: { height: 44 },
  safeArea: {
    backgroundColor: colors.white,
  },
  box3: {
    paddingLeft: GUTTER,
    paddingRight: GUTTER,
  },
  box6: {
    width: 22,
    height: 22,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    borderTopColor: colors.grey1,
    borderRightColor: colors.grey1,
    borderBottomColor: colors.grey1,
    borderLeftColor: colors.grey1,
  },
  box7: {
    width: 12,
    height: 12,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.red,
  },
  buttonWrap: {
    paddingLeft: 54,
    paddingRight: 54,
  },
})
