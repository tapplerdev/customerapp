import { StyleSheet } from "react-native"
import { color, shadow } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  card: {
    width: 80,
    height: 80,
    borderRadius: 15,
    backgroundColor: color.surface.screen,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
})
