import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT, color, shadow } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  profilePhoto: { width: 85, height: 85 },
  featuredBadgeBorder: {
    borderWidth: RULE_WEIGHT,
    borderColor: color.text.secondary,
  },
  nameMarginTop: { marginTop: -2 },
  offerBadgeBorder: {
    borderWidth: RULE_WEIGHT,
    borderRadius: 12,
  },
  tabsWrapper: { width: 308 },
  offersBadgeShadow: {
    ...shadow.raised,
  },
  tabContainer: {
    height: 34,
    borderRadius: 5,
    backgroundColor: "#EBEBEB",
  },
  bannerTriangleBase: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  rescueCard: {
    borderWidth: 1,
    borderColor: "#ECECEF",
    borderRadius: 14,
    padding: 14,
  },
  rescueIconTile: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: color.brand.tintFaint,
  },
  rescuePill: {
    backgroundColor: color.brand.primary,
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
  box2: {
    height: RULE_WEIGHT,
    backgroundColor: colors.grey19,
  },
  safeArea: {
    backgroundColor: colors.white,
  },
  iconWrap: {
    width: 32,
    height: 32,
  },
  // The chevron's ink sits 8 inside its box: pulled back 8 it is on the 16
  // gutter, as ScreenHeader draws it (the loading skeleton's bar).
  chevronWrap: { marginStart: -8 },
  // The dots sit at the end of their 32 box; the last dot's 1 margin is
  // given back, so the ink ends on the 16 gutter.
  dotsPull: { marginEnd: -1 },
  box3: {
    backgroundColor: colors.black,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    width: 5,
    height: 5,
    marginLeft: 1,
    marginRight: 1,
  },
  mainModalTitle: {
    marginTop: 18,
  },
  textWrap2: {
    top: -12,
    backgroundColor: colors.red,
    paddingTop: 4,
    paddingBottom: 4,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    borderBottomLeftRadius: 3,
    zIndex: 10,
  },
  textWrap3: {
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    paddingTop: 10,
    paddingBottom: 10,
  },
  textWrap4: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderBottomLeftRadius: 10,
  },
})
