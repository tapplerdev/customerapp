import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT, color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  profilePhoto: { width: 100, height: 100 },
  reviewInputBorder: { borderWidth: 1 },
  reviewTextInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    minHeight: 100,
    textAlignVertical: "top",
  },
  photoPreview: { width: 80, height: 80 },
  uploadBorder: { borderWidth: RULE_WEIGHT, borderColor: color.text.primary },
  safeArea: {
    backgroundColor: colors.white,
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
  box: {
    width: 32,
  },
  imageWrap: {
    width: 100,
    height: 100,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  textWrap: {
    width: 100,
    height: 100,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.grey8,
  },
  box2: {
    height: RULE_WEIGHT,
    backgroundColor: colors.grey19,
  },
  inputWrap: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  },
  imageWrap2: {
    width: 80,
    height: 80,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderBottomLeftRadius: 10,
  },
  boxWrap: {
    top: -8,
    right: -8,
  },
  iconWrap2: {
    width: 20,
    height: 20,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    borderTopColor: colors.grey2,
    borderRightColor: colors.grey2,
    borderBottomColor: colors.grey2,
    borderLeftColor: colors.grey2,
    backgroundColor: colors.white,
  },
})
