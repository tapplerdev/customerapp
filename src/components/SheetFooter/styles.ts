import { StyleSheet } from "react-native"
import { color, shadow } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  bar: {
    backgroundColor: color.surface.screen,
    ...shadow.bar,
  },
})
