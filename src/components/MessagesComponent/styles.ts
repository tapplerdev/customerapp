import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { GUTTER, color, corners, radius } from "@tappler/shared/src/ds"

export const AVATAR_SIZE = 48
const AVATAR_GAP = 12

export default StyleSheet.create({
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  thumbnail: { width: 18, height: 18 },
  italic: { fontStyle: "italic" },
  container: {
    backgroundColor: colors.red,
  },
  box: {
    backgroundColor: colors.white,
  },
  body: {
    marginStart: AVATAR_GAP,
  },
  time: {
    marginStart: 8,
  },
  count: {
    marginStart: 8,
    minWidth: 20,
    height: 20,
    paddingStart: 6,
    paddingEnd: 6,
    backgroundColor: color.brand.primary,
    ...corners(radius.full),
  },
  container2: {
    width: 18,
    height: 18,
    ...corners(radius.r4),
  },
  iconWrap: {
    marginRight: 4,
  },
  divider: {
    marginStart: GUTTER + AVATAR_SIZE + AVATAR_GAP,
  },
})
