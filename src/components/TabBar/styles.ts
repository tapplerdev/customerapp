import { Dimensions, StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

const SCREEN_WIDTH = Dimensions.get("window").width
const itemWidth = (SCREEN_WIDTH - 48) / 4

const styles = StyleSheet.create({
  item: {
    width: itemWidth,
  },
  box: {
    backgroundColor: colors.white,
  },
  box2: {
    height: 20,
  },
  text: {
    color: colors.grey17,
  },
  textFocused: {
    color: colors.black,
  },
})

export default styles
