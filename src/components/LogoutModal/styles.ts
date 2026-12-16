import { StyleSheet } from "react-native"

export default StyleSheet.create({
  // A deliberately narrow card: the 38 each side is the width (314 at 390),
  // not a stand-in for MainModal's default min(window - 32, 400).
  containerModal: {
    paddingLeft: 38,
    paddingRight: 38,
  },
  containerTitle: {
    marginTop: 20,
  },
  containerCard: {
    paddingTop: 20,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderBottomLeftRadius: 10,
  },
})
