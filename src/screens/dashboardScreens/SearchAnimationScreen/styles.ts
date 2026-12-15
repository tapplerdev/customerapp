import { StyleSheet } from "react-native"
import { color } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.surface.screen,
    alignItems: "center",
    justifyContent: "center",
  },
  lottieSize: { width: 250, height: 250 },
  logoPosition: { position: "absolute", bottom: 60 },
})
