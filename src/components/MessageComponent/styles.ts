import { StyleSheet } from "react-native"

export default StyleSheet.create({
  textCenter: { textAlign: "center" },
  messageText: { fontSize: 13, lineHeight: 20 },
  timeText: { fontSize: 10, lineHeight: 13 },
})

export const messageComponentStyles = StyleSheet.create({
  textWrapOwnActionAr: {
    alignItems: "flex-start",
    paddingLeft: 50,
  },
  textWrapOwnActionNotAr: {
    alignItems: "flex-end",
    paddingRight: 50,
  },
  systemEventBubbleWrap: {
    display: "flex",
  },
  systemEventBubbleWrapProActionAr: {
    alignItems: "flex-end",
    paddingRight: 50,
    marginLeft: 80,
  },
  systemEventBubbleWrapProActionNotAr: {
    alignItems: "flex-start",
    paddingLeft: 50,
    marginRight: 80,
  },
  textWrapNotMyMessageAr: {
    alignItems: "flex-end",
    paddingRight: 54,
  },
  textWrapNotMyMessageNotAr: {
    alignItems: "flex-start",
    paddingLeft: 54,
  },
  boxWrapNotMyMessageAr: {
    alignItems: "flex-end",
    paddingRight: 54,
    paddingLeft: 80,
  },
  boxWrapNotMyMessageNotAr: {
    alignItems: "flex-start",
    paddingLeft: 54,
    paddingRight: 80,
  },
  readByWrap: {
    paddingTop: 4,
  },
})
