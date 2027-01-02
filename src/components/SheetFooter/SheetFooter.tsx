import React from "react"

import { DmView } from "@tappler/shared/src/components/UI"
import { Button, a, px } from "@tappler/shared/src/ds"
import type { DsButtonProps } from "@tappler/shared/src/ds"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import styles from "./styles"

type Props = Pick<DsButtonProps, "title" | "onPress" | "disabled"> & {
  isOnGutter?: boolean
}

const SheetFooter: React.FC<Props> = ({ isOnGutter, ...buttonProps }) => {
  const bottom = useBottomSpace()

  return (
    <DmView
      style={[
        isOnGutter ? a.px_16 : a.px_20,
        a.pt_12,
        styles.bar,
        { paddingBottom: bottom.footerBar },
      ]}
    >
      <Button
        {...buttonProps}
        size={px(48)}
        shape="r10"
        label="md"
        labelWeight="semibold"
      />
    </DmView>
  )
}

export default SheetFooter
