import React from "react"

import { DmView } from "@tappler/shared/src/components/UI"
import { Text, a, corners } from "@tappler/shared/src/ds"
import { INITIALS_TINTS } from "./styles"

interface Props {
  name: string
  tintSeed?: number
  size: number
  corner: number
}

const InitialsTile: React.FC<Props> = ({
  name,
  tintSeed = 0,
  size,
  corner,
}) => {
  const tint = INITIALS_TINTS[tintSeed % INITIALS_TINTS.length]

  return (
    <DmView
      style={[
        a.items_center,
        a.justify_center,
        { width: size, height: size, backgroundColor: tint.surface },
        corners(corner),
      ]}
    >
      <Text
        size={size >= 44 ? 16 : 14}
        weight="semibold"
        leading="tight"
        style={{ color: tint.ink }}
      >
        {name.charAt(0)}
      </Text>
    </DmView>
  )
}

export default InitialsTile
