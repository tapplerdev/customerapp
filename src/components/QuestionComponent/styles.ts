import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  inputBorder: {
    borderWidth: 1,
    borderRadius: 4,
  },
  containerNotHideBorders: {
    borderBottomWidth: 1,
    borderTopColor: colors.grey29,
    borderRightColor: colors.grey29,
    borderBottomColor: colors.grey29,
    borderLeftColor: colors.grey29,
  },
  container: {
    marginBottom: 26,
  },
  inputWrap: {
    backgroundColor: colors.white,
  },
})
