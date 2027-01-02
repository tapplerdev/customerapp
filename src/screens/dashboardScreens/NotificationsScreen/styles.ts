import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"

export default StyleSheet.create({
  safeArea: {
    backgroundColor: colors.white,
  },
})

export const notificationsSkeletonStyles = StyleSheet.create({
  skeletonLoaderWrap: {
    marginTop: 6,
  },
})
