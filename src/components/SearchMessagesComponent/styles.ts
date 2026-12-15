import { StyleSheet } from "react-native"
import { color } from "@tappler/shared/src/ds"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  container: {
    paddingLeft: 16,
    paddingRight: 16,
    // The strip carries the shadow, so it needs a background.
    backgroundColor: color.surface.screen,
  },
  containerContainer: {
    backgroundColor: colors.grey52,
  },
})
