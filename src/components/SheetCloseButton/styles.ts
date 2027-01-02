import { StyleSheet } from "react-native"
import { color, corners, radius } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  circle: {
    width: 36,
    height: 36,
    backgroundColor: color.surface.screen,
    ...corners(radius.full),
  },
})
