import { Platform, StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT, color, shadow } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  textCenter: { textAlign: "center" },
  relative: { position: "relative" },
  emptyBg: { backgroundColor: color.surface.sunken },
  italic: { fontStyle: "italic" },
  plusHorizontal: { width: 14, height: 1.5 },
  plusVertical: { height: 14, width: 1.5 },
  // The + / field / send row (WhatsApp-style). 4 above and below keeps the bar
  // as tall as the old 30-pt single row was: 4 + 36 + 4 = 7 + 30 + 7.
  composerCard: {
    paddingVertical: 4,
  },
  // The buttons are 32 against the field's 36-pt single line; 2 under them
  // centres them on it, and the bottom-aligned row keeps them on the last line
  // as the field grows.
  plusButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 2,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 21,
    // WhatsApp's field: one line tall while the text fits (21 + 2 × 6.5
    // padding + 2 × 1 border = 36), a line taller per wrapped line, and
    // scrolling once it holds six. Android rounds every line up to whole
    // pixels, so six lines need a few dp more there than the exact sum.
    minHeight: 36,
    maxHeight: 21 * 6 + 2 * 6.5 + 2 + (Platform.OS === "android" ? 4 : 0),
    marginHorizontal: 8,
    paddingHorizontal: 14,
    paddingTop: 6.5,
    paddingBottom: 6.5,
    borderRadius: 18,
    borderWidth: 1,
    // #E3E3E3 (grey32) has no ds token yet
    borderColor: "#E3E3E3",
    textAlignVertical: "center",
  },
  photoStripItem: {
    width: 70,
    height: 70,
  },
  photoStripImage: {
    width: 70,
    height: 70,
    borderRadius: 6,
  },
  // The 70 box holds a 60 thumb with 5 above it and 5 to its side, where the
  // close button sits: the odd 5s are that sum, so they stay odd.
  pendingWrapper: {
    width: 70,
    height: 70,
    marginRight: 5,
  },
  pendingThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: "hidden",
    marginTop: 5,
  },
  pendingImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  pendingClose: {
    top: 0,
    right: 5,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  sheetAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  glanceMap: {
    flex: 1,
  },
  // Full-request sheet's map hero — inset rounded card, Airbnb photo-hero slot.
  requestHero: {
    height: 200,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: color.surface.muted,
  },
  // 1c hero: map fills, gradient + title overlay on top (sheetCardInner clips).
  glanceHero: {
    height: 170,
    backgroundColor: color.surface.muted,
  },
  glanceHeroFill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glanceHeroText: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
  },
  glanceTitleOnMap: {
    fontSize: 16,
    lineHeight: 20,
    color: color.text.inverse,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  glanceOfferOnMap: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 17,
    // dsColors.whiteAlpha90 has this value, but the lint ratchet counts
    // dsColors imports and may not rise; the literal stays until it moves.
    color: "rgba(255,255,255,0.9)",
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  glanceOfferAmtOnMap: {
    fontSize: 13,
    color: color.text.inverse,
  },
  // Content root of the More sheet — matches the native TapplerSheet's 24pt
  // clip (24 is not in the tailwind borderRadius scale, so it lives here).
  sheetContentRound: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  // Airbnb-style floating card inside the More sheet: soft shadow, no border.
  // Shadow lives on the OUTER view; the inner view clips the map hero to the
  // radius (overflow:hidden on the shadow view would kill the iOS shadow).
  sheetCard: {
    backgroundColor: color.surface.screen,
    borderRadius: 16,
    ...shadow.card,
  },
  sheetCardInner: {
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: color.surface.screen,
  },
  // The OUTER composer sheet (full-width white bar): Airbnb-style rounded top
  // corners + soft hairline tracing them (no bottom edge), on top of the soft
  // lift shadow. This is the parent that was previously left sharp.
  inputBarSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: RULE_WEIGHT,
    borderBottomWidth: 0,
    // #EBEBEB has no ds token yet
    borderColor: "#EBEBEB",
  },
  inputBarShadow: {
    ...shadow.bar,
  },
  sheetHandle: {
    // #D1D1D6 has no ds token yet
    backgroundColor: "#D1D1D6",
    width: 40,
  },
  // Matches the native TapplerSheet's 24pt top rounding (Airbnb-scale).
  sheetBackground: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  scrollFab: {
    ...shadow.raised,
  },
  iconWrap: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    borderBottomLeftRadius: 6,
    backgroundColor: colors.grey36,
  },
  container: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    borderBottomLeftRadius: 6,
  },
  textWrap: {
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.red,
  },
  box2: {
    backgroundColor: colors.grey26,
  },
  box3: {
    backgroundColor: colors.grey2,
  },
  box4: {
    backgroundColor: colors.white,
  },
  text: {
    marginTop: 4,
  },
  textWrap2: {
    backgroundColor: colors.red,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    paddingTop: 4,
    paddingBottom: 4,
  },
  row: {
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    borderBottomRightRadius: 13,
    borderBottomLeftRadius: 13,
    backgroundColor: colors.grey58,
  },
  iconWrap2: {
    width: 36,
    height: 36,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.white,
  },
  containerLength: {
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: RULE_WEIGHT,
    borderTopColor: colors.grey29,
    borderRightColor: colors.grey29,
    borderBottomColor: colors.grey29,
    borderLeftColor: colors.grey29,
  },
  containerNotLength: {
    paddingTop: 12,
    paddingBottom: 12,
  },
  // The chevron's ink sits 8 inside its box: pulled back 8, the ink lands on
  // the 16 gutter (proapp's chat header does the same).
  chevronPull: {
    marginStart: -8,
  },
  iconWrapRtl: {
    transform: [{ rotate: "180deg" }],
  },
  imageWrap: {
    width: 36,
    height: 36,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  textWrap3: {
    width: 36,
    height: 36,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.red,
  },
  row2: {
    height: 30,
  },
  // The dots' 6 of tap padding and the last dot's 2 margin, given back at
  // the end: the ink ends on the 16 gutter.
  dotsPull: {
    marginEnd: -8,
  },
  box5: {
    backgroundColor: colors.black,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    width: 6,
    height: 6,
    marginLeft: 2,
    marginRight: 2,
  },
  row3: {
    marginLeft: 56,
    borderTopWidth: RULE_WEIGHT,
    borderRightWidth: RULE_WEIGHT,
    borderBottomWidth: RULE_WEIGHT,
    borderLeftWidth: RULE_WEIGHT,
    borderTopColor: colors.black,
    borderRightColor: colors.black,
    borderBottomColor: colors.black,
    borderLeftColor: colors.black,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
    borderBottomLeftRadius: 5,
    height: 38,
  },
  offerWrap: {
    width: "40%",
    backgroundColor: colors.red5,
  },
  offer: {
    letterSpacing: 0.3,
  },
  row4: {
    width: "60%",
  },
  row5: {
    justifyContent: "space-around",
  },
  call: {
    marginLeft: 6,
    marginRight: 6,
  },
  row6: {
    borderTopWidth: RULE_WEIGHT,
    borderTopColor: colors.grey4,
    borderRightColor: colors.grey4,
    borderBottomColor: colors.grey4,
    borderLeftColor: colors.grey4,
  },
  requestSentToProInfoWrap: {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 12,
  },
  iconWrap3: {
    bottom: 16,
    right: 16,
    width: 36,
    height: 36,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.white,
  },
  tapToDismissWrap: {
    backgroundColor: colors.red,
  },
  iconWrap4: {
    backgroundColor: colors.grey4,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },
  iconWrap5: {
    width: 18,
    height: 18,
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
  box7: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  mainModalTitle: {
    marginTop: 18,
  },
})
