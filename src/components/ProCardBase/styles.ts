import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { TRUST_STICKER_GAP } from "@tappler/shared/src/constants/trustSticker"
import { RULE_WEIGHT, color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  cardShadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: RULE_WEIGHT,
    borderColor: color.text.disabled,
  },
  profilePhoto: { width: 85, height: 85 },
  featuredBadgeBorder: {
    borderWidth: RULE_WEIGHT,
    borderColor: color.text.secondary,
  },
  offerBadgeBorder: {
    borderWidth: RULE_WEIGHT,
    borderRadius: 12,
  },
  triangleOuter: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: color.text.secondary,
  },
  triangleInnerWrap: { marginTop: -1 },
  triangleInner: {
    position: "absolute",
    top: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: 7,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: color.text.disabledOutline,
    zIndex: 1,
  },
  notesBubble: {
    backgroundColor: color.surface.disabledLegacy,
    borderWidth: RULE_WEIGHT,
    borderColor: color.text.secondary,
  },
  buttonShadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  italic: { fontStyle: "italic" },
  container: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 20,
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 16,
  },
  box: {
    width: 85,
    height: 85,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
    borderBottomLeftRadius: 2,
    backgroundColor: colors.grey8,
  },
  boxWrap: {
    top: -8,
  },
  featuredWrap: {
    height: 18,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
    borderBottomLeftRadius: 5,
    backgroundColor: colors.yellow,
  },
  featured: {
    textTransform: "uppercase",
  },
  offerAmountWrap: {
    paddingTop: 4,
    paddingBottom: 4,
  },
  textWrap: {
    top: -8,
    right: -8,
    width: 18,
    height: 18,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.red,
  },
  textWrap2: {
    left: 0,
    right: 0,
    top: 12,
    bottom: 0,
  },
  // The trust stickers, from the start edge, 10pt apart, wrapping (#522).
  trustRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: TRUST_STICKER_GAP,
    rowGap: 6,
  },
})
