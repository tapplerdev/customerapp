import { StyleSheet } from "react-native"

import { color, corners, radius } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  pill: {
    backgroundColor: color.surface.sunken,
    ...corners(radius.full),
  },
  name: {
    flexShrink: 1,
  },
})
