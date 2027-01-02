import { StyleSheet } from "react-native"
import colors from "@tappler/shared/src/styles/colors"
import { RULE_WEIGHT } from "@tappler/shared/src/ds"

export default StyleSheet.create({
  box: {
    height: RULE_WEIGHT,
    backgroundColor: colors.grey5,
  },
  list: {
    backgroundColor: colors.white,
  },
  field: {
    backgroundColor: colors.grey26,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    borderBottomLeftRadius: 22,
    height: 44,
  },
  container: {
    borderBottomWidth: RULE_WEIGHT,
    borderBottomColor: colors.grey5,
  },
})
