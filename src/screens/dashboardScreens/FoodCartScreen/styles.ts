import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT } from "@tappler/shared/src/ds"

const THUMB = 88

const styles = StyleSheet.create({
  thumb: {
    width: THUMB,
    height: THUMB,
  },
  // Same width as the thumbnail it sits under, so the two line up as one
  // column instead of the stepper overhanging the image by 16.
  stepper: {
    width: THUMB,
  },
  container: {
    borderBottomWidth: RULE_WEIGHT,
    borderBottomColor: colors.grey14,
  },
  text: {
    marginTop: 4,
  },
  preOrderWrap: {
    backgroundColor: colors.red2,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    paddingTop: 4,
    paddingBottom: 4,
  },
  imageWrap: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },
  eGP: {
    textDecorationLine: "line-through",
  },
  row: {
    borderTopColor: colors.grey14,
    borderRightColor: colors.grey14,
    borderBottomColor: colors.grey14,
    borderLeftColor: colors.grey14,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
    height: 34,
  },
  iconWrap: {
    width: 24,
    height: 34,
  },
  safeArea: {
    backgroundColor: colors.white,
  },
})

export default styles
