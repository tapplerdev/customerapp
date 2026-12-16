import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  safeArea: {
    backgroundColor: colors.white,
  },
  iconWrap: {
    width: 32,
    height: 32,
  },
  // The chevron at its box's start draws its ink 8 in: pulled back 8, the ink
  // lands on the 16 gutter, over the title.
  chevronPull: {
    marginStart: -8,
  },
  logInToYourAccount: {
    marginTop: 88,
  },
  forgotYourPasswordWrap: {
    marginTop: 22,
  },
  buttonWrap: {
    paddingLeft: 34,
    paddingRight: 34,
  },
})
