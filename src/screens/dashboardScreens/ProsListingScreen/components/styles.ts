import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { TRUST_STICKER_GAP } from "@tappler/shared/src/constants/trustSticker"
import { RULE_WEIGHT, color, radius, shadow } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  cardShadow: {
    ...shadow.card,
  },
  featuredBadgeBorder: {
    borderWidth: RULE_WEIGHT,
    borderColor: color.text.secondary,
  },
  profilePhoto: { width: 85, height: 85 },
  list: {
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
    borderTopLeftRadius: radius.r10,
    borderTopRightRadius: radius.r10,
    borderBottomRightRadius: radius.r10,
    borderBottomLeftRadius: radius.r10,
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
  text: {
    flexShrink: 1,
  },
  row: {
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.grey16,
  },
  container: {
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  containerAccent: {
    backgroundColor: colors.red2,
  },
  containerNotAccent: {
    backgroundColor: colors.grey16,
  },
  button: {
    height: 40,
    borderTopLeftRadius: radius.r5,
    borderTopRightRadius: radius.r5,
    borderBottomRightRadius: radius.r5,
    borderBottomLeftRadius: radius.r5,
    borderWidth: RULE_WEIGHT,
    borderColor: color.text.secondary,
    backgroundColor: color.surface.screen,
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

export const tooltipComponentStyles = StyleSheet.create({
  howToGetBestDeal: {
    marginTop: -10,
  },
  box: {
    width: 18,
    height: 18,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    borderBottomLeftRadius: 3,
    borderTopColor: colors.white,
    borderRightColor: colors.white,
    borderBottomColor: colors.white,
    borderLeftColor: colors.white,
  },
  buttonWrap: {
    width: 150,
  },
})
