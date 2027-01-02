import React from "react"

import { DmView } from "@tappler/shared/src/components/UI"
import { Text, a } from "@tappler/shared/src/ds"
import SheetCloseButton from "components/SheetCloseButton/SheetCloseButton"

interface Props {
  title: string
  onClose: () => void
  badge?: React.ReactNode
  action?: React.ReactNode
}

const SheetTopBar: React.FC<Props> = ({ title, onClose, badge, action }) => (
  <DmView style={[a.flex_row, a.items_center, a.px_20, a.pt_16, a.pb_8]}>
    <DmView style={[a.flex_1, a.items_start]}>
      <SheetCloseButton onClose={onClose} />
    </DmView>
    <Text size={15} weight="semibold" leading="tight">
      {title}
    </Text>
    {badge}
    <DmView style={[a.flex_1, a.items_end]}>{action}</DmView>
  </DmView>
)

export default SheetTopBar
