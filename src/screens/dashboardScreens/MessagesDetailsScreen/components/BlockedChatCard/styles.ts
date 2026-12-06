import { StyleSheet } from "react-native"

import { color, corners, radius } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  // The round, neutral chip the card's icon sits in.
  chip: {
    width: 44,
    height: 44,
    backgroundColor: color.surface.sunken,
    ...corners(radius.full),
  },
  // The customer's own block: the brand's red ban sits on its pink.
  chipBrand: {
    backgroundColor: color.brand.tint,
  },
})
