import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  safeArea: {
    paddingLeft: 34,
    paddingRight: 34,
    backgroundColor: colors.white,
  },
  text: {
    marginTop: 12,
  },
  row: {
    marginTop: 22,
  },
  rowRtl: {
    flexDirection: "row-reverse",
  },
  buttonRtl: {
    marginLeft: 10,
    marginRight: 0,
  },
  buttonRtl2: {
    marginRight: 10,
    marginLeft: 0,
  },
  text2: {
    color: colors.grey,
  },
  arabicNote: {
    marginTop: 32,
    color: colors.grey,
  },
})
