import { StyleSheet } from "react-native"

import { borderColors, color, corners, radius } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  // A white card, 12 round, as the app's other reason cards are.
  card: {
    backgroundColor: color.surface.screen,
    ...corners(12),
  },
  note: {
    ...borderColors(color.divider),
    ...corners(radius.r5),
    fontSize: 13,
    lineHeight: 18,
    minHeight: 64,
    textAlignVertical: "top",
  },
})
