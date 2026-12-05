import { StyleSheet } from "react-native"

import { borderColors, color, corners } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  // A white card, 12 round, as the app's other reason cards are.
  card: {
    backgroundColor: color.surface.screen,
    ...corners(12),
  },
  note: {
    ...borderColors(color.border.default),
    ...corners(4),
    fontSize: 13,
    lineHeight: 22,
    minHeight: 70,
    textAlignVertical: "top",
  },
})
