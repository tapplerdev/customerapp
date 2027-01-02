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
  buttonWrap: {
    paddingLeft: 34,
    paddingRight: 34,
  },
})
