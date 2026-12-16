import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT, color } from "@tappler/shared/src/ds"

/** The account type pill's and the Featured sticker's height (#522). */
export const PILL_HEIGHT = 24

export default StyleSheet.create({
  headerZIndex: { zIndex: 3 },
  heroZIndex: { zIndex: 5 },
  // The account type's grey pill (#522): its icon and label, 8 in from
  // each side, as tall as the Featured sticker beside it (PILL_HEIGHT), as
  // the mock draws the two. The label's line (16 in English, 21 in Arabic)
  // sits centred in it, so the pill is the same height in both languages.
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    height: PILL_HEIGHT,
    paddingLeft: 8,
    paddingRight: 8,
    borderRadius: 5,
    backgroundColor: color.divider,
  },
  fullSize: { width: "100%", height: "100%" },
  safeArea: {
    backgroundColor: colors.white,
  },
  animated: {
    backgroundColor: colors.white,
    borderBottomWidth: RULE_WEIGHT,
    borderTopColor: colors.grey2,
    borderRightColor: colors.grey2,
    borderBottomColor: colors.grey2,
    borderLeftColor: colors.grey2,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.white,
  },
  text: {
    flexShrink: 1,
  },
  iconWrap2: {
    left: 18,
    width: 28,
    height: 28,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.white,
  },
  textWrap: {
    backgroundColor: colors.grey8,
  },
  // The rule above each section (About me, Photos, Working Hours, Accepted
  // Payments, Social Media): half a point, down from the full point
  // `border-t-1` drew. Its colour is each section's own grey53. Mirrors
  // proapp's preview of this page: keep in sync.
  sectionRule: { borderTopWidth: RULE_WEIGHT },
  boxWrap: {
    paddingTop: 12,
    borderTopColor: colors.grey53,
    borderRightColor: colors.grey53,
    borderBottomColor: colors.grey53,
    borderLeftColor: colors.grey53,
  },
  // The section's text sits on the 16 gutter; its right gutter is the
  // wrapper's mr_16, so there is no padding of its own on that side.
  box: {
    paddingLeft: 16,
    paddingRight: 0,
  },
  text2: {
    marginTop: 12,
  },
  box2: {
    paddingTop: 16,
    borderTopColor: colors.grey53,
    borderRightColor: colors.grey53,
    borderBottomColor: colors.grey53,
    borderLeftColor: colors.grey53,
  },
  containerIndex: {
    marginLeft: 16,
  },
  boxWrap2: {
    paddingTop: 18,
    paddingBottom: 18,
    borderTopColor: colors.grey53,
    borderRightColor: colors.grey53,
    borderBottomColor: colors.grey53,
    borderLeftColor: colors.grey53,
  },
  box3: {
    width: 8,
    height: 8,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.red,
  },
  textWrapAr: {
    width: 60,
  },
  textWrapNotAr: {
    width: 45,
  },
  boxWrap3: {
    paddingTop: 16,
    paddingBottom: 14,
    borderTopColor: colors.grey53,
    borderRightColor: colors.grey53,
    borderBottomColor: colors.grey53,
    borderLeftColor: colors.grey53,
  },
})
