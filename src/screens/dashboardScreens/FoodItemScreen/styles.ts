import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { GUTTER, RULE_WEIGHT } from "@tappler/shared/src/ds"

const styles = StyleSheet.create({
  closeButton: {
    zIndex: 10,
  },
  photo: {
    height: 286,
    backgroundColor: colors.grey4,
    overflow: "hidden",
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  container: {
    marginTop: 16.5,
  },
  textWrap: {
    paddingTop: 4,
    paddingBottom: 4,
    paddingLeft: 16,
    paddingRight: 16,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    borderBottomLeftRadius: 14,
    backgroundColor: colors.pink1,
  },
  textWrapNotRequired: {
    backgroundColor: colors.grey36,
  },
  eGPChoice: {
    textDecorationLine: "line-through",
  },
  // The struck full price beside the discounted one.
  eGPStruck: {
    marginLeft: 18,
    textDecorationLine: "line-through",
  },
  safeArea: {
    backgroundColor: colors.white,
  },
  iconWrap: {
    left: GUTTER,
    width: 28,
    height: 28,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: colors.white,
  },
  row: {
    paddingTop: 10,
    paddingBottom: 10,
    borderTopColor: colors.grey35,
    borderBottomColor: colors.grey35,
    borderTopWidth: RULE_WEIGHT,
    borderBottomWidth: RULE_WEIGHT,
  },
  button: {
    alignSelf: "auto",
  },
  itemPreparedOnOrderOnly: {
    marginLeft: 8,
  },
  iconWrap2: {
    width: 23,
    height: 23,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  iconWrapCount: {
    opacity: 0.4,
  },
  iconWrap3: {
    width: 23,
    height: 23,
    borderTopColor: colors.red,
    borderRightColor: colors.red,
    borderBottomColor: colors.red,
    borderLeftColor: colors.red,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  button2: {
    marginTop: 24,
  },
})

export default styles
