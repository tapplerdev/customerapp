import { FadeInDown, FadeOut, ReduceMotion } from "react-native-reanimated"

// The composer, the blocked card and the thread's note swap with a short
// fade, the one coming in rising a few points. Reduce Motion skips both.
export const BLOCK_ENTERING = FadeInDown.duration(220)
  .withInitialValues({ translateY: 6 })
  .reduceMotion(ReduceMotion.System)

export const BLOCK_EXITING = FadeOut.duration(200).reduceMotion(
  ReduceMotion.System
)
