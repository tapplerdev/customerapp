import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { GUTTER } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  safeArea: {
    backgroundColor: colors.white,
  },
  row: {
    paddingLeft: GUTTER,
    paddingRight: GUTTER,
  },
  box: {
    paddingTop: 60,
    paddingLeft: GUTTER,
    paddingRight: GUTTER,
  },
  box2: {
    paddingLeft: GUTTER,
    paddingRight: GUTTER,
    paddingTop: 56,
  },
  row2: {
    borderTopColor: colors.grey7,
    borderRightColor: colors.grey7,
    borderBottomColor: colors.grey7,
    borderLeftColor: colors.grey7,
  },
  rowAr: {
    flexDirection: "row-reverse",
  },
  row3: {
    borderRightWidth: 1,
    borderRightColor: colors.grey7,
    paddingRight: 8,
  },
  rowAr2: {
    flexDirection: "row-reverse",
    borderRightWidth: 0,
    borderLeftWidth: 1,
    borderLeftColor: colors.grey7,
    paddingLeft: 8,
    paddingRight: 0,
  },
  textAr: {
    marginLeft: 2,
    marginRight: 10,
  },
  input: {
    height: 60,
    fontSize: 20,
    lineHeight: 24,
    color: colors.black,
  },
  inputAr: {
    marginLeft: 0,
    marginRight: 8,
  },
  buttonWrap: {
    paddingLeft: GUTTER,
    paddingRight: GUTTER,
  },
})
