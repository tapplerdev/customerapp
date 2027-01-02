import React from "react"
import { DmView } from "@tappler/shared/src/components/UI"
import SkeletonLoader from "components/SkeletonLoader/SkeletonLoader"
import Animated, { FadeIn } from "react-native-reanimated"
import { a } from "@tappler/shared/src/ds"
import { messagesSkeletonStyles } from "./styles"

const MessagesSkeletonCard: React.FC<{ delay: number }> = ({ delay }) => (
  <Animated.View entering={FadeIn.duration(400).delay(delay)}>
    <DmView style={[a.flex_row, a.items_center, a.px_16, a.py_12]}>
      {/* Avatar */}
      <SkeletonLoader width={48} height={48} borderRadius={24} />
      <DmView style={[a.flex_1, messagesSkeletonStyles.body]}>
        {/* Name + timestamp row */}
        <DmView style={[a.flex_row, a.items_center, a.justify_between]}>
          <SkeletonLoader width={110} height={16} borderRadius={4} />
          <SkeletonLoader width={50} height={12} borderRadius={4} />
        </DmView>
        {/* Service name */}
        <DmView style={a.mt_6}>
          <SkeletonLoader width={140} height={13} borderRadius={4} />
        </DmView>
        {/* Last message */}
        <DmView style={a.mt_6}>
          <SkeletonLoader width="75%" height={13} borderRadius={4} />
        </DmView>
      </DmView>
    </DmView>
  </Animated.View>
)

const MessagesSkeleton: React.FC = () => {
  return (
    <DmView style={a.flex_1}>
      <MessagesSkeletonCard delay={0} />
      <MessagesSkeletonCard delay={80} />
      <MessagesSkeletonCard delay={160} />
      <MessagesSkeletonCard delay={240} />
      <MessagesSkeletonCard delay={320} />
    </DmView>
  )
}

export default MessagesSkeleton
