import { StyleSheet } from "react-native"
import {
  borderColors,
  borderWidths,
  color,
  corners,
  radius,
} from "@tappler/shared/src/ds"

export default StyleSheet.create({
  ring: {
    width: 22,
    height: 22,
    ...corners(radius.full),
    ...borderWidths(1.5),
    ...borderColors(color.text.primary),
  },
  ringSelected: borderColors(color.brand.primary),
  dot: {
    width: 10,
    height: 10,
    ...corners(radius.full),
    backgroundColor: color.brand.primary,
  },
})
