import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  safeArea: {
    backgroundColor: colors.white,
  },
  welcomeToTappler: {
    color: colors.black1,
  },
  button: {
    marginTop: 66,
  },
  text: {
    marginTop: 6,
  },
  iconWrap: {
    width: 32,
    height: 32,
  },
  // The chevron at its box's start draws its ink 8 in: pulled back 8, the ink
  // lands on the 16 gutter, as ScreenHeader draws it.
  chevronPull: {
    marginStart: -8,
  },
  // The toggle keeps its 8pt of padding to tap, and gives it back at the end
  // so its word ends on the 16 gutter.
  languageToggle: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginEnd: -8,
  },
})
